import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config({ quiet: true });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// normalizes any date string Gemini might return into a valid JS Date
const parseDate = (dateStr) => {
  if (!dateStr) return null;

  // already ISO format: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return new Date(dateStr);

  // DD-MM-YYYY or DD/MM/YYYY or D-M-YYYY
  const dmyMatch = dateStr.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
  if (dmyMatch) {
    const [, day, month, year] = dmyMatch;
    return new Date(`${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`);
  }

  // fallback — let JS try
  const fallback = new Date(dateStr);
  if (!isNaN(fallback)) return fallback;

  throw new Error(`Unable to parse date: "${dateStr}"`);
};

const parseDocumentWithGemini = async (file, documentType) => {
  try {
    const base64File = file.buffer.toString("base64");

    let prompt = "";

    if (documentType === "po") {
      prompt = `
      Extract structured JSON from this Purchase Order.

      Return ONLY valid JSON in this exact format (dates must be YYYY-MM-DD):
      {
        "poNumber": "",
        "poDate": "YYYY-MM-DD",
        "vendorName": "",
        "items": [
          {
            "itemCode": "",
            "itemDescription": "",
            "itemQuantity": 0
          }
        ]
      }
      `;
    }

    if (documentType === "grn") {
      prompt = `
      Extract structured JSON from this GRN.

      Return ONLY valid JSON (dates must be YYYY-MM-DD):
      {
        "grnNumber": "",
        "poNumber": "",
        "grnDate": "YYYY-MM-DD",
        "items": [
          {
            "itemCode": "",
            "description": "",
            "receivedQuantity": 0
          }
        ]
      }
      `;
    }

    if (documentType === "invoice") {
      prompt = `
      Extract structured JSON from this Invoice.

      Return ONLY valid JSON (dates must be YYYY-MM-DD):
      {
        "invoiceNumber": "",
        "poNumber": "",
        "invoiceDate": "YYYY-MM-DD",
        "items": [
          {
            "itemCode": "",
            "description": "",
            "quantity": 0
          }
        ]
      }
      `;
    }

    const result = await model.generateContent([
      {
        inlineData: {
          data: base64File,
          mimeType: file.mimetype,
        },
      },
      prompt,
    ]);

    const response = await result.response;
    const text = response.text();

    const cleanedText = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const parsedJSON = JSON.parse(cleanedText);

    // normalize dates regardless of what format Gemini returned
    if (parsedJSON.poDate)      parsedJSON.poDate      = parseDate(parsedJSON.poDate);
    if (parsedJSON.grnDate)     parsedJSON.grnDate     = parseDate(parsedJSON.grnDate);
    if (parsedJSON.invoiceDate) parsedJSON.invoiceDate = parseDate(parsedJSON.invoiceDate);

    return parsedJSON;

  } catch (error) {
    console.error("Gemini parsing error:", error);
    throw new Error("Failed to parse document using Gemini: " + error.message);
  }
};

export default parseDocumentWithGemini;