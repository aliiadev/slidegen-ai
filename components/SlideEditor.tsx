import React, { useState, useEffect } from 'react';
import { Slide, SlideLayout } from '../types';
import { X, Save, ImageIcon, Wand2, Plus, Trash2, Type } from 'lucide-react';

interface Props {
    slide: Slide;
    isOpen: boolean;
    onClose: () => void;
    onSave: (updates: Partial<Slide>) => void;
    onGenerateImageFromContent: () => void;
    isGeneratingImage?: boolean;
}

const SlideEditor: React.FC<Props> = ({
    slide,
    isOpen,
    onClose,
    onSave,
    onGenerateImageFromContent,
    isGeneratingImage
}) => {
    const [title, setTitle] = useState(slide.title);
    const [content, setContent] = useState<string[]>(slide.content);
    const [speakerNotes, setSpeakerNotes] = useState(slide.speakerNotes);
    const [layout, setLayout] = useState<SlideLayout>(slide.layout);
    const [textColor, setTextColor] = useState(slide.textColor || '');

    // Reset form when slide changes
    useEffect(() => {
        setTitle(slide.title);
        setContent(slide.content);
        setSpeakerNotes(slide.speakerNotes);
        setLayout(slide.layout);
        setTextColor(slide.textColor || '');
    }, [slide]);

    const handleSave = () => {
        onSave({
            title,
            content,
            speakerNotes,
            layout,
            textColor: textColor || undefined,
            // Keep the generated image
            generatedImage: slide.generatedImage,
            // Auto-generate imagePrompt from content
            imagePrompt: `${title}. ${content.join('. ')}`
        });
        onClose();
    };

    const handleContentChange = (index: number, value: string) => {
        const newContent = [...content];
        newContent[index] = value;
        setContent(newContent);
    };

    const addContentItem = () => {
        setContent([...content, '']);
    };

    const removeContentItem = (index: number) => {
        setContent(content.filter((_, i) => i !== index));
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
                    <h2 className="text-lg font-bold text-slate-800">Edit Slide</h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5 text-slate-600" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Title */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Tiêu đề
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                            placeholder="Slide title..."
                        />
                    </div>

                    {/* Layout */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Layout
                        </label>
                        <select
                            value={layout}
                            onChange={(e) => setLayout(e.target.value as SlideLayout)}
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                        >
                            <option value={SlideLayout.Title}>Title</option>
                            <option value={SlideLayout.Bullets}>Bullets</option>
                            <option value={SlideLayout.SplitRight}>Split (Image Right)</option>
                            <option value={SlideLayout.SplitLeft}>Split (Image Left)</option>
                            <option value={SlideLayout.Chart}>Chart</option>
                            <option value={SlideLayout.Statement}>Statement</option>
                        </select>
                    </div>

                    {/* Text Color */}
                    <div className="flex items-center gap-4">
                        <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                            <Type className="w-4 h-4" /> Text Color
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="color"
                                className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
                                value={textColor || '#000000'}
                                onChange={(e) => setTextColor(e.target.value)}
                            />
                            <input
                                type="text"
                                className="w-24 px-2 py-1 border border-slate-300 rounded text-sm"
                                placeholder="#000000"
                                value={textColor}
                                onChange={(e) => setTextColor(e.target.value)}
                            />
                            {textColor && (
                                <button
                                    onClick={() => setTextColor('')}
                                    className="text-xs text-slate-500 hover:text-red-500"
                                >
                                    Reset
                                </button>
                            )}
                        </div>
                        <span className="text-xs text-slate-400">Override presentation default</span>
                    </div>

                    {/* Content / Bullet Points */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="block text-sm font-medium text-slate-700">
                                Nội dung
                            </label>
                            <button
                                onClick={addContentItem}
                                className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
                            >
                                <Plus className="w-4 h-4" /> Thêm
                            </button>
                        </div>
                        <div className="space-y-2">
                            {content.map((item, index) => (
                                <div key={index} className="flex gap-2">
                                    <input
                                        type="text"
                                        value={item}
                                        onChange={(e) => handleContentChange(index, e.target.value)}
                                        className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                        placeholder={`Bullet point ${index + 1}...`}
                                    />
                                    {content.length > 1 && (
                                        <button
                                            onClick={() => removeContentItem(index)}
                                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Speaker Notes */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Speaker Notes
                        </label>
                        <textarea
                            value={speakerNotes}
                            onChange={(e) => setSpeakerNotes(e.target.value)}
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg h-24 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                            placeholder="Notes for the presenter..."
                        />
                    </div>

                    {/* Image Section */}
                    <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                        <div className="flex items-center gap-3 mb-3">
                            <ImageIcon className="w-5 h-5 text-slate-600" />
                            <span className="text-sm font-medium text-slate-700">Ảnh minh họa</span>
                        </div>

                        {/* Current Image Preview */}
                        {slide.generatedImage && (
                            <div className="mb-4">
                                <div className="relative rounded-lg overflow-hidden border border-slate-200">
                                    <img
                                        src={slide.generatedImage}
                                        alt="Slide preview"
                                        className="w-full h-40 object-cover"
                                    />
                                    <button
                                        onClick={() => onSave({ generatedImage: undefined })}
                                        className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                                        title="Xóa ảnh"
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                </div>
                                <p className="text-xs text-green-600 mt-2">✓ Đã có ảnh cho slide này</p>
                            </div>
                        )}

                        <p className="text-xs text-slate-500 mb-3">
                            {slide.generatedImage
                                ? 'Tạo ảnh mới để thay thế ảnh hiện tại'
                                : 'Tự động tạo ảnh minh họa dựa vào tiêu đề và nội dung slide'}
                        </p>
                        <button
                            onClick={onGenerateImageFromContent}
                            disabled={isGeneratingImage}
                            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg text-sm font-medium hover:from-purple-700 hover:to-blue-700 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isGeneratingImage ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                    Đang tạo ảnh...
                                </>
                            ) : (
                                <>
                                    <Wand2 className="w-4 h-4" />
                                    {slide.generatedImage ? 'Tạo ảnh mới' : 'Tạo ảnh từ nội dung'}
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg text-sm font-medium transition-colors"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
                    >
                        <Save className="w-4 h-4" />
                        Lưu thay đổi
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SlideEditor;
