import { v4 as uuidv4 } from "uuid";
import { getMissingFields } from "./validators";

export const genId = () => uuidv4();

const norm = (str) => (str || "").toString().trim().toLowerCase();

// Serial numbers in real-world spreadsheets often differ by tiny formatting
// details across files - "INV-TEST-963" vs "INV TEST 963" vs "inv_test_963" -
// so we normalize much more aggressively for THESE comparisons: strip every
// non-alphanumeric character and lowercase, so only the actual identifying
// characters are compared.
export const normSerial = (str) =>
  (str || "")
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/**
 * Takes raw extracted data (from Gemini or Excel parsing) in the shape:
 * { invoices: [...], products: [...], customers: [...] }
 * and turns it into Redux-ready records with proper ids and cross-references,
 * re-using existing product/customer ids when names already exist in the store
 * (so we don't create duplicate "Rahul Sharma" customers across multiple files).
 *
 * existingProducts / existingCustomers / existingInvoices: current Redux state
 * arrays, used for de-duplication AND for cross-file joins (see below).
 *
 * REAL-WORLD CASE THIS HANDLES: some exports split one invoice across two files -
 * e.g. a "party ledger" sheet that has Serial Number + Customer Name (no product
 * info), and a separate "item report" sheet that has Serial Number + Product Name
 * (no customer info). Neither file alone has both. We build a serialNumber ->
 * customerId map from whichever rows DO carry a customer name (in this batch or
 * already in the store) and use it to backfill customerId on invoice lines that
 * are missing it but share the same serial number.
 */
export function normalizeExtractedData(
  raw,
  existingProducts = [],
  existingCustomers = [],
  existingInvoices = [],
  sourceFile = ""
) {
  const products = [];
  const customers = [];
  const invoices = [];

  const productNameToId = new Map(existingProducts.map((p) => [norm(p.name), p.id]));
  const customerNameToId = new Map(existingCustomers.map((c) => [norm(c.customerName), c.id]));

  // Seed the serial -> customerId map from invoices already in the store...
  const serialToCustomerId = new Map();
  existingInvoices.forEach((inv) => {
    if (inv.serialNumber && inv.customerId) {
      serialToCustomerId.set(normSerial(inv.serialNumber), inv.customerId);
    }
  });
  // ...and from every customer's accumulated serialNumbers list. This is the
  // persistent side of the cross-file join: a "party ledger" file with no
  // product info never creates invoice rows, so its serial->customer links
  // would otherwise be lost the moment that upload finishes. Customers carry
  // their own serialNumbers list (see appendCustomerSerial) so a later,
  // separately-uploaded "line items" file can still resolve the customer.
  existingCustomers.forEach((c) => {
    (c.serialNumbers || []).forEach((sn) => serialToCustomerId.set(normSerial(sn), c.id));
  });

  // Collects { id, serialNumber } pairs for customers that ALREADY existed but
  // just picked up a new serial number in this batch - the caller dispatches
  // these via appendCustomerSerial so the link survives into future uploads.
  const customerSerialUpdates = [];

  // --- Products ---
  (raw.products || []).forEach((p) => {
    const key = norm(p.name);
    let id = key && productNameToId.get(key);
    if (!id) {
      id = genId();
      if (key) productNameToId.set(key, id);
      const record = {
        id,
        name: p.name ?? null,
        quantity: p.quantity ?? null,
        unitPrice: p.unitPrice ?? null,
        tax: p.tax ?? null,
        priceWithTax: p.priceWithTax ?? null,
        discount: p.discount ?? null,
        sourceFile,
      };
      record.missingFields = getMissingFields(record, "product");
      products.push(record);
    }
  });

  // --- Customers ---
  (raw.customers || []).forEach((c) => {
    const key = norm(c.customerName);
    let id = key && customerNameToId.get(key);
    if (!id) {
      id = genId();
      if (key) customerNameToId.set(key, id);
      const record = {
        id,
        customerName: c.customerName ?? null,
        phoneNumber: c.phoneNumber ?? null,
        totalPurchaseAmount: c.totalPurchaseAmount ?? null,
        email: c.email ?? undefined,
        serialNumbers: c.serialNumber ? [c.serialNumber] : [],
        sourceFile,
      };
      record.missingFields = getMissingFields(record, "customer");
      customers.push(record);
    } else if (c.serialNumber) {
      // Existing customer picked up a new serial number in this batch - queue a
      // persistent update so future uploads can still resolve this link.
      customerSerialUpdates.push({ id, serialNumber: c.serialNumber });
    }
    // Record this row's serial-number -> customer link for the REST OF THIS batch
    // too (e.g. so invoice lines further down in the same file resolve correctly).
    if (c.serialNumber && key) {
      const cid = customerNameToId.get(key);
      if (cid) serialToCustomerId.set(normSerial(c.serialNumber), cid);
    }
  });

  // First pass over raw invoices: harvest any serial->customer links they carry,
  // so line-item rows processed afterwards (possibly with no customerName of
  // their own) can still be resolved within this same file.
  (raw.invoices || []).forEach((inv) => {
    if (inv.serialNumber && inv.customerName) {
      const cid = customerNameToId.get(norm(inv.customerName));
      if (cid) serialToCustomerId.set(normSerial(inv.serialNumber), cid);
    }
  });

  // --- Invoices (reference products/customers by id) ---
  (raw.invoices || []).forEach((inv) => {
    // A row with no product name at all is a customer/ledger summary row, not an
    // actual invoice line item - it's already been used above to build the
    // customer record and the serial->customer link, so skip creating a
    // duplicate/empty "ghost" invoice line for it.
    if (!inv.productName) return;

    let customerId = inv.customerName ? customerNameToId.get(norm(inv.customerName)) ?? null : null;
    if (!customerId && inv.serialNumber) {
      customerId = serialToCustomerId.get(normSerial(inv.serialNumber)) ?? null;
    }
    const productId = productNameToId.get(norm(inv.productName)) ?? null;

    const record = {
      id: genId(),
      serialNumber: inv.serialNumber ?? null,
      customerId,
      productId,
      qty: inv.qty ?? null,
      tax: inv.tax ?? null,
      totalAmount: inv.totalAmount ?? null,
      date: inv.date ?? null,
      sourceFile,
    };
    record.missingFields = getMissingFields(record, "invoice");
    invoices.push(record);
  });

  return {
    products,
    customers,
    invoices,
    customerSerialUpdates,
    // Plain object (not a Map) so it's easy for the caller to use for backfilling
    // invoices that were created BEFORE their matching customer link was known
    // (e.g. a "line items" file uploaded before its companion "party ledger" file).
    serialToCustomerId: Object.fromEntries(serialToCustomerId),
    // Lets the caller tell "this file genuinely had no invoice data" apart from
    // "this file's data was all a duplicate of something already in the store".
    rawCounts: {
      invoices: (raw.invoices || []).length,
      products: (raw.products || []).length,
      customers: (raw.customers || []).length,
    },
  };
}

export function formatCurrency(value) {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}
