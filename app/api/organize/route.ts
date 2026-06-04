import { GoogleGenAI, Type } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { rawNote } = await req.json();

    if (!rawNote || typeof rawNote !== "string") {
      return NextResponse.json({ error: "rawNote is required" }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "Missing GEMINI_API_KEY" }, { status: 500 });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const prompt = `You are a helpful AI assistant for developers. Your task is to organize raw, messy notes into a structured JSON format.
    
    Convert the following raw notes into structured fields.
    Keep wording concise. Extract reproducible steps only if present. Mark status as 'Unfinished' if notes look incomplete, otherwise suggest a reasonable status. Suggest tags based on repeated terms.
    
    Memo Types: Bug, Meeting, Investigation, Setup, Knowledge, Task
    Statuses: Draft, Unfinished, Action Needed, Ready, Resolved

    Raw Notes:
    ${rawNote}
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
             suggestedTitle: { type: Type.STRING },
             summary: { type: Type.STRING },
             memoType: { type: Type.STRING, description: "One of: Bug, Meeting, Investigation, Setup, Knowledge, Task" },
             status: { type: Type.STRING, description: "One of: Draft, Unfinished, Action Needed, Ready, Resolved" },
             reproSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
             keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
             actionItems: { type: Type.ARRAY, items: { type: Type.STRING } },
             risks: { type: Type.ARRAY, items: { type: Type.STRING } },
             tags: { type: Type.ARRAY, items: { type: Type.STRING } },
             keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["suggestedTitle", "summary", "memoType", "status", "reproSteps", "keyPoints", "actionItems", "risks", "tags", "keywords"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No response from AI");
    }

    const result = JSON.parse(response.text);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("AI Organize Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
