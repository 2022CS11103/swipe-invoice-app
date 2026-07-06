// Vercel serverless function: POST /api/extract
// Body: { mimeType: string, data: base64string, prompt: string }
// Response: parsed JSON matching { invoices, products, customers }
//
// Set GEMINI_API_KEY in your Vercel project's Environment Variables (server-side only,
// do NOT prefix with REACT_APP_ so it's never bundled into the client).

const { GoogleGenAI } = require("@google/genai");

const MODEL_NAME = "gemini-3.5-flash";

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server" });
    return;
  }

  const { mimeType, data, prompt } = req.body || {};
  if (!mimeType || !data || !prompt) {
    res.status(400).json({ error: "mimeType, data, and prompt are required" });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }, { inlineData: { data, mimeType } }],
        },
      ],
    });

    const text = response.text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(text);
    res.status(200).json(parsed);
  } catch (err) {
    console.error("Gemini extraction error:", err);
    res.status(500).json({ error: "Extraction failed", details: err.message });
  }
};
