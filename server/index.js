import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });
import express from 'express';
import cors from 'cors';
import { OpenRouter } from '@openrouter/sdk';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const openrouter = new OpenRouter({ apiKey: OPENROUTER_API_KEY });

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Available image generation models
const IMAGE_MODELS = [
    { id: '@cf/bytedance/stable-diffusion-xl-lightning', name: 'SD XL Lightning (Fast)', description: 'Fast generation, good quality' },
    { id: '@cf/stabilityai/stable-diffusion-xl-base-1.0', name: 'SD XL Base 1.0', description: 'High quality, balanced speed' },
    { id: '@cf/runwayml/stable-diffusion-v1-5-img2img', name: 'SD v1.5 Img2Img', description: 'Image-to-image generation' }
];

// Get available models
app.get('/api/models', (req, res) => {
    res.json({ models: IMAGE_MODELS });
});

// Image generation endpoint
app.post('/api/generate-image', async (req, res) => {
    const { prompt, model } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    // Use provided model or default to first one
    const selectedModel = model || IMAGE_MODELS[0].id;
    console.log(`[${new Date().toISOString()}] Generating image with model: ${selectedModel}`);
    console.log(`   Prompt: "${prompt.substring(0, 50)}..."`);

    const workerUrl = process.env.CF_IMAGE_API_URL;
    const apiKey = process.env.CF_IMAGE_API_KEY;

    try {
        const response = await fetch(workerUrl, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ prompt, model: selectedModel }),
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const blob = await response.blob();
        const arrayBuffer = await blob.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString("base64");
        const mimeType = blob.type || "image/jpeg";
        const dataUrl = `data:${mimeType};base64,${base64}`;

        console.log(`[${new Date().toISOString()}] Image generated successfully`);
        res.json({ imageUrl: dataUrl, model: selectedModel });
    } catch (error) {
        console.error("Image generation failed:", error);
        res.status(500).json({
            error: 'Không thể tạo ảnh với model này. Vui lòng thử model khác.',
            model: selectedModel
        });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ===== OpenRouter Integration =====

// Cache for OpenRouter models (refresh every 10 minutes)
let openRouterModelsCache = null;
let openRouterCacheTime = 0;
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

// Get free models from OpenRouter
app.get('/api/openrouter/models', async (req, res) => {
    const now = Date.now();

    // Return cached if valid
    if (openRouterModelsCache && (now - openRouterCacheTime) < CACHE_DURATION) {
        return res.json({ models: openRouterModelsCache });
    }

    try {
        console.log(`[${new Date().toISOString()}] Fetching OpenRouter models...`);
        const response = await fetch('https://openrouter.ai/api/v1/models');
        const data = await response.json();

        // Filter free models (pricing.prompt and pricing.completion are "0")
        const freeModels = data.data
            .filter(model => {
                const pricing = model.pricing;
                return pricing && pricing.prompt === "0" && pricing.completion === "0";
            })
            .map(model => ({
                id: model.id,
                name: model.name,
                contextLength: model.context_length,
                description: model.description || ''
            }))
            .sort((a, b) => a.name.localeCompare(b.name));

        // Cache results
        openRouterModelsCache = freeModels;
        openRouterCacheTime = now;

        console.log(`[${new Date().toISOString()}] Found ${freeModels.length} free models`);
        res.json({ models: freeModels });
    } catch (error) {
        console.error("Failed to fetch OpenRouter models:", error);
        res.status(500).json({ error: 'Không thể lấy danh sách models từ OpenRouter' });
    }
});

// Generate content using OpenRouter SDK
app.post('/api/openrouter/generate', async (req, res) => {
    const { prompt, systemPrompt, model } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    console.log(`[${new Date().toISOString()}] Generating content with: ${model}`);

    try {
        const messages = [];

        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        const completion = await openrouter.chat.send({
            model: model || 'google/gemma-2-9b-it:free',
            messages
        });

        const content = completion.choices?.[0]?.message?.content;

        if (!content) {
            throw new Error('No content in response');
        }

        console.log(`[${new Date().toISOString()}] Content generated successfully`);
        res.json({ content, model });
    } catch (error) {
        console.error("OpenRouter generation failed:", error);
        res.status(500).json({
            error: `Không thể tạo content với model này: ${error.message}. Vui lòng thử model khác.`,
            model
        });
    }
});

// Optimize image prompt using AI
app.post('/api/optimize-prompt', async (req, res) => {
    const { prompt, type = 'image', model } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    // Use provided model or default to a free one
    const selectedModel = model || 'google/gemma-2-9b-it:free';
    console.log(`[${new Date().toISOString()}] Optimizing prompt with ${selectedModel}: "${prompt.substring(0, 50)}..."`);

    try {
        const systemPrompt = type === 'background'
            ? `You are an expert at writing prompts for AI image generation. Convert the user's simple description into an optimized prompt for generating a professional presentation BACKGROUND image.

Rules:
- Output ONLY the optimized prompt, nothing else
- Focus on abstract, atmospheric visuals
- Include style keywords: colors, gradients, lighting, mood
- Add quality keywords: high quality, detailed, 4k, professional
- NO text, NO objects, NO people - just abstract background
- Keep it under 150 words`
            : `You are an expert at writing prompts for AI image generation. Convert the user's simple description into an optimized prompt for generating a professional illustration.

Rules:
- Output ONLY the optimized prompt, nothing else
- Be specific about style: modern, corporate, clean, professional
- Include composition details: layout, lighting, colors
- Add quality keywords: high quality, detailed, 4k
- Keep it under 150 words`;

        const completion = await openrouter.chat.send({
            model: selectedModel,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: prompt }
            ]
        });


        const optimizedPrompt = completion.choices?.[0]?.message?.content?.trim();

        if (!optimizedPrompt) {
            throw new Error('No response from AI');
        }

        console.log(`[${new Date().toISOString()}] Prompt optimized successfully`);
        res.json({ optimizedPrompt });
    } catch (error) {
        console.error("Prompt optimization failed:", error);
        res.status(500).json({ error: 'Failed to optimize prompt' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Image API Server running at http://localhost:${PORT}`);
    console.log(`   POST /api/generate-image - Generate image from prompt`);
    console.log(`   POST /api/optimize-prompt - Optimize image prompt`);
    console.log(`   GET  /api/openrouter/models - Get free OpenRouter models`);
    console.log(`   POST /api/openrouter/generate - Generate content via OpenRouter`);
    console.log(`   GET  /api/health - Health check`);
});

