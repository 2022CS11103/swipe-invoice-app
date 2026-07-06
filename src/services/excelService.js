import * as XLSX from "xlsx";

/**
 * Reads an Excel file and returns raw JSON rows (array of objects keyed by header).
 */
function readExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, { type: "binary" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: null });
        resolve(rows);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsBinaryString(file);
  });
}

const norm = (s) => s.trim().toLowerCase();

const hasValue = (v) => v !== null && v !== undefined && v !== "";

/**
 * Exact header match only (case-insensitive, whitespace-trimmed).
 */
function pickExact(row, keys) {
  const headers = Object.keys(row);
  for (const key of keys) {
    const found = headers.find((h) => norm(h) === key.toLowerCase());
    if (found && hasValue(row[found])) return row[found];
  }
  return null;
}

/**
 * Substring header match - a header "contains" one of the given keys.
 * Only pass keys here that are safe as substrings; a bare generic word like
 * "item" or "price" will happily match unrelated compound headers such as
 * "Item Total Amount" or "Price with Tax", silently pulling the wrong column.
 */
function pickFuzzy(row, keys) {
  const headers = Object.keys(row);
  for (const key of keys) {
    const found = headers.find((h) => norm(h).includes(key.toLowerCase()));
    if (found && hasValue(row[found])) return row[found];
  }
  return null;
}

// Tries a list of possible header spellings and returns the first match found in a row.
// Exact matches are always preferred over substring matches to avoid false positives.
function pick(row, keys) {
  return pickExact(row, keys) ?? pickFuzzy(row, keys);
}

// Detects spreadsheet summary/footer rows (e.g. a trailing "Totals" row) so they
// don't get parsed as if they were real invoice line items.
function isSummaryRow(row) {
  return Object.values(row).some(
    (v) => typeof v === "string" && /^totals?$/i.test(v.trim())
  );
}

/**
 * Maps loosely-structured Excel rows (transaction sheets) into our normalized
 * { invoices, products, customers } schema so it can flow through the same
 * pipeline as AI-extracted PDF/image data.
 */
export function excelRowsToSchema(rows) {
  const invoices = [];
  const products = [];
  const customers = [];

  rows.forEach((row) => {
    if (isSummaryRow(row)) return; // skip "Totals" / footer rows

    const serialNumber = pick(row, ["serial number", "serial no", "invoice no", "sr no", "s.no"]);
    const customerName = pick(row, ["customer name", "party name", "client name"]) ?? pickFuzzy(row, ["customer", "buyer"]);
    // "product name" / "item name" are safe compound phrases for fuzzy matching, but a
    // bare "item" or "product" would also match "Item Total Amount", "Item Discount",
    // etc. - only allow those as EXACT header matches, never as substrings.
    const productName = pickExact(row, ["item", "product"]) ?? pick(row, ["product name", "item name"]);
    const qty = pick(row, ["qty", "quantity"]);
    // Deliberately excludes a bare "price" key so it can't collide with "Price with Tax".
    const unitPrice = pick(row, ["unit price", "unit rate", "rate/item", "rate"]);
    const priceWithTaxRaw = pick(row, ["price with tax", "amount with tax", "gross price"]);
    const tax = pick(row, ["tax (%)", "tax %", "tax", "gst", "tax amount"]);
    const totalAmount = pick(row, ["total amount", "item total amount", "net amount", "total", "amount"]);
    const date = pick(row, ["invoice date", "date"]);
    const phoneNumber = pick(row, ["phone number", "phone", "mobile", "contact"]);
    const discount = pick(row, ["discount"]);

    if (customerName) {
      customers.push({
        customerName,
        phoneNumber,
        totalPurchaseAmount: totalAmount,
        serialNumber,
      });
    }

    if (productName) {
      let priceWithTax = priceWithTaxRaw;
      let resolvedUnitPrice = unitPrice;

      if (priceWithTax == null && unitPrice != null && qty != null) {
        // Derive priceWithTax from unit price when the sheet only gives a pre-tax rate.
        priceWithTax =
          Number(unitPrice) * Number(qty) + (Number(tax) || 0) - (Number(discount) || 0);
      } else if (priceWithTax != null && resolvedUnitPrice == null && tax != null) {
        // Sheet gives a tax-inclusive price but no explicit unit price - back it out.
        const taxRate = Number(tax);
        resolvedUnitPrice = taxRate ? Number(priceWithTax) / (1 + taxRate / 100) : Number(priceWithTax);
      }

      products.push({
        name: productName,
        quantity: qty,
        unitPrice: resolvedUnitPrice,
        tax,
        priceWithTax,
        discount,
      });
    }

    if (serialNumber || customerName || productName) {
      invoices.push({
        serialNumber,
        customerName,
        productName,
        qty,
        tax,
        totalAmount,
        date,
      });
    }
  });

  return { invoices, products, customers };
}

export async function parseExcel(file) {
  const rows = await readExcelFile(file);
  return excelRowsToSchema(rows);
}
