# SlideGen AI

AI-powered presentation generator. Enter a topic and let AI create slide content and illustrations automatically.

## Features

- **Auto-generate content** - Uses OpenRouter (free models) to generate slide content
- **AI image generation** - Cloudflare Workers AI integration with multiple models (Stable Diffusion XL, v1.5)
- **Slide editor** - Visual editor to modify titles, content, and speaker notes
- **PPTX export** - Export to standard PowerPoint format

## Installation

**Requirements:** Node.js 18+

```bash
# Install dependencies
npm install
```

## Configuration

Create `server/.env` file with:

```env
# OpenRouter API Key (https://openrouter.ai/keys)
OPENROUTER_API_KEY=sk-or-v1-xxxxx

# Cloudflare Image API
CF_IMAGE_API_URL=https://your-worker.workers.dev/
CF_IMAGE_API_KEY=your-api-key
```

## Running the Application

Open 2 terminals:

```bash
# Terminal 1 - Frontend (Vite)
npm run dev

# Terminal 2 - Backend API
npm run server
```

- Frontend: http://localhost:3000
- Backend: http://localhost:3001

## Project Structure

```
├── App.tsx              # Main application
├── components/          # React components
│   ├── InputForm.tsx    # Topic input form
│   ├── SlidePreview.tsx # Slide display
│   └── SlideEditor.tsx  # Slide editor
├── services/
│   └── geminiService.ts # API calls
├── server/
│   ├── index.js         # Express server
│   └── .env             # Environment variables
└── utils/
    └── pptGenerator.ts  # PPTX export
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/models` | GET | List image models |
| `/api/generate-image` | POST | Generate image |
| `/api/openrouter/models` | GET | List free LLM models |
| `/api/openrouter/generate` | POST | Generate content |
| `/api/health` | GET | Health check |

## License

MIT
