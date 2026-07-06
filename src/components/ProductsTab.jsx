import React from "react";
import { useDispatch, useSelector } from "react-redux";
import EditableCell from "./EditableCell";
import { updateProductField, deleteProduct } from "../features/products/productsSlice";
import { formatCurrency } from "../utils/helpers";
import { getFieldWarnings } from "../utils/validators";

export default function ProductsTab() {
  const dispatch = useDispatch();
  const products = useSelector((s) => s.products);

  if (products.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        No products yet. Upload a file above to get started.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wide">
          <tr>
            <th className="px-3 py-2 text-left">Name</th>
            <th className="px-3 py-2 text-left">Quantity</th>
            <th className="px-3 py-2 text-left">Unit Price</th>
            <th className="px-3 py-2 text-left">Tax</th>
            <th className="px-3 py-2 text-left">Discount</th>
            <th className="px-3 py-2 text-left">Price with Tax</th>
            <th className="px-3 py-2 text-left">Source</th>
            <th className="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {products.map((p) => {
            const warnings = getFieldWarnings(p, "product");
            const missing = new Set(p.missingFields || []);
            return (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-3 py-1.5 min-w-[160px]">
                  <EditableCell
                    value={p.name}
                    missing={missing.has("name")}
                    onChange={(v) => dispatch(updateProductField({ id: p.id, field: "name", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 w-24">
                  <EditableCell
                    type="number"
                    value={p.quantity}
                    missing={missing.has("quantity")}
                    onChange={(v) => dispatch(updateProductField({ id: p.id, field: "quantity", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 w-28">
                  <EditableCell
                    type="number"
                    value={p.unitPrice}
                    missing={missing.has("unitPrice")}
                    onChange={(v) => dispatch(updateProductField({ id: p.id, field: "unitPrice", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 w-24">
                  <EditableCell
                    type="number"
                    value={p.tax}
                    missing={missing.has("tax")}
                    onChange={(v) => dispatch(updateProductField({ id: p.id, field: "tax", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 w-24">
                  <EditableCell
                    type="number"
                    value={p.discount}
                    onChange={(v) => dispatch(updateProductField({ id: p.id, field: "discount", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 w-32 font-medium">
                  <EditableCell
                    type="number"
                    value={p.priceWithTax}
                    missing={missing.has("priceWithTax")}
                    warning={warnings.includes("priceWithTax")}
                    onChange={(v) => dispatch(updateProductField({ id: p.id, field: "priceWithTax", value: v }))}
                  />
                  <div className="text-xs text-gray-400 px-2">{formatCurrency(p.priceWithTax)}</div>
                </td>
                <td className="px-3 py-1.5 text-xs text-gray-400">{p.sourceFile}</td>
                <td className="px-3 py-1.5">
                  <button
                    onClick={() => dispatch(deleteProduct(p.id))}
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
