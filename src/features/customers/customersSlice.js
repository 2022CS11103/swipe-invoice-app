import { createSlice } from "@reduxjs/toolkit";

// Shape of one customer record:
// { id, customerName, phoneNumber, totalPurchaseAmount, email, sourceFile, missingFields: [] }

const customersSlice = createSlice({
  name: "customers",
  initialState: [],
  reducers: {
    addCustomers: (state, action) => {
      state.push(...action.payload);
    },
    addOrUpdateCustomer: (state, action) => {
      const incoming = action.payload;
      const idx = state.findIndex((c) => c.id === incoming.id);
      if (idx !== -1) {
        state[idx] = { ...state[idx], ...incoming };
      } else {
        state.push(incoming);
      }
    },
    appendCustomerSerial: (state, action) => {
      // { id, serialNumber } - lets a customer record accumulate every invoice
      // serial number it's associated with, even across separate file uploads,
      // so a later "line items only" file can still be linked to the right
      // customer by matching serial number.
      const { id, serialNumber } = action.payload;
      if (!serialNumber) return;
      const customer = state.find((c) => c.id === id);
      if (customer) {
        if (!customer.serialNumbers) customer.serialNumbers = [];
        if (!customer.serialNumbers.includes(serialNumber)) {
          customer.serialNumbers.push(serialNumber);
        }
      }
    },
    updateCustomerField: (state, action) => {
      const { id, field, value } = action.payload;
      const customer = state.find((c) => c.id === id);
      if (customer) {
        customer[field] = value;
        if (customer.missingFields) {
          customer.missingFields = customer.missingFields.filter((f) => f !== field);
        }
      }
    },
    incrementCustomerPurchase: (state, action) => {
      // { id, amount } - used when a new invoice adds to a customer's total
      const { id, amount } = action.payload;
      const customer = state.find((c) => c.id === id);
      if (customer) {
        customer.totalPurchaseAmount = (Number(customer.totalPurchaseAmount) || 0) + (Number(amount) || 0);
      }
    },
    deleteCustomer: (state, action) => {
      return state.filter((c) => c.id !== action.payload);
    },
    clearCustomers: () => [],
  },
});

export const {
  addCustomers,
  addOrUpdateCustomer,
  appendCustomerSerial,
  updateCustomerField,
  incrementCustomerPurchase,
  deleteCustomer,
  clearCustomers,
} = customersSlice.actions;

export default customersSlice.reducer;
