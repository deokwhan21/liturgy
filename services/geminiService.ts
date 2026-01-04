
import { GoogleGenAI } from "@google/genai";

export const getLiturgicalReflection = async (dayName: string, season: string, color: string) => {
  // Create instance right before call to ensure latest API key is used
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `개신교 교회력에서 '${dayName}'(절기: ${season}, 색상: ${color})의 의미와 이 시기에 목회자가 성도들에게 전하면 좋을 짧은 묵상 메시지를 한국어로 작성해줘.`,
      config: {
        temperature: 0.7,
        maxOutputTokens: 500,
      }
    });
    return response.text;
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    if (error.message?.includes("not found")) {
      throw new Error("Requested entity was not found. Please select a valid API key.");
    }
    return "교회력에 따른 묵상 정보를 가져오는 데 실패했습니다. 하지만 이 시기는 우리 신앙의 성장을 돕는 귀한 시간입니다.";
  }
};
