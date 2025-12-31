
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeReceipt(base64Image: string, categories: string[]) {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Image.split(',')[1] || base64Image,
              },
            },
            {
              text: `Analyze this receipt. Extract the total amount, suggest the most appropriate category from this list: ${categories.join(', ')}. If none fit perfectly, pick the closest one. Also provide a brief description. Return the result in JSON format.`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            amount: { type: Type.NUMBER, description: 'The total amount spent' },
            category: { type: Type.STRING, description: 'The suggested category' },
            description: { type: Type.STRING, description: 'Brief description of the purchase' },
          },
          required: ['amount', 'category', 'description'],
        },
      },
    });

    const result = JSON.parse(response.text || '{}');
    return result;
  } catch (error) {
    console.error('Error analyzing receipt:', error);
    return null;
  }
}

export async function getFinancialTip(transactions: any[]) {
  try {
    const summary = transactions.slice(-10).map(t => `${t.type}: ${t.amount} in ${t.category}`).join(', ');
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Given these recent transactions: ${summary}. Provide one short, helpful financial tip or insight in one sentence.`,
    });
    return response.text;
  } catch (error) {
    return "Keep tracking your expenses to build better financial habits!";
  }
}
