
import { Presentation, Slide, SlideLayout, Theme } from "../types";

// Define theme color maps
const themeColors: Record<Theme, { bg: string, text: string, accent: string, secondary: string, isDark?: boolean }> = {
  [Theme.CorporateBlue]: { bg: 'FFFFFF', text: '1e293b', accent: '2563eb', secondary: 'f1f5f9' },
  [Theme.MinimalClean]: { bg: 'FFFFFF', text: '000000', accent: '000000', secondary: 'f3f4f6' },
  [Theme.DarkModern]: { bg: '0f172a', text: 'f8fafc', accent: '38bdf8', secondary: '1e293b', isDark: true },
  [Theme.GradientPurple]: { bg: 'faf5ff', text: '2e1065', accent: '9333ea', secondary: 'f3e8ff' },
  // New Themes
  [Theme.NatureFresh]: { bg: 'F0Fdf4', text: '14532d', accent: '15803d', secondary: 'dcfce7' },
  [Theme.GeometricDark]: { bg: '111827', text: 'f3f4f6', accent: '6366f1', secondary: '1f2937', isDark: true },
  [Theme.CityLights]: { bg: '000000', text: 'ffffff', accent: 'f59e0b', secondary: '171717', isDark: true },
  [Theme.AbstractWaves]: { bg: '2e1065', text: 'faf5ff', accent: 'f472b6', secondary: '4c1d95', isDark: true },
};

// Background Image URLs for Themes (High quality Unsplash images)
const themeBackgrounds: Partial<Record<Theme, string>> = {
  [Theme.NatureFresh]: "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?q=80&w=1920&auto=format&fit=crop",
  [Theme.GeometricDark]: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=1920&auto=format&fit=crop",
  [Theme.CityLights]: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?q=80&w=1920&auto=format&fit=crop",
  [Theme.AbstractWaves]: "https://images.unsplash.com/photo-1557683316-973673baf926?q=80&w=1920&auto=format&fit=crop",
};

export const exportPresentation = (presentation: Presentation) => {
  // @ts-ignore - PptxGenJS is loaded via CDN in index.html
  const pptx = new PptxGenJS();

  // Set layout to 16x9 (Standard 10 x 5.625 inches)
  pptx.layout = 'LAYOUT_16x9';

  const colors = themeColors[presentation.theme];

  // Priority: customBackground > themeBackground > solid color
  const customBg = presentation.customBackground;
  const themeBg = themeBackgrounds[presentation.theme];
  const bgImage = customBg || themeBg;

  pptx.author = '';
  pptx.company = '';
  pptx.title = presentation.title;

  // Master Slide Definition - handle base64 vs URL
  const getMasterBackground = () => {
    if (bgImage) {
      if (bgImage.startsWith('data:')) {
        return { data: bgImage };
      }
      return { path: bgImage };
    }
    return { color: colors.bg };
  };
  const masterBackground = getMasterBackground();
  const footerColor = bgImage ? 'FFFFFF' : colors.text;

  pptx.defineSlideMaster({
    title: 'MASTER_SLIDE',
    background: masterBackground,
    objects: [
      // Footer bar (bottom strip) - only for solid backgrounds to avoid clashing with images
      ...(bgImage ? [] : [{ rect: { x: 0, y: 5.25, w: '100%', h: 0.375, fill: { color: colors.secondary } } }]),

      // Footer Title
      {
        text: {
          text: presentation.title,
          options: { x: 0.5, y: 5.30, w: 5, h: 0.3, color: footerColor, fontSize: 10, transparency: bgImage ? 20 : 0 }
        }
      },
      // Slide Number
      { slideNumber: { x: 9.0, y: 5.30, color: footerColor, fontSize: 10 } }
    ]
  });

  // Available transitions for variety
  const transitions = ['fade', 'push', 'wipe', 'zoom', 'cover'] as const;

  // 1. Title Slide
  const slide1 = pptx.addSlide();
  slide1.transition = { type: 'fade', speed: 'medium' };
  // Override background if image exists, otherwise inherit master? 
  // Actually addSlide({ masterName: 'MASTER_SLIDE' }) inherits.
  // But for title slide we might want a clean one. Let's use master for consistency.
  if (bgImage) {
    if (bgImage.startsWith('data:')) {
      slide1.background = { data: bgImage };
    } else {
      slide1.background = { path: bgImage };
    }
  } else {
    slide1.background = { color: colors.bg };
  }

  // Title with shadow if background image is present for better readability
  slide1.addText(presentation.title, {
    x: 0.5, y: 1.5, w: 9, h: 1.5,
    fontSize: 36, color: colors.accent, bold: true, align: 'center',
    shadow: bgImage ? { type: 'outer', color: '000000', blur: 3, offset: 2, opacity: 0.5 } : undefined
  });
  // Subtitle
  slide1.addText(presentation.subtitle, {
    x: 1, y: 3.2, w: 8, h: 1,
    fontSize: 18, color: colors.text, align: 'center',
    shadow: bgImage && colors.isDark ? { type: 'outer', color: '000000', blur: 2, offset: 1, opacity: 0.5 } : undefined
  });

  // 2. Content Slides
  presentation.slides.forEach((slide: Slide, index: number) => {
    const s = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

    // Apply varied transitions - cycle through available transitions
    const transitionType = transitions[index % transitions.length];
    s.transition = { type: transitionType, speed: 'medium' };

    s.addNotes(slide.speakerNotes);

    // Slide Title
    s.addText(slide.title, {
      x: 0.5, y: 0.3, w: 9, h: 0.6,
      fontSize: 24, color: colors.accent, bold: true,
      shadow: bgImage ? { type: 'outer', color: '000000', blur: 3, offset: 2, opacity: 0.3 } : undefined
    });

    // Content dimensions
    const contentY = 1.1;
    const contentH = 4.0;
    const contentW = 9.0;

    // Add a semi-transparent backing box for text readability on image themes
    if (bgImage) {
      // s.addShape(pptx.ShapeType.rect, { x: 0.4, y: 1.0, w: 9.2, h: 4.2, fill: { color: colors.bg, transparency: 85 } });
    }

    // Content based on layout
    switch (slide.layout) {
      case SlideLayout.Chart:
        if (slide.chartData) {
          const chartData = [
            {
              name: slide.chartData.title,
              labels: slide.chartData.labels,
              values: slide.chartData.values
            }
          ];
          let type = pptx.ChartType.bar;
          if (slide.chartData.type === 'pie') type = pptx.ChartType.pie;
          if (slide.chartData.type === 'line') type = pptx.ChartType.line;

          s.addChart(type, chartData, {
            x: 0.5, y: contentY, w: contentW, h: contentH,
            chartColors: [colors.accent, colors.text, '8884d8', '82ca9d', 'ffc658'],
            chartColorsOpacity: 90
          });
        }
        break;

      case SlideLayout.SplitRight:
      case SlideLayout.SplitLeft:
        const isRight = slide.layout === SlideLayout.SplitRight;
        const textW = 4.25;
        const textX = isRight ? 0.5 : 5.25;

        // Text Area
        s.addText(slide.content.map(c => ({ text: c, options: { breakLine: true } })), {
          x: textX,
          y: contentY, w: textW, h: contentH,
          fontSize: 14, color: colors.text, bullet: true,
          valign: 'top',
          shadow: bgImage && colors.isDark ? { type: 'outer', color: '000000', blur: 2, offset: 1, opacity: 0.5 } : undefined
        });

        // Image Area
        const imgX = isRight ? 5.25 : 0.5;
        const imgW = 4.25;
        const imgH = contentH;

        if (slide.generatedImage) {
          const imgOpts: any = {
            x: imgX,
            y: contentY,
            w: imgW,
            h: imgH,
            sizing: { type: 'contain', w: imgW, h: imgH }
          };

          if (slide.generatedImage.startsWith('data:')) {
            // PptxGenJS expects full data URL for base64 images
            imgOpts.data = slide.generatedImage;
          } else {
            imgOpts.path = slide.generatedImage;
          }

          try {
            s.addImage(imgOpts);
          } catch (e) {
            console.error('Failed to add image:', e);
          }
        } else {
          // Placeholder box
          s.addText("Image Placeholder", {
            x: imgX, y: contentY, w: imgW, h: imgH,
            fill: { color: 'F1F5F9', transparency: 50 }, align: 'center', color: '94A3B8', fontSize: 12
          });
        }
        break;

      case SlideLayout.Statement:
        s.addText(slide.content[0] || "", {
          x: 1, y: 1.8, w: 8, h: 2.5,
          fontSize: 28, color: colors.text, align: 'center', italic: true,
          shadow: bgImage && colors.isDark ? { type: 'outer', color: '000000', blur: 3, offset: 2, opacity: 0.7 } : undefined
        });
        break;

      case SlideLayout.Bullets:
      default:
        if (slide.generatedImage) {
          // If image exists: text on left (2/3), image on right (1/3)
          const textW = 5.5;
          const imgX = 6.3;
          const imgW = 3.5;

          s.addText(slide.content.map(c => ({ text: c, options: { breakLine: true } })), {
            x: 0.5, y: contentY, w: textW, h: contentH,
            fontSize: 14, color: colors.text, bullet: true,
            valign: 'top',
            shadow: bgImage && colors.isDark ? { type: 'outer', color: '000000', blur: 2, offset: 1, opacity: 0.5 } : undefined
          });

          const imgOpts: any = {
            x: imgX,
            y: contentY,
            w: imgW,
            h: contentH,
            sizing: { type: 'contain', w: imgW, h: contentH }
          };

          if (slide.generatedImage.startsWith('data:')) {
            // PptxGenJS expects full data URL for base64 images
            imgOpts.data = slide.generatedImage;
          } else {
            imgOpts.path = slide.generatedImage;
          }

          try {
            s.addImage(imgOpts);
          } catch (e) {
            console.error('Failed to add image:', e);
          }
        } else {
          // No image: full width text
          s.addText(slide.content.map(c => ({ text: c, options: { breakLine: true } })), {
            x: 0.5, y: contentY, w: contentW, h: contentH,
            fontSize: 14, color: colors.text, bullet: true,
            valign: 'top',
            shadow: bgImage && colors.isDark ? { type: 'outer', color: '000000', blur: 2, offset: 1, opacity: 0.5 } : undefined
          });
        }
        break;
    }
  });

  pptx.writeFile({ fileName: `${presentation.title.replace(/[^a-zA-Z0-9]/g, '_')}.pptx` });
};
