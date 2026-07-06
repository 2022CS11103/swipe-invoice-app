import React from "react";
import { useSelector } from "react-redux";

const TAB_CONFIG = [
  { key: "invoices", label: "Invoices" },
  { key: "products", label: "Products" },
  { key: "customers", label: "Customers" },
];

export default function Tabs({ active, onChange }) {
  const counts = useSelector((s) => ({
    invoices: s.invoices.length,
    products: s.products.length,
    customers: s.customers.length,
  }));

  return (
    <div className="flex gap-1 border-b border-gray-200 mb-4">
      {TAB_CONFIG.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            active === tab.key
              ? "border-brand-600 text-brand-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          {tab.label}
          <span className="ml-2 text-xs text-gray-400">{counts[tab.key]}</span>
        </button>
      ))}
    </div>
  );
}
