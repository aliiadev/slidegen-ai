
export enum SlideLayout {
  Title = 'title',
  Bullets = 'bullets',
  SplitRight = 'split_image_right',
  SplitLeft = 'split_image_left',
  Chart = 'chart',
  Statement = 'statement'
}

export enum Theme {
  CorporateBlue = 'corporate_blue',
  MinimalClean = 'minimal_clean',
  DarkModern = 'dark_modern',
  GradientPurple = 'gradient_purple',
  NatureFresh = 'nature_fresh',
  GeometricDark = 'geometric_dark',
  CityLights = 'city_lights',
  AbstractWaves = 'abstract_waves'
}

export interface ChartData {
  type: 'bar' | 'pie' | 'line';
  title: string;
  labels: string[];
  values: number[];
}

export interface Slide {
  id: string;
  title: string;
  content: string[]; // Bullet points
  layout: SlideLayout;
  speakerNotes: string;
  imagePrompt?: string;
  generatedImage?: string; // base64 or url
  chartData?: ChartData;
  textColor?: string; // Custom text color for this slide (hex)
}

export interface Presentation {
  title: string;
  subtitle: string;
  slides: Slide[];
  theme: Theme;
  customBackground?: string; // Custom background URL or base64
  textColor?: string; // Default text color for all slides (hex)
}

export interface GeneratorSettings {
  topic: string;
  sourceText: string;
  tone: 'business' | 'friendly' | 'academic' | 'persuasive';
  slideCount: number;
  theme: Theme;
  contentModel?: string; // OpenRouter model ID for content generation
  customBackground?: string; // Custom background URL or base64
  textColor?: string; // Default text color (hex)
}
