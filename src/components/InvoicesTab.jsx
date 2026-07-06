import React from "react";
import { useDispatch, useSelector } from "react-redux";
import EditableCell from "./EditableCell";
import { updateInvoiceField, deleteInvoice } from "../features/invoices/invoicesSlice";
import { formatCurrency } from "../utils/helpers";
import { getFieldWarnings } from "../utils/validators";

export default function InvoicesTab() {
  const dispatch = useDispatch();
  const invoices = useSelector((s) => s.invoices);
  const products = useSelector((s) => s.products);
  const customers = useSelector((s) => s.customers);

  const productMap = React.useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const customerMap = React.useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  if (invoices.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        No invoices yet. Upload a file above to get started.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wide">
          <tr>
            <th className="px-3 py-2 text-left">Serial Number</th>
            <th className="px-3 py-2 text-left">Customer Name</th>
            <th className="px-3 py-2 text-left">Product Name</th>
            <th className="px-3 py-2 text-left">Qty</th>
            <th className="px-3 py-2 text-left">Tax</th>
            <th className="px-3 py-2 text-left">Total Amount</th>
            <th className="px-3 py-2 text-left">Date</th>
            <th className="px-3 py-2 text-left">Source</th>
            <th className="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {invoices.map((inv) => {
            // Live lookups - this is the "real-time sync" requirement in action.
            const product = productMap.get(inv.productId);
            const customer = customerMap.get(inv.customerId);
            const warnings = getFieldWarnings(inv, "invoice");
            const missing = new Set(inv.missingFields || []);

            return (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-3 py-1.5">
                  <EditableCell
                    value={inv.serialNumber}
                    missing={missing.has("serialNumber")}
                    onChange={(v) => dispatch(updateInvoiceField({ id: inv.id, field: "serialNumber", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5">
                  {customer ? (
                    <span className="px-2 py-1">{customer.customerName || <MissingBadge />}</span>
                  ) : (
                    <MissingBadge label="No customer linked" />
                  )}
                </td>
                <td className="px-3 py-1.5">
                  {product ? (
                    <span className="px-2 py-1">{product.name || <MissingBadge />}</span>
                  ) : (
                    <MissingBadge label="No product linked" />
                  )}
                </td>
                <td className="px-3 py-1.5 w-20">
                  <EditableCell
                    type="number"
                    value={inv.qty}
                    missing={missing.has("qty")}
                    warning={warnings.includes("qty")}
                    onChange={(v) => dispatch(updateInvoiceField({ id: inv.id, field: "qty", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 w-24">
                  <EditableCell
                    type="number"
                    value={inv.tax}
                    missing={missing.has("tax")}
                    onChange={(v) => dispatch(updateInvoiceField({ id: inv.id, field: "tax", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 font-medium w-32">
                  <EditableCell
                    type="number"
                    value={inv.totalAmount}
                    missing={missing.has("totalAmount")}
                    onChange={(v) => dispatch(updateInvoiceField({ id: inv.id, field: "totalAmount", value: v }))}
                  />
                  <div className="text-xs text-gray-400 px-2">{formatCurrency(inv.totalAmount)}</div>
                </td>
                <td className="px-3 py-1.5 w-32">
                  <EditableCell
                    value={inv.date}
                    missing={missing.has("date")}
                    placeholder="YYYY-MM-DD"
                    onChange={(v) => dispatch(updateInvoiceField({ id: inv.id, field: "date", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 text-xs text-gray-400">{inv.sourceFile}</td>
                <td className="px-3 py-1.5">
                  <button
                    onClick={() => dispatch(deleteInvoice(inv.id))}
                    className="text-gray-300 hover:text-red-500 text-xs"
                    title="Delete row"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function MissingBadge({ label = "Missing" }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-red-600 bg-red-50 border border-red-200 rounded px-1.5 py-0.5">
      ⚠ {label}
    </span>
  );
}
