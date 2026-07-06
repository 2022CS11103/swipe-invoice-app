# Swipe — Automated Data Extraction & Invoice Management

A React + Redux app that ingests invoices in Excel, PDF, or image form, extracts
structured data using Google Gemini (for PDFs/images) or direct parsing (for Excel),
and organizes it into three synchronized tabs: **Invoices**, **Products**, **Customers**.

## 1. Setup

```bash
npm install
cp .env.example .env   # fill in your Gemini key (see below)
npm start
```

### API key options

- **Recommended (production / Vercel deploy):** set `GEMINI_API_KEY` (no `REACT_APP_` prefix)
  in your Vercel project's Environment Variables. The app calls `/api/extract`, a serverless
  function (`api/extract.js`) that holds the key server-side — it never reaches the browser.
- **Local dev fallback:** set `REACT_APP_GEMINI_API_KEY` in `.env`. If `/api/extract` isn't
  reachable (e.g. running only `npm start` without `vercel dev`), the app falls back to calling
  the Gemini SDK directly from the browser. This is fine for local testing but not for
  production, since it ships the key in the client bundle.

## 2. Architecture

```
src/
 ├─ app/store.js                 Redux store (invoices, products, customers slices)
 ├─ features/*/*.slice.js        Redux Toolkit slices — single source of truth per entity
 ├─ services/excelService.js     Deterministic Excel parsing (xlsx library)
 ├─ services/geminiService.js    Gemini-based extraction for PDFs/images
 ├─ utils/helpers.js             Normalizes raw extraction output into Redux records
 ├─ utils/validators.js          Required-field + sanity-check validation
 ├─ components/FileUpload.jsx    Drop zone, routes files, dispatches normalized data
 ├─ components/*Tab.jsx          Editable tables for each entity
 └─ components/EditableCell.jsx  Inline-editable cell with missing-field highlighting
api/extract.js                   Vercel serverless proxy to Gemini (keeps API key server-side)
```

### Why cross-tab sync "just works"

Invoices do **not** store a copy of the customer/product name. Instead each invoice record
stores `customerId` and `productId` — references into the `products` and `customers` Redux
slices. `InvoicesTab.jsx` resolves the display name live via `useSelector` on every render.
So when you edit a product's name in the Products tab, `updateProductField` mutates that one
record in the `products` slice, and the Invoices tab (which is subscribed to that slice)
re-renders automatically with the new name — no extra syncing code needed. This directly
satisfies requirement #3 in the assignment brief.

### De-duplication across files

When multiple files mention the same customer or product (e.g. "Rahul Sharma" appears in
both an Excel sheet and a PDF invoice), `utils/helpers.js` matches by normalized name and
reuses the existing Redux `id` instead of creating a duplicate row, then links new invoices
to that shared id.

## 3. AI Data Extraction

- **Excel files** are parsed directly with the `xlsx` library — headers are matched
  case-insensitively against a list of common spellings (`serial number` / `serial no` / `sr no`,
  etc.) since spreadsheets are already structured; no AI call is needed here.
- **PDF and image files** are sent to **Gemini 1.5 Flash** (multimodal) with a strict prompt
  (`geminiService.js`) that forces the model to return JSON matching our exact schema and to
  use `null` rather than guessing when a field isn't legible. This keeps hallucination low and
  makes missing-field detection reliable.
- Both paths converge on the same normalized schema (`{ invoices, products, customers }`)
  before hitting Redux, so the rest of the app doesn't care which extraction method was used.

## 4. Validation & Error Handling

- `utils/validators.js` defines the required fields for each tab per the assignment spec and
  flags any that are `null`/empty as `missingFields` on the record.
- `EditableCell.jsx` highlights missing fields in red with a "Missing — click to fill" prompt;
  editing the cell clears the flag.
- Basic accuracy checks (e.g. `priceWithTax` vs. `unitPrice × quantity + tax − discount`) are
  flagged in amber as warnings, without blocking the user.
- Unsupported file types and extraction failures surface as toast notifications
  (`react-toastify`) plus an inline status line under the upload box.

## 5. Test Cases

Run each file/combination from the assignment's `assignment_test_cases` dataset through the
upload box and confirm rows land correctly in all three tabs:

| Case | Description | Status |
|------|-------------|--------|
| 1 | Invoice PDFs | ⬜ add your result |
| 2 | Invoice PDF + Images | ⬜ add your result |
| 3 | Single Excel file | ⬜ add your result |
| 4 | Multiple Excel files | ⬜ add your result |
| 5 | Mixed file types together | ⬜ add your result |

> Replace the checkboxes above with ✅ / notes and attach screenshots or a short screen
> recording per the submission instructions once you've run the real dataset.

## 6. Deployment

1. Push this repo to a public GitHub repository.
2. Deploy on Vercel (`vercel --prod`) — this automatically picks up `api/extract.js` as a
   serverless function.
3. Add `GEMINI_API_KEY` under Vercel → Project → Settings → Environment Variables.
4. Submit the deployed URL + repo link via the assignment form.

## Known limitations

- Gemini extraction quality depends on scan/photo clarity; very low-quality images may need
  manual correction via the inline-editable cells.
- The browser-SDK fallback path exposes the API key client-side — only use it for local testing.
- Currency formatting assumes INR (₹); adjust `utils/helpers.js#formatCurrency` if needed.
