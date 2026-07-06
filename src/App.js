import React, { useState } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import FileUpload from "./components/FileUpload";
import Tabs from "./components/Tabs";
import InvoicesTab from "./components/InvoicesTab";
import ProductsTab from "./components/ProductsTab";
import CustomersTab from "./components/CustomersTab";

export default function App() {
  const [activeTab, setActiveTab] = useState("invoices");

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Swipe — Invoice Extraction</h1>
            <p className="text-sm text-gray-500">Upload invoices (Excel / PDF / Images) and let AI organize the data.</p>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <FileUpload />
        <Tabs active={activeTab} onChange={setActiveTab} />
        {activeTab === "invoices" && <InvoicesTab />}
        {activeTab === "products" && <ProductsTab />}
        {activeTab === "customers" && <CustomersTab />}
      </main>

      <ToastContainer position="bottom-right" autoClose={4000} />
    </div>
  );
}
