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

  const toneGuide: Record<string, string> = {
    business: "Professional, data-driven, confident. Use industry terminology where appropriate.",
    friendly: "Warm, approachable, conversational. Use simple language and relatable examples.",
    academic: "Scholarly, well-researched, precise. Include citations concepts and formal structure.",
    persuasive: "Compelling, action-oriented, emotionally engaging. Use powerful calls-to-action."
  };

  const systemInstruction = `You are a world-class presentation designer with expertise in storytelling and visual communication.

TASK: Create a professional PowerPoint presentation blueprint.

OUTPUT FORMAT: Return ONLY valid JSON (no markdown, no code blocks, no explanations).

JSON SCHEMA:
${JSON.stringify(presentationSchema, null, 2)}

LAYOUT GUIDE:
- "title": Opening slide with main title and subtitle. Content: empty or short tagline.
- "bullets": Standard content with 3-5 bullet points. Most common layout.
- "split_image_right": Text on left, image placeholder on right. Good for explaining concepts.
- "split_image_left": Image on left, text on right. Good for storytelling.
- "chart": Data visualization. Requires chartData with type (bar/pie/line), labels, values.
- "statement": Single impactful quote or key message. Content: one powerful sentence.

CONTENT GUIDELINES:
1. First slide must be "title" layout with compelling title and subtitle
2. Use diverse layouts - don't repeat same layout consecutively
3. Each bullet point: concise (10-15 words max), actionable, valuable
4. Include at least one "chart" if topic involves data/statistics/comparisons
5. Include at least one "statement" for emphasis on key message
6. End with a strong "bullets" or "statement" slide (conclusion/call-to-action)

IMAGE PROMPTS:
- Write detailed, visual prompts for AI image generation
- Style: professional, modern, corporate-appropriate
- Format: "[Subject] in [style], [colors], [mood], high quality, detailed"

SPEAKER NOTES:
- Conversational talking points for presenter
- Include key points to emphasize, transitions, timing hints
- 3-5 sentences per slide

TONE: ${toneGuide[settings.tone] || toneGuide.business}`;

  const prompt = `Create a ${settings.slideCount}-slide presentation about:

TOPIC: ${settings.topic}

${settings.sourceText ? `REFERENCE MATERIAL:\n${settings.sourceText.substring(0, 8000)}` : "Generate comprehensive, well-researched content based on the topic."}

Remember: Output ONLY valid JSON, exactly matching the schema provided.`;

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

    const parsed = JSON.parse(cleanJson) as Omit<Presentation, 'theme' | 'customBackground' | 'textColor'>;
    return {
      ...parsed,
      theme: settings.theme,
      customBackground: settings.customBackground,
      textColor: settings.textColor,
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

// Optimize image prompt using AI
export const optimizePrompt = async (
  prompt: string,
  type: 'background' | 'image' = 'image',
  model?: string
): Promise<string> => {
  const response = await fetch("/api/optimize-prompt", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, type, model }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Failed to optimize prompt');
  }

  return data.optimizedPrompt;
};