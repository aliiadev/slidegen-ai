import React, { useState, useEffect } from 'react';
import { GeneratorSettings, Theme } from '../types';
import { Layers, FileText, Type, Palette, Wand2, Cpu, ImageIcon, Loader2, Sparkles } from 'lucide-react';
import { getOpenRouterModels, OpenRouterModel, generateSlideImage, getImageModels, optimizePrompt } from '../services/geminiService';
import ProgressBar from './ProgressBar';
import { useProgress } from '../hooks/useProgress';

interface Props {
  onGenerate: (settings: GeneratorSettings) => void;
  isGenerating: boolean;
  progress?: number;
}

const InputForm: React.FC<Props> = ({ onGenerate, isGenerating, progress = 0 }) => {
  const [settings, setSettings] = useState<GeneratorSettings>({
    topic: '',
    sourceText: '',
    tone: 'business',
    slideCount: 8,
    theme: Theme.CorporateBlue,
    contentModel: '',
    customBackground: '',
    textColor: ''
  });
  const [contentModels, setContentModels] = useState<OpenRouterModel[]>([]);
  const [loadingModels, setLoadingModels] = useState(true);
  const [isGeneratingBg, setIsGeneratingBg] = useState(false);
  const [imageModels, setImageModels] = useState<{ id: string; name: string }[]>([]);
  const [selectedImageModel, setSelectedImageModel] = useState('');
  const [bgPrompt, setBgPrompt] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Progress for background generation
  const bgProgress = useProgress({ duration: 10000 });

  // Fetch OpenRouter models on mount
  useEffect(() => {
    getOpenRouterModels().then(models => {
      setContentModels(models);
      if (models.length > 0) {
        setSettings(prev => ({ ...prev, contentModel: models[0].id }));
      }
      setLoadingModels(false);
    });

    // Fetch image models for background generation
    getImageModels().then(models => {
      setImageModels(models);
      if (models.length > 0) {
        setSelectedImageModel(models[0].id);
      }
    });
  }, []);

  // Optimize background prompt
  const handleOptimizeBgPrompt = async () => {
    if (!bgPrompt) {
      alert('Please enter a prompt to optimize');
      return;
    }
    setIsOptimizing(true);
    try {
      const optimized = await optimizePrompt(bgPrompt, 'background', settings.contentModel);
      setBgPrompt(optimized);
    } catch (e: any) {
      alert(e.message || 'Failed to optimize prompt');
    } finally {
      setIsOptimizing(false);
    }
  };

  // Generate AI background
  const handleGenerateBg = async () => {
    if (!bgPrompt && !settings.topic) {
      alert('Please enter a background prompt or topic first');
      return;
    }
    setIsGeneratingBg(true);
    bgProgress.start();
    try {
      // Use custom prompt if provided, otherwise generate from topic
      const prompt = bgPrompt || `Abstract professional presentation background for topic: ${settings.topic}. Style: modern, elegant, subtle gradient, minimal, corporate. No text, no objects, just atmospheric background.`;
      const imageUrl = await generateSlideImage(prompt, selectedImageModel);
      bgProgress.complete();
      setSettings(prev => ({ ...prev, customBackground: imageUrl }));
    } catch (e: any) {
      bgProgress.reset();
      alert(e.message || 'Failed to generate background');
    } finally {
      setIsGeneratingBg(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(settings);
  };

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white rounded-xl shadow-sm border border-slate-100">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-2 flex items-center justify-center gap-2">
          <Layers className="w-8 h-8 text-blue-600" />
          SlideGen AI
        </h1>
        <p className="text-slate-500">Transform your ideas into professional presentations in seconds.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Topic Input */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Topic or Title</label>
          <div className="relative">
            <Type className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input
              type="text"
              required
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              placeholder="e.g., The Future of Renewable Energy"
              value={settings.topic}
              onChange={e => setSettings({ ...settings, topic: e.target.value })}
            />
          </div>
        </div>

        {/* Source Material */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Source Material <span className="text-slate-400 font-normal">(Optional context, outline, or raw text)</span>
          </label>
          <div className="relative">
            <FileText className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <textarea
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg h-32 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
              placeholder="Paste your notes, outline, or document content here..."
              value={settings.sourceText}
              onChange={e => setSettings({ ...settings, sourceText: e.target.value })}
            />
          </div>
        </div>

        {/* AI Model Selector */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
            <Cpu className="w-4 h-4" /> AI Model cho Content
          </label>
          <select
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            value={settings.contentModel}
            onChange={e => setSettings({ ...settings, contentModel: e.target.value })}
            disabled={loadingModels}
          >
            {loadingModels ? (
              <option>Đang tải models...</option>
            ) : contentModels.length === 0 ? (
              <option>Không có model miễn phí</option>
            ) : (
              contentModels.map(model => (
                <option key={model.id} value={model.id}>
                  {model.name} ({Math.round(model.contextLength / 1000)}K context)
                </option>
              ))
            )}
          </select>
          <p className="text-xs text-slate-400 mt-1">
            Chọn model AI miễn phí từ OpenRouter để tạo nội dung
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Tone Selector */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tone</label>
            <select
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              value={settings.tone}
              onChange={e => setSettings({ ...settings, tone: e.target.value as any })}
            >
              <option value="business">Business Professional</option>
              <option value="friendly">Friendly & Casual</option>
              <option value="academic">Academic & Formal</option>
              <option value="persuasive">Persuasive Pitch</option>
            </select>
          </div>

          {/* Slide Count */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Slide Count: <span className="font-bold text-blue-600">{settings.slideCount}</span>
            </label>
            <input
              type="range"
              min="4"
              max="20"
              step="1"
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              value={settings.slideCount}
              onChange={e => setSettings({ ...settings, slideCount: parseInt(e.target.value) })}
            />
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>4</span>
              <span>20</span>
            </div>
          </div>
        </div>

        {/* Theme Selector */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
            <Palette className="w-4 h-4" /> Visual Theme
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.values(Theme).map((theme) => (
              <button
                key={theme}
                type="button"
                onClick={() => setSettings({ ...settings, theme })}
                className={`
                  p-2 rounded-lg border-2 text-left transition-all relative overflow-hidden group
                  ${settings.theme === theme ? 'border-blue-500 ring-1 ring-blue-500' : 'border-slate-200 hover:border-blue-300'}
                `}
              >
                <div className={`w-full h-16 rounded mb-2 shadow-sm ${getThemePreviewClass(theme)}`}></div>
                <span className="text-xs font-semibold text-slate-600 capitalize block truncate px-1">
                  {theme.replace(/_/g, ' ')}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Text Color Picker */}
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
            <Type className="w-4 h-4" /> Text Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              className="w-10 h-10 rounded border border-slate-300 cursor-pointer"
              value={settings.textColor || '#000000'}
              onChange={e => setSettings({ ...settings, textColor: e.target.value })}
            />
            <input
              type="text"
              className="w-24 px-2 py-1 border border-slate-300 rounded text-sm"
              placeholder="#000000"
              value={settings.textColor || ''}
              onChange={e => setSettings({ ...settings, textColor: e.target.value })}
            />
            {settings.textColor && (
              <button
                type="button"
                onClick={() => setSettings({ ...settings, textColor: '' })}
                className="text-xs text-slate-500 hover:text-red-500"
              >
                Reset
              </button>
            )}
          </div>
          <span className="text-xs text-slate-400">Leave empty for theme default</span>
        </div>

        {/* Custom Background */}
        <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
          <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
            <ImageIcon className="w-4 h-4" /> Custom Background (Optional)
          </label>

          <div className="space-y-3">
            {/* URL Input */}
            <input
              type="url"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="Paste image URL (e.g., https://images.unsplash.com/...)"
              value={settings.customBackground?.startsWith('data:') ? '' : settings.customBackground}
              onChange={e => setSettings({ ...settings, customBackground: e.target.value })}
            />

            {/* AI Generate Section */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <textarea
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 outline-none resize-none"
                  placeholder="Describe your background (e.g., 'Blue gradient', 'Dark purple waves')"
                  rows={2}
                  value={bgPrompt}
                  onChange={e => setBgPrompt(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleOptimizeBgPrompt}
                  disabled={isOptimizing || !bgPrompt}
                  className="px-3 py-2 bg-amber-500 text-white rounded-lg text-sm font-medium hover:bg-amber-600 disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center gap-1 self-start"
                  title="Optimize prompt with AI"
                >
                  {isOptimizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex gap-2 items-center">
                <select
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  value={selectedImageModel}
                  onChange={e => setSelectedImageModel(e.target.value)}
                >
                  {imageModels.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleGenerateBg}
                  disabled={isGeneratingBg || (!bgPrompt && !settings.topic)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:bg-slate-400 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isGeneratingBg ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {bgProgress.progress}%
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      AI Generate
                    </>
                  )}
                </button>
              </div>

              {/* Background generation progress */}
              {isGeneratingBg && (
                <ProgressBar
                  progress={bgProgress.progress}
                  size="sm"
                  color="bg-purple-600"
                  showPercentage={false}
                />
              )}

              {/* Preview */}
              {settings.customBackground && (
                <div className="relative">
                  <img
                    src={settings.customBackground}
                    alt="Background preview"
                    className="w-full h-24 object-cover rounded-lg border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, customBackground: '' })}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    ✕
                  </button>
                </div>
              )}

              <p className="text-xs text-slate-400">
                Enter a custom prompt above or leave empty to auto-generate from topic.
              </p>
            </div>
          </div>
        </div>
        {/* Action Button */}
        <button
          type="submit"
          disabled={isGenerating || !settings.topic}
          className={`
            w-full py-4 rounded-lg font-bold text-white shadow-md flex items-center justify-center gap-2 transition-all
            ${isGenerating || !settings.topic
              ? 'bg-slate-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg transform hover:-translate-y-0.5'}
          `}
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              Generating Blueprint...
            </>
          ) : (
            <>
              <Wand2 className="w-5 h-5" />
              Generate Presentation
            </>
          )}
        </button>
      </form>
    </div>
  );
};

// Helper for theme visualization in selector
function getThemePreviewClass(theme: Theme): string {
  switch (theme) {
    case Theme.CorporateBlue: return 'bg-white border-b-4 border-blue-600';
    case Theme.MinimalClean: return 'bg-white border border-slate-200';
    case Theme.DarkModern: return 'bg-slate-900 border-b-4 border-cyan-400';
    case Theme.GradientPurple: return 'bg-gradient-to-br from-purple-50 to-white border-b-4 border-purple-500';
    case Theme.NatureFresh: return 'bg-stone-100 border-b-4 border-emerald-600';
    case Theme.GeometricDark: return 'bg-gray-800 border-b-4 border-indigo-500';
    case Theme.CityLights: return 'bg-black border-b-4 border-amber-500';
    case Theme.AbstractWaves: return 'bg-purple-900 border-b-4 border-pink-400';
    default: return 'bg-gray-100';
  }
}

export default InputForm;
