
import { GoogleGenAI, GenerateContentResponse, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { AI_SYSTEM_INSTRUCTION } from "../constants";
import { ChatMessage } from "../types";

const API_KEY = process.env.API_KEY || '';

const CALL_US = "Please call Aardee Plumbing directly at (251) 765-0333 for immediate assistance!";

/**
 * Sends the whole conversation so Gracie remembers earlier answers
 * (name, phone, address...) and can ask the intake questions one at a time.
 */
export const getChatReply = async (history: ChatMessage[]) => {
  if (!API_KEY) {
    console.error("API Key not found");
    return `I'm having trouble connecting right now. ${CALL_US}`;
  }

  // Gemini expects the conversation to start with a user turn, so skip the
  // opening greeting (the system instruction already tells Gracie who she is).
  const firstUser = history.findIndex(m => m.role === 'user');
  if (firstUser === -1) return CALL_US;
  const contents = history.slice(firstUser).map(m => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents,
      config: {
        systemInstruction: AI_SYSTEM_INSTRUCTION,
        temperature: 0.7,
        maxOutputTokens: 300,
        safetySettings: [
          {
            category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
            threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
          },
          {
            category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
            threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
          },
        ],
      }
    });

    return response.text || `I'm sorry, I couldn't generate a response. ${CALL_US}`;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    return `I'm sorry, I'm experiencing some technical difficulties. ${CALL_US}`;
  }
};
