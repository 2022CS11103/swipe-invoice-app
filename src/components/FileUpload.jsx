import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { store } from "../app/store";
import { parseExcel } from "../services/excelService";
import { extractFromFile } from "../services/geminiService";
import { normalizeExtractedData, normSerial } from "../utils/helpers";
import { addProducts } from "../features/products/productsSlice";
import { addCustomers, appendCustomerSerial } from "../features/customers/customersSlice";
import { addInvoices, updateInvoiceField } from "../features/invoices/invoicesSlice";

const ACCEPTED_TYPES = {
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/vnd.ms-excel": [".xls"],
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
};



export default function FileUpload() {
  const dispatch = useDispatch();
  const [processing, setProcessing] = useState([]); // filenames currently being processed
  const [results, setResults] = useState([]); // { name, status: 'success'|'error', message }

  const processFile = useCallback(
    async (file) => {
      setProcessing((p) => [...p, file.name]);
      try {
        const ext = file.name.split(".").pop().toLowerCase();
        let raw;

        if (ext === "xlsx" || ext === "xls") {
          raw = await parseExcel(file);
        } else if (["pdf", "png", "jpg", "jpeg"].includes(ext)) {
          raw = await extractFromFile(file);
        } else {
          throw new Error(`Unsupported file format: .${ext}`);
        }

        // Read directly from the store (not useSelector) so we always normalize
        // against the absolute latest state, even across a fast sequence of
        // multiple file uploads within the same drop.
        const state = store.getState();
        const {
          products: newProducts,
          customers: newCustomers,
          invoices: newInvoices,
          customerSerialUpdates,
          serialToCustomerId,
          rawCounts,
        } = normalizeExtractedData(raw, state.products, state.customers, state.invoices, file.name);

        if (newProducts.length) dispatch(addProducts(newProducts));
        if (newCustomers.length) dispatch(addCustomers(newCustomers));
        if (newInvoices.length) dispatch(addInvoices(newInvoices));
        customerSerialUpdates.forEach((update) => dispatch(appendCustomerSerial(update)));

        // Backfill: this file's customer/serial links might resolve invoices that
        // were created by an EARLIER upload (e.g. a "line items" file uploaded
        // before its companion "party ledger" file). Without this, the join only
        // works in one direction and depends on upload order.
        const freshInvoices = store.getState().invoices;
        freshInvoices.forEach((inv) => {
          if (!inv.customerId && inv.serialNumber) {
            const linkedId = serialToCustomerId[normSerial(inv.serialNumber)];
            if (linkedId) {
              dispatch(updateInvoiceField({ id: inv.id, field: "customerId", value: linkedId }));
            }
          }
        });

        const rawTotal = rawCounts.invoices + rawCounts.products + rawCounts.customers;
        if (rawTotal === 0) {
          throw new Error("No recognizable invoice data found in this file.");
        }

        const newTotal = newProducts.length + newCustomers.length + newInvoices.length;
        if (newTotal === 0) {
          setResults((r) => [
            ...r,
            {
              name: file.name,
              status: "success",
              message: "No new records — this data was already extracted from a previous upload.",
            },
          ]);
          toast.info(`${file.name}: already up to date`);
          return;
        }

        const missingCount =
          newInvoices.filter((i) => i.missingFields.length).length +
          newProducts.filter((p) => p.missingFields.length).length +
          newCustomers.filter((c) => c.missingFields.length).length;

        setResults((r) => [
          ...r,
          {
            name: file.name,
            status: "success",
            message: `Extracted ${newInvoices.length} invoice(s), ${newProducts.length} product(s), ${newCustomers.length} customer(s)${
              missingCount ? ` — ${missingCount} record(s) have missing fields to review` : ""
            }`,
          },
        ]);
        toast.success(`${file.name}: extraction complete`);
      } catch (err) {
        console.error(err);
        setResults((r) => [...r, { name: file.name, status: "error", message: err.message }]);
        toast.error(`${file.name}: ${err.message}`);
      } finally {
        setProcessing((p) => p.filter((n) => n !== file.name));
      }
    },
    [dispatch]
  );

  const onDrop = useCallback(
    (acceptedFiles, rejectedFiles) => {
      rejectedFiles.forEach((rf) => {
        toast.error(`${rf.file.name}: unsupported file format`);
        setResults((r) => [
          ...r,
          { name: rf.file.name, status: "error", message: "Unsupported file format" },
        ]);
      });
      // Process sequentially so de-duplication against Redux state stays consistent
      acceptedFiles.reduce((chain, file) => chain.then(() => processFile(file)), Promise.resolve());
    },
    [processFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    multiple: true,
  });

  return (
    <div className="mb-6">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          isDragActive ? "border-brand-500 bg-brand-50" : "border-gray-300 hover:border-brand-400 bg-white"
        }`}
      >
        <input {...getInputProps()} />
        <p className="text-gray-700 font-medium">
          {isDragActive ? "Drop files here…" : "Drag & drop invoices here, or click to browse"}
        </p>
        <p className="text-sm text-gray-400 mt-1">Supports Excel (.xlsx), PDF, and images (.png, .jpg)</p>
      </div>

      {processing.length > 0 && (
        <div className="mt-3 text-sm text-brand-600">
          Processing: {processing.join(", ")}…
        </div>
      )}

      {results.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {results.map((r, i) => (
            <li key={i} className={r.status === "success" ? "text-green-700" : "text-red-600"}>
              <span className="font-medium">{r.name}:</span> {r.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
