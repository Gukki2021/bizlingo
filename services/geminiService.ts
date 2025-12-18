
import { GoogleGenAI, Type } from "@google/genai";
import { Term, Sentence, DailyResource, Difficulty } from "../types";

// Properly initialize the Google GenAI client following strict guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Export the WebSearchResult type used by TermCard component
export interface WebSearchResult {
  text: string;
  links: { title: string; url: string }[];
}

export const getSentenceVariations = async (sentence: string): Promise<string[]> => {
  try {
    const prompt = `Act as a business communication expert. Rewrite the following business sentence in 2 different professional ways. Original: "${sentence}"`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    return [];
  }
};

export const explainTerm = async (term: string): Promise<string> => {
   try {
     const response = await ai.models.generateContent({
       model: 'gemini-3-flash-preview',
       contents: `Explain the business term "${term}" simply for a non-expert in one short paragraph.`,
     });
     return response.text || "No explanation generated.";
   } catch (e) {
     return "Error generating explanation.";
   }
}

export const getDailyRecommendation = async (topic: string): Promise<DailyResource | null> => {
  try {
    const prompt = `Find a highly-rated, professional Podcast episode OR YouTube video specifically about "${topic}" in a business context. Return JSON with title, url, type ('podcast' or 'video'), and summary.`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: 'application/json',
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                title: { type: Type.STRING },
                url: { type: Type.STRING },
                type: { type: Type.STRING, enum: ['podcast', 'video'] },
                summary: { type: Type.STRING }
            }
        }
      }
    });
    return JSON.parse(response.text || "null");
  } catch (e) {
    return null;
  }
}

export const generateDailySetContent = async (topic: string, difficulty: Difficulty): Promise<{ terms: Omit<Term, 'id' | 'saved'>[], sentences: Omit<Sentence, 'id' | 'saved'>[] }> => {
  const diffContext = difficulty === 'advanced' 
    ? "high-level, sophisticated idioms, complex negotiation tactics, and leadership metaphors. Focus on C-suite level communication." 
    : "foundational workplace vocabulary, common idioms, and clear professional phrases used in daily office communication.";

  try {
     const prompt = `
       Create a comprehensive daily study set for the topic: "${topic}".
       Difficulty Level: ${difficulty} (${diffContext}).
       
       Requirements:
       1. Generate EXACTLY 12 Vocabulary Terms. Each must have English name, Chinese translation, clear explanation, and a realistic example sentence.
       2. Generate EXACTLY 8 Business Sentences/Phrases. Each must have the sentence content and a category (e.g., 'Email', 'Presentation').
       
       Total items: 20. Return as JSON.
     `;

     const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
             terms: {
               type: Type.ARRAY,
               items: {
                  type: Type.OBJECT,
                  properties: {
                    term_en: { type: Type.STRING },
                    term_zh: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    example: { type: Type.STRING },
                    category: { type: Type.STRING }
                  },
                  required: ['term_en', 'term_zh', 'explanation', 'example', 'category']
               }
             },
             sentences: {
               type: Type.ARRAY,
               items: {
                 type: Type.OBJECT,
                 properties: {
                   content: { type: Type.STRING },
                   category: { type: Type.STRING }
                 },
                 required: ['content', 'category']
               }
             }
          }
        }
      }
    });
    
    const data = JSON.parse(response.text || "{}");
    return {
      terms: (data.terms || []).map((t: any) => ({ ...t, examples: [t.example] })),
      sentences: data.sentences || []
    };
  } catch (e) {
    console.error("Error generating daily set", e);
    return { terms: [], sentences: [] };
  }
}

export const generateTermsByTopic = async (topic: string): Promise<Omit<Term, 'id' | 'saved'>[]> => {
  try {
    const prompt = `Generate 12 distinct business English terms related to: "${topic}". Include Chinese translation, explanation, and example.`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term_en: { type: Type.STRING },
              term_zh: { type: Type.STRING },
              explanation: { type: Type.STRING },
              example: { type: Type.STRING },
              category: { type: Type.STRING }
            }
          }
        }
      }
    });
    const data = JSON.parse(response.text || "[]");
    return data.map((item: any) => ({
      term_en: item.term_en,
      term_zh: item.term_zh,
      explanation: item.explanation,
      examples: [item.example],
      category: item.category || topic,
    }));
  } catch (e) {
    return [];
  }
}

export const searchTermOnWeb = async (term: string): Promise<WebSearchResult> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Context for: "${term}".`,
      config: { tools: [{ googleSearch: {} }] },
    });
    const links: { title: string; url: string }[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    chunks.forEach((chunk: any) => { if (chunk.web?.uri) links.push({ title: chunk.web.title || "Source", url: chunk.web.uri }); });
    return { text: response.text || "No results.", links };
  } catch (e) {
    return { text: "Error searching web.", links: [] };
  }
}
