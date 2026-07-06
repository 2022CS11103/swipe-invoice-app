import React from "react";
import { useDispatch, useSelector } from "react-redux";
import EditableCell from "./EditableCell";
import { updateCustomerField, deleteCustomer } from "../features/customers/customersSlice";
import { formatCurrency } from "../utils/helpers";

export default function CustomersTab() {
  const dispatch = useDispatch();
  const customers = useSelector((s) => s.customers);

  if (customers.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        No customers yet. Upload a file above to get started.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wide">
          <tr>
            <th className="px-3 py-2 text-left">Customer Name</th>
            <th className="px-3 py-2 text-left">Phone Number</th>
            <th className="px-3 py-2 text-left">Total Purchase Amount</th>
            <th className="px-3 py-2 text-left">Email</th>
            <th className="px-3 py-2 text-left">Source</th>
            <th className="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {customers.map((c) => {
            const missing = new Set(c.missingFields || []);
            return (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="px-3 py-1.5 min-w-[160px]">
                  <EditableCell
                    value={c.customerName}
                    missing={missing.has("customerName")}
                    onChange={(v) => dispatch(updateCustomerField({ id: c.id, field: "customerName", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 w-40">
                  <EditableCell
                    value={c.phoneNumber}
                    missing={missing.has("phoneNumber")}
                    onChange={(v) => dispatch(updateCustomerField({ id: c.id, field: "phoneNumber", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 w-40 font-medium">
                  <EditableCell
                    type="number"
                    value={c.totalPurchaseAmount}
                    missing={missing.has("totalPurchaseAmount")}
                    onChange={(v) =>
                      dispatch(updateCustomerField({ id: c.id, field: "totalPurchaseAmount", value: v }))
                    }
                  />
                  <div className="text-xs text-gray-400 px-2">{formatCurrency(c.totalPurchaseAmount)}</div>
                </td>
                <td className="px-3 py-1.5 w-48">
                  <EditableCell
                    value={c.email}
                    placeholder="optional"
                    onChange={(v) => dispatch(updateCustomerField({ id: c.id, field: "email", value: v }))}
                  />
                </td>
                <td className="px-3 py-1.5 text-xs text-gray-400">{c.sourceFile}</td>
                <td className="px-3 py-1.5">
                  <button
                    onClick={() => dispatch(deleteCustomer(c.id))}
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
