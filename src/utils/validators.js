// Required fields per assignment spec for each tab.
export const REQUIRED_FIELDS = {
  invoice: ["serialNumber", "customerId", "productId", "qty", "tax", "totalAmount", "date"],
  product: ["name", "quantity", "unitPrice", "tax", "priceWithTax"],
  customer: ["customerName", "phoneNumber", "totalPurchaseAmount"],
};

const isEmpty = (val) =>
  val === null ||
  val === undefined ||
  val === "" ||
  (typeof val === "number" && Number.isNaN(val));

/**
 * Returns an array of field names that are missing/empty on the given record.
 * type: "invoice" | "product" | "customer"
 */
export function getMissingFields(record, type) {
  const required = REQUIRED_FIELDS[type] || [];
  return required.filter((field) => isEmpty(record[field]));
}

export function isRecordComplete(record, type) {
  return getMissingFields(record, type).length === 0;
}

// Basic sanity checks (accuracy, not just completeness) - requirement #4 "Data Validation"
export function getFieldWarnings(record, type) {
  const warnings = [];
  if (type === "product") {
    const expected =
      (Number(record.unitPrice) || 0) * (Number(record.quantity) || 0) +
      (Number(record.tax) || 0) -
      (Number(record.discount) || 0);
    if (
      record.priceWithTax !== undefined &&
      record.priceWithTax !== null &&
      Math.abs(Number(record.priceWithTax) - expected) > 1 &&
      record.unitPrice &&
      record.quantity
    ) {
      warnings.push("priceWithTax");
    }
  }
  if (type === "invoice") {
    if (record.qty !== undefined && Number(record.qty) <= 0 && record.qty !== "" && record.qty !== null) {
      warnings.push("qty");
    }
  }
  return warnings;
}
