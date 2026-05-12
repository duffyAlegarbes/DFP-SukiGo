import { GoogleGenerativeAI } from "@google/generative-ai";

// REPLACE THIS with your actual key from AI Studio
const API_KEY = "AIzaSyB2maNhuXpQJP90Ks8lFRXb4BZYV7OVvQk";

const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

export const getSmartReplies = async (lastMessage: string) => {
  try {
    const prompt = `
      You are a helpful Cebuano shop assistant for a local marketplace app called SukiGo.
      Based on this buyer's message: "${lastMessage}", suggest exactly 3 extremely short and friendly replies for the seller.
      Rules:
      1. Mix Cebuano and English (Suki style).
      2. Keep each suggestion under 5 words.
      3. Format the response as a simple comma-separated list.
      Example: "Yes available pa, Pila imo kuhaon?, Sold out na po"
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Split the comma-separated list into an array
    return text.split(',').map(s => s.trim());
  } catch (error) {
    console.error("Gemini Error:", error);
    return ["Sige po", "Ok ra", "Available pa"]; // Fallback suggestions
  }
};