
import React from 'react';
import { Slide, SlideLayout, Theme } from '../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Image as ImageIcon, Loader2, Wand2 } from 'lucide-react';

interface Props {
  slide: Slide;
  theme: Theme;
  customBackground?: string;
  textColor?: string; // Presentation-level text color
  onGenerateImage?: (slideId: string, prompt: string) => void;
  isGeneratingImage?: boolean;
}

// Background Image URLs (Matched with pptGenerator.ts)
const themeBackgrounds: Partial<Record<Theme, string>> = {
  [Theme.NatureFresh]: "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?q=80&w=1920&auto=format&fit=crop",
  [Theme.GeometricDark]: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=1920&auto=format&fit=crop",
  [Theme.CityLights]: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?q=80&w=1920&auto=format&fit=crop",
  [Theme.AbstractWaves]: "https://images.unsplash.com/photo-1557683316-973673baf926?q=80&w=1920&auto=format&fit=crop",
};

const SlidePreview: React.FC<Props> = ({ slide, theme, customBackground, textColor, onGenerateImage, isGeneratingImage }) => {
  const themeClasses = getThemeClasses(theme);
  // Priority: customBackground > themeBackground
  const bgImage = customBackground || themeBackgrounds[theme];

  // Priority: slide.textColor > presentation textColor > theme default
  const effectiveTextColor = slide.textColor || textColor;

  // Inline style for background image if present
  const slideStyle: React.CSSProperties = {
    ...(bgImage ? {
      backgroundImage: `linear-gradient(rgba(0,0,0,${themeClasses.overlayOpacity || 0.1}), rgba(0,0,0,${themeClasses.overlayOpacity || 0.1})), url(${bgImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center'
    } : {}),
    ...(effectiveTextColor ? { color: effectiveTextColor } : {})
  };

  const renderContent = () => {
    switch (slide.layout) {
      case SlideLayout.Title:
        return (
          <div className="flex flex-col items-center justify-center h-full text-center px-12 z-10 relative">
            <h1 className={`text-5xl font-bold mb-6 ${themeClasses.accent} drop-shadow-sm`}>{slide.title}</h1>
            <div className={`h-1 w-24 mb-8 ${themeClasses.divider} opacity-80`}></div>
            <ul className="space-y-4">
              {slide.content.map((point, idx) => (
                <li key={idx} className={`text-xl ${themeClasses.text} opacity-90 drop-shadow-sm`}>{point}</li>
              ))}
            </ul>
          </div>
        );

      case SlideLayout.Chart:
        return (
          <div className="flex flex-col h-full px-8 py-6 z-10 relative">
            <h2 className={`text-3xl font-bold mb-6 ${themeClasses.accent} drop-shadow-sm`}>{slide.title}</h2>
            <div className="flex-grow flex items-center justify-center bg-white/10 rounded-lg p-4 border border-dashed border-slate-300/30 backdrop-blur-sm">
              {slide.chartData ? (
                <ResponsiveContainer width="100%" height="100%">
                  {renderChart(slide.chartData, themeClasses.text.includes('slate-100') || themeClasses.text.includes('white'))}
                </ResponsiveContainer>
              ) : (
                <p className={`${themeClasses.text} opacity-50`}>No chart data available</p>
              )}
            </div>
            <div className="mt-4">
              {slide.content.map((point, idx) => (
                <p key={idx} className={`text-sm ${themeClasses.text} opacity-80 drop-shadow-sm`}>• {point}</p>
              ))}
            </div>
          </div>
        );

      case SlideLayout.SplitLeft:
      case SlideLayout.SplitRight:
        const isRight = slide.layout === SlideLayout.SplitRight;
        return (
          <div className={`flex h-full ${isRight ? 'flex-row' : 'flex-row-reverse'} z-10 relative`}>
            <div className="w-1/2 p-8 flex flex-col justify-center">
              <h2 className={`text-3xl font-bold mb-6 ${themeClasses.accent} drop-shadow-sm`}>{slide.title}</h2>
              <ul className="space-y-3">
                {slide.content.map((point, idx) => (
                  <li key={idx} className={`text-lg flex items-start gap-2 ${themeClasses.text} drop-shadow-sm`}>
                    <span className={`mt-1.5 h-1.5 w-1.5 rounded-full flex-shrink-0 ${themeClasses.bullet}`}></span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="w-1/2 p-4 flex items-center justify-center">
              {slide.generatedImage ? (
                <img src={slide.generatedImage} alt="Slide Visual" className="w-full h-full object-cover rounded-lg shadow-md ring-1 ring-black/10" />
              ) : (
                <div className="w-full h-full bg-white/20 backdrop-blur-sm rounded-lg border-2 border-dashed border-white/40 flex flex-col items-center justify-center text-slate-400 p-6 text-center group transition-colors hover:border-blue-300/50 hover:bg-white/30">
                  <ImageIcon className={`w-10 h-10 mb-2 opacity-50 group-hover:opacity-80 transition-opacity ${themeClasses.text}`} />
                  <p className={`text-xs mb-3 line-clamp-2 px-4 ${themeClasses.text} opacity-70`}>{slide.imagePrompt || "No image prompt available"}</p>
                  {onGenerateImage && (
                    <button
                      onClick={() => onGenerateImage(slide.id, slide.imagePrompt || slide.title)}
                      disabled={isGeneratingImage}
                      className="px-4 py-2 bg-blue-600/90 text-white rounded-full text-xs font-bold hover:bg-blue-600 transition-colors flex items-center gap-2 shadow-sm z-10 cursor-pointer"
                    >
                      {isGeneratingImage ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-3 h-3" />
                          Generate Image
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );

      case SlideLayout.Statement:
        return (
          <div className="flex flex-col items-center justify-center h-full px-12 text-center z-10 relative">
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
            <h2 className={`text-4xl font-bold italic leading-relaxed ${themeClasses.text} drop-shadow-md`}>
              "{slide.content[0] || slide.title}"
            </h2>
          </div>
        );

      case SlideLayout.Bullets:
      default:
        return (
          <div className="flex h-full z-10 relative">
            <div className={`${slide.generatedImage ? 'w-2/3' : 'w-full'} flex flex-col px-10 py-8`}>
              <h2 className={`text-3xl font-bold mb-8 pb-4 border-b ${themeClasses.accent} ${themeClasses.border} drop-shadow-sm`}>
                {slide.title}
              </h2>
              <ul className="space-y-4">
                {slide.content.map((point, idx) => (
                  <li key={idx} className={`text-xl flex items-start gap-3 ${themeClasses.text} drop-shadow-sm`}>
                    <span className={`mt-2 h-2 w-2 rounded-full flex-shrink-0 ${themeClasses.bullet}`}></span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            {slide.generatedImage && (
              <div className="w-1/3 p-4 flex items-center justify-center">
                <img
                  src={slide.generatedImage}
                  alt="Slide Visual"
                  className="w-full h-full object-cover rounded-lg shadow-md ring-1 ring-black/10"
                />
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div
      className={`w-full h-full overflow-hidden relative shadow-lg ${themeClasses.bg} transition-all duration-300`}
      style={slideStyle}
    >
      {renderContent()}

      {/* Footer / Slide Number */}
      <div className={`absolute bottom-4 right-6 text-xs opacity-60 z-10 ${themeClasses.text}`}>
        SlideGen AI
      </div>
    </div>
  );
};

// Helper for charts
const renderChart = (data: any, isDark: boolean) => {
  const chartData = data.labels.map((label: string, i: number) => ({ name: label, value: data.values[i] }));
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];
  const textColor = isDark ? "#ffffff" : "#000000";

  if (data.type === 'pie') {
    return (
      <PieChart>
        <Pie data={chartData} cx="50%" cy="50%" outerRadius={80} fill="#8884d8" dataKey="value" label>
          {chartData.map((_: any, index: number) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', color: isDark ? '#fff' : '#000' }} />
      </PieChart>
    );
  } else if (data.type === 'line') {
    return (
      <LineChart data={chartData}>
        <XAxis dataKey="name" stroke={textColor} />
        <YAxis stroke={textColor} />
        <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', color: isDark ? '#fff' : '#000' }} />
        <Line type="monotone" dataKey="value" stroke="#8884d8" strokeWidth={3} />
      </LineChart>
    );
  }

  return (
    <BarChart data={chartData}>
      <XAxis dataKey="name" stroke={textColor} />
      <YAxis stroke={textColor} />
      <Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#fff', color: isDark ? '#fff' : '#000' }} />
      <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
    </BarChart>
  );
};

// Theme Styles Mapping
const getThemeClasses = (theme: Theme) => {
  switch (theme) {
    case Theme.MinimalClean:
      return {
        bg: 'bg-white',
        text: 'text-slate-900',
        accent: 'text-black',
        bullet: 'bg-black',
        divider: 'bg-black',
        border: 'border-slate-200',
        overlayOpacity: 0
      };
    case Theme.DarkModern:
      return {
        bg: 'bg-slate-900',
        text: 'text-slate-100',
        accent: 'text-sky-400',
        bullet: 'bg-sky-500',
        divider: 'bg-sky-500',
        border: 'border-slate-700',
        overlayOpacity: 0
      };
    case Theme.GradientPurple:
      return {
        bg: 'bg-gradient-to-br from-purple-50 to-white',
        text: 'text-slate-900',
        accent: 'text-purple-700',
        bullet: 'bg-purple-600',
        divider: 'bg-purple-600',
        border: 'border-purple-200',
        overlayOpacity: 0
      };
    // New Themes
    case Theme.NatureFresh:
      return {
        bg: 'bg-stone-50', // Fallback
        text: 'text-emerald-900',
        accent: 'text-emerald-700',
        bullet: 'bg-emerald-600',
        divider: 'bg-emerald-600',
        border: 'border-emerald-200/50',
        overlayOpacity: 0.1
      };
    case Theme.GeometricDark:
      return {
        bg: 'bg-gray-900', // Fallback
        text: 'text-white',
        accent: 'text-indigo-400',
        bullet: 'bg-indigo-500',
        divider: 'bg-indigo-500',
        border: 'border-indigo-500/30',
        overlayOpacity: 0.7
      };
    case Theme.CityLights:
      return {
        bg: 'bg-black', // Fallback
        text: 'text-white',
        accent: 'text-amber-400',
        bullet: 'bg-amber-500',
        divider: 'bg-amber-500',
        border: 'border-amber-500/30',
        overlayOpacity: 0.6
      };
    case Theme.AbstractWaves:
      return {
        bg: 'bg-purple-900', // Fallback
        text: 'text-white',
        accent: 'text-pink-300',
        bullet: 'bg-pink-400',
        divider: 'bg-pink-400',
        border: 'border-pink-500/30',
        overlayOpacity: 0.4
      };
    case Theme.CorporateBlue:
    default:
      return {
        bg: 'bg-white',
        text: 'text-slate-700',
        accent: 'text-blue-700',
        bullet: 'bg-blue-600',
        divider: 'bg-blue-600',
        border: 'border-slate-200',
        overlayOpacity: 0
      };
  }
};

export default SlidePreview;
