import React, { useState, useEffect } from 'react';
import { GeneratorSettings, Presentation, Slide } from './types';
import InputForm from './components/InputForm';
import SlidePreview from './components/SlidePreview';
import SlideEditor from './components/SlideEditor';
import ProgressBar from './components/ProgressBar';
import { generatePresentationStructure, generateSlideImage, getImageModels } from './services/geminiService';
import { exportPresentation } from './utils/pptGenerator';
import { Download, ChevronLeft, ChevronRight, Edit3, MessageSquare, MonitorPlay, ImageIcon } from 'lucide-react';
import { useProgress } from './hooks/useProgress';

type ImageModel = { id: string; name: string; description: string };

const App: React.FC = () => {
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [generatingImages, setGeneratingImages] = useState<Record<string, boolean>>({});
  const [imageModels, setImageModels] = useState<ImageModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  // Progress hooks
  const presentationProgress = useProgress({ duration: 15000 }); // 15s estimated
  const imageProgress = useProgress({ duration: 10000 }); // 10s estimated

  // Fetch available models on mount
  useEffect(() => {
    getImageModels().then(models => {
      setImageModels(models);
      if (models.length > 0) {
        setSelectedModel(models[0].id);
      }
    });
  }, []);

  const handleGenerate = async (settings: GeneratorSettings) => {
    setIsGenerating(true);
    setError(null);
    presentationProgress.start();
    try {
      const result = await generatePresentationStructure(settings);
      presentationProgress.complete();
      setPresentation(result);
      setCurrentSlideIndex(0);
    } catch (err: any) {
      presentationProgress.reset();
      setError(err.message || "Failed to generate presentation. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateImage = async (slideId: string, prompt: string) => {
    if (!presentation) return;

    setGeneratingImages(prev => ({ ...prev, [slideId]: true }));
    imageProgress.start();
    try {
      const imageUrl = await generateSlideImage(prompt, selectedModel);
      imageProgress.complete();
      setPresentation(prev => {
        if (!prev) return null;
        return {
          ...prev,
          slides: prev.slides.map(s => s.id === slideId ? { ...s, generatedImage: imageUrl } : s)
        };
      });
    } catch (e: any) {
      imageProgress.reset();
      console.error(e);
      alert(e.message || "Failed to generate image. Vui lòng thử model khác.");
    } finally {
      setGeneratingImages(prev => ({ ...prev, [slideId]: false }));
    }
  };

  const handleExport = () => {
    if (presentation) {
      exportPresentation(presentation);
    }
  };

  // Update slide handler
  const handleUpdateSlide = (updates: Partial<Slide>) => {
    if (!presentation) return;
    setPresentation(prev => {
      if (!prev) return null;
      return {
        ...prev,
        slides: prev.slides.map((s, idx) =>
          idx === currentSlideIndex ? { ...s, ...updates } : s
        )
      };
    });
  };

  // Generate image from slide content
  const handleGenerateImageFromContent = async () => {
    if (!presentation) return;
    const slide = presentation.slides[currentSlideIndex];
    const prompt = `Create a professional, visually appealing illustration for a presentation slide about: ${slide.title}. Key points: ${slide.content.slice(0, 3).join(', ')}. Style: modern, clean, corporate.`;

    setGeneratingImages(prev => ({ ...prev, [slide.id]: true }));
    try {
      const imageUrl = await generateSlideImage(prompt, selectedModel);
      handleUpdateSlide({ generatedImage: imageUrl });
    } catch (e: any) {
      console.error(e);
      alert(e.message || "Failed to generate image.");
    } finally {
      setGeneratingImages(prev => ({ ...prev, [slide.id]: false }));
    }
  };

  if (!presentation) {
    return (
      <div className="min-h-screen bg-slate-50 overflow-y-auto py-8">
        <div className="flex items-center justify-center min-h-full p-4">
          <div className="w-full max-w-3xl">
            <InputForm
              onGenerate={handleGenerate}
              isGenerating={isGenerating}
              progress={presentationProgress.progress}
            />
            {isGenerating && (
              <div className="mt-4 px-6">
                <ProgressBar
                  progress={presentationProgress.progress}
                  label="Generating presentation..."
                  elapsedTime={presentationProgress.formattedTime}
                  color="bg-blue-600"
                />
              </div>
            )}
          </div>
        </div>
        {error && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded z-50">
            {error}
          </div>
        )}
      </div>
    );
  }

  const currentSlide = presentation.slides[currentSlideIndex];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col h-screen">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 text-white p-2 rounded-lg">
            <MonitorPlay className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-800 text-lg leading-tight">{presentation.title}</h1>
            <p className="text-xs text-slate-500">{presentation.slides.length} slides • {presentation.theme.replace('_', ' ')}</p>
          </div>
        </div>
        <div className="flex gap-3 items-center">
          {/* Image Model Selector */}
          <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg">
            <ImageIcon className="w-4 h-4 text-slate-500" />
            <span className="text-xs text-slate-500">Model gen ảnh:</span>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="bg-transparent text-sm font-medium text-slate-700 outline-none cursor-pointer"
              title="Chọn model để tạo ảnh"
            >
              {imageModels.map(model => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setPresentation(null)}
            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium transition-colors"
          >
            New Deck
          </button>
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" />
            Export PPTX
          </button>
        </div>
      </header>

      {/* Main Content - Workspace */}
      <div className="flex-1 flex overflow-hidden">

        {/* Sidebar - Slide Strip */}
        <div className="w-64 bg-white border-r border-slate-200 overflow-y-auto p-4 flex flex-col gap-4 hidden md:flex">
          {presentation.slides.map((slide, idx) => (
            <button
              key={slide.id}
              onClick={() => setCurrentSlideIndex(idx)}
              className={`
                group relative aspect-video w-full rounded-lg border-2 transition-all overflow-hidden text-left
                ${currentSlideIndex === idx ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-100 hover:border-blue-300'}
              `}
            >
              <div className="absolute top-2 left-2 bg-black/50 text-white text-[10px] px-1.5 py-0.5 rounded backdrop-blur-sm">
                {idx + 1}
              </div>
              <div className="p-2 pt-6 transform scale-50 origin-top-left w-[200%] h-[200%] pointer-events-none select-none">
                <h3 className="font-bold text-slate-800 text-lg mb-1">{slide.title}</h3>
                <div className="space-y-1">
                  {slide.content.slice(0, 3).map((c, i) => (
                    <div key={i} className="h-2 w-3/4 bg-slate-200 rounded"></div>
                  ))}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Center - Stage */}
        <div className="flex-1 bg-slate-100 flex flex-col items-center justify-center p-8 overflow-hidden relative">

          <div className="w-full max-w-5xl aspect-video bg-white rounded-xl shadow-2xl overflow-hidden ring-1 ring-black/5 transform transition-all">
            <SlidePreview
              slide={currentSlide}
              theme={presentation.theme}
              customBackground={presentation.customBackground}
              textColor={presentation.textColor}
              onGenerateImage={handleGenerateImage}
              isGeneratingImage={generatingImages[currentSlide.id]}
            />
          </div>

          {/* Navigation Controls */}
          <div className="absolute bottom-8 flex gap-4 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-lg border border-slate-200">
            <button
              disabled={currentSlideIndex === 0}
              onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
              className="p-2 hover:bg-slate-100 rounded-full disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-6 h-6 text-slate-700" />
            </button>
            <span className="flex items-center text-sm font-medium text-slate-600 px-2 min-w-[3rem] justify-center">
              {currentSlideIndex + 1} / {presentation.slides.length}
            </span>
            <button
              disabled={currentSlideIndex === presentation.slides.length - 1}
              onClick={() => setCurrentSlideIndex(Math.min(presentation.slides.length - 1, currentSlideIndex + 1))}
              className="p-2 hover:bg-slate-100 rounded-full disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-6 h-6 text-slate-700" />
            </button>
            <div className="w-px h-6 bg-slate-200 mx-1"></div>
            <button
              onClick={() => setIsEditorOpen(true)}
              className="p-2 hover:bg-blue-100 rounded-full transition-colors"
              title="Edit slide"
            >
              <Edit3 className="w-5 h-5 text-blue-600" />
            </button>
          </div>
        </div>

        {/* Right Sidebar - Speaker Notes */}
        <div className="w-80 bg-white border-l border-slate-200 flex flex-col hidden lg:flex">
          <div className="p-4 border-b border-slate-100 bg-slate-50">
            <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <MessageSquare className="w-4 h-4" /> Speaker Notes
            </h3>
          </div>
          <div className="p-4 flex-1 overflow-y-auto">
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
              {currentSlide.speakerNotes}
            </p>
          </div>

          {/* Metadata / Details */}
          <div className="p-4 bg-slate-50 border-t border-slate-200">
            <div className="text-xs text-slate-500 space-y-2">
              <div className="flex justify-between">
                <span>Layout</span>
                <span className="font-medium capitalize">{currentSlide.layout.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between">
                <span>Has Image</span>
                <span className="font-medium">{currentSlide.generatedImage ? 'Yes' : (currentSlide.imagePrompt ? 'Pending' : 'No')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Slide Editor Modal */}
      <SlideEditor
        slide={currentSlide}
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        onSave={handleUpdateSlide}
        onGenerateImageFromContent={handleGenerateImageFromContent}
        isGeneratingImage={generatingImages[currentSlide.id]}
      />
    </div>
  );
};

export default App;
