import { createSlice } from "@reduxjs/toolkit";

// Shape of one invoice record:
// { id, serialNumber, customerId, productId, qty, tax, totalAmount, date, sourceFile, missingFields: [] }
//
// IMPORTANT: customerId / productId are REFERENCES into the products / customers slices.
// InvoicesTab resolves the display name live via useSelector, so if a name is edited
// in the Products or Customers tab, the Invoices tab reflects it instantly without
// any extra dispatch - this is what satisfies requirement #3 (real-time cross-tab sync).

const invoicesSlice = createSlice({
  name: "invoices",
  initialState: [],
  reducers: {
    addInvoices: (state, action) => {
      state.push(...action.payload);
    },
    updateInvoiceField: (state, action) => {
      const { id, field, value } = action.payload;
      const invoice = state.find((i) => i.id === id);
      if (invoice) {
        invoice[field] = value;
        if (invoice.missingFields) {
          invoice.missingFields = invoice.missingFields.filter((f) => f !== field);
        }
      }
    },
    deleteInvoice: (state, action) => {
      return state.filter((i) => i.id !== action.payload);
    },
    clearInvoices: () => [],
  },
});

export const { addInvoices, updateInvoiceField, deleteInvoice, clearInvoices } =
  invoicesSlice.actions;

export default invoicesSlice.reducer;
