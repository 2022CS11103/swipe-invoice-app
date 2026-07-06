import { GoogleGenAI } from "@google/genai";

export const EXTRACTION_PROMPT = `
You are an invoice data extraction engine. Extract all invoice, product, and customer
information from the attached document (which may be an invoice PDF or a photo/scan of one).

Return ONLY valid JSON (no markdown fences, no commentary) matching EXACTLY this schema:

{
  "invoices": [
    {
      "serialNumber": string|null,
      "customerName": string|null,
      "productName": string|null,
      "qty": number|null,
      "tax": number|null,
      "totalAmount": number|null,
      "date": string|null
    }
  ],
  "products": [
    {
      "name": string|null,
      "quantity": number|null,
      "unitPrice": number|null,
      "tax": number|null,
      "priceWithTax": number|null,
      "discount": number|null
    }
  ],
  "customers": [
    {
      "customerName": string|null,
      "phoneNumber": string|null,
      "totalPurchaseAmount": number|null
    }
  ]
}

Rules:
- If a document has multiple line items, create one "invoices" entry and one "products" entry PER line item, all sharing the same serialNumber/customerName/date.
- Never invent data. If a field is not present or not legible, set it to null - do not guess.
- Dates should be normalized to YYYY-MM-DD when possible, otherwise keep the original text.
- Numbers must be plain numbers (no currency symbols, no commas).
- Output raw JSON only.
`;

const MODEL_NAME = "gemini-3.5-flash";

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function cleanJson(text) {
  return text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
}

/**
 * Preferred path: call our own serverless function (/api/extract) which holds the
 * Gemini API key server-side. This avoids shipping the key in the client bundle.
 */
async function extractViaServerlessProxy(file) {
  const base64 = await fileToBase64(file);
  const res = await fetch("/api/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mimeType: file.type,
      data: base64,
      prompt: EXTRACTION_PROMPT,
    }),
  });
  if (!res.ok) {
    throw new Error(`Extraction proxy failed: ${res.status}`);
  }
  const json = await res.json();
  return json; // already parsed { invoices, products, customers }
}

/**
 * Fallback path: call Gemini directly from the browser using the current
 * @google/genai SDK (supports both legacy "AIza..." and current "AQ...." key formats).
 * Only used in local dev when REACT_APP_GEMINI_API_KEY is set and /api/extract isn't
 * available. NOT recommended for production deploys (exposes the API key).
 */
async function extractViaBrowserSDK(file) {
  const apiKey = process.env.REACT_APP_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "No extraction method available: deploy /api/extract or set REACT_APP_GEMINI_API_KEY for local dev."
    );
  }
  const ai = new GoogleGenAI({ apiKey });
  const base64 = await fileToBase64(file);

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: [
      {
        role: "user",
        parts: [
          { text: EXTRACTION_PROMPT },
          { inlineData: { data: base64, mimeType: file.type } },
        ],
      },
    ],
  });

  const text = cleanJson(response.text);
  return JSON.parse(text);
}

/**
 * Main entry point used by FileUpload.jsx for any PDF or image file.
 * Tries the serverless proxy first, falls back to direct browser SDK call.
 */
export async function extractFromFile(file) {
  try {
    return await extractViaServerlessProxy(file);
  } catch (proxyError) {
    console.warn("Serverless extraction proxy unavailable, falling back to browser SDK:", proxyError.message);
    return await extractViaBrowserSDK(file);
  }
}
