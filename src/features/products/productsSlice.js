import { createSlice } from "@reduxjs/toolkit";

// Shape of one product record:
// { id, name, quantity, unitPrice, tax, priceWithTax, discount, sourceFile, missingFields: [] }

const productsSlice = createSlice({
  name: "products",
  initialState: [],
  reducers: {
    addProducts: (state, action) => {
      // action.payload: array of product objects (already have ids)
      state.push(...action.payload);
    },
    addOrUpdateProduct: (state, action) => {
      const incoming = action.payload;
      const idx = state.findIndex((p) => p.id === incoming.id);
      if (idx !== -1) {
        state[idx] = { ...state[idx], ...incoming };
      } else {
        state.push(incoming);
      }
    },
    updateProductField: (state, action) => {
      // { id, field, value }
      const { id, field, value } = action.payload;
      const product = state.find((p) => p.id === id);
      if (product) {
        product[field] = value;
        // clear missing-field flag once user fills it in
        if (product.missingFields) {
          product.missingFields = product.missingFields.filter((f) => f !== field);
        }
      }
    },
    deleteProduct: (state, action) => {
      return state.filter((p) => p.id !== action.payload);
    },
    clearProducts: () => [],
  },
});

export const {
  addProducts,
  addOrUpdateProduct,
  updateProductField,
  deleteProduct,
  clearProducts,
} = productsSlice.actions;

export default productsSlice.reducer;
