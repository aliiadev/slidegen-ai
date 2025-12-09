import { GeneratorSettings, Presentation } from "../types";

// JSON schema for presentation structure
const presentationSchema = {
  title: "string",
  subtitle: "string",
  slides: [{
    title: "string",
    content: ["string"],
    layout: "title|bullets|split_image_right|split_image_left|chart|statement",
    speakerNotes: "string",
    imagePrompt: "string",
    chartData: { type: "bar|pie|line", title: "string", labels: ["string"], values: ["number"] }
  }]
};

export const generatePresentationStructure = async (settings: GeneratorSettings): Promise<Presentation> => {
  if (!settings.contentModel) {
    throw new Error("Vui lòng chọn một AI model để tạo content");
  }

  const systemInstruction = `You are a world-class presentation designer. 
  Create a detailed PowerPoint blueprint based on the user's request. 
  Ensure the content is structured, engaging, and fits the requested tone (${settings.tone}).
  The output must be strictly valid JSON matching this schema:
  ${JSON.stringify(presentationSchema, null, 2)}
  
  Layout options: title, bullets, split_image_right, split_image_left, chart, statement
  Include diverse layouts. If the content involves data or statistics, use the 'chart' layout.
  For the 'title' layout, content can be empty or a short motto.
  For 'statement' layout, content should be a single powerful sentence.
  Speaker notes should be conversational and detailed.
  IMPORTANT: Return ONLY valid JSON, no markdown code blocks.`;

  const prompt = `
    Topic: ${settings.topic}
    Source Material: ${settings.sourceText ? settings.sourceText.substring(0, 10000) : "Generate comprehensive content based on the topic."}
    Number of Slides: ${settings.slideCount}
    Target Audience Tone: ${settings.tone}
  `;

  // Call OpenRouter via backend API
  const response = await fetch("/api/openrouter/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt,
      systemPrompt: systemInstruction,
      model: settings.contentModel
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "OpenRouter API failed");
  }

  try {
    // Clean response - remove markdown code blocks if present
    let cleanJson = data.content.trim();
    if (cleanJson.startsWith("```json")) {
      cleanJson = cleanJson.slice(7);
    } else if (cleanJson.startsWith("```")) {
      cleanJson = cleanJson.slice(3);
    }
    if (cleanJson.endsWith("```")) {
      cleanJson = cleanJson.slice(0, -3);
    }
    cleanJson = cleanJson.trim();

    const parsed = JSON.parse(cleanJson) as Omit<Presentation, 'theme'>;
    return {
      ...parsed,
      theme: settings.theme,
      slides: parsed.slides.map((s, i) => ({ ...s, id: `slide-${i}-${Date.now()}` }))
    };
  } catch (e) {
    console.error("Failed to parse response:", data.content);
    throw new Error("Failed to generate valid presentation structure. Try a different model.");
  }
};

export const generateSlideImage = async (prompt: string, model?: string): Promise<string> => {
  const response = await fetch("/api/generate-image", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt, model }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Lỗi HTTP ${response.status}: ${response.statusText}`);
  }

  return data.imageUrl;
};

// Fetch available image models from API
export const getImageModels = async (): Promise<Array<{ id: string, name: string, description: string }>> => {
  try {
    const response = await fetch("/api/models");
    const data = await response.json();
    return data.models;
  } catch (error) {
    console.error("Failed to fetch models:", error);
    return [];
  }
};

// OpenRouter types
export interface OpenRouterModel {
  id: string;
  name: string;
  contextLength: number;
  description: string;
}

// Fetch free models from OpenRouter
export const getOpenRouterModels = async (): Promise<OpenRouterModel[]> => {
  try {
    const response = await fetch("/api/openrouter/models");
    const data = await response.json();
    return data.models || [];
  } catch (error) {
    console.error("Failed to fetch OpenRouter models:", error);
    return [];
  }
};