import React from 'react';

interface Props {
    progress: number;
    label?: string;
    showPercentage?: boolean;
    elapsedTime?: string;
    size?: 'sm' | 'md' | 'lg';
    color?: string;
}

const ProgressBar: React.FC<Props> = ({
    progress,
    label,
    showPercentage = true,
    elapsedTime,
    size = 'md',
    color = 'bg-blue-600'
}) => {
    const heights = {
        sm: 'h-1.5',
        md: 'h-2.5',
        lg: 'h-4'
    };

    return (
        <div className="w-full">
            {(label || showPercentage || elapsedTime) && (
                <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-2">
                        {label && <span className="text-sm text-slate-600">{label}</span>}
                        {elapsedTime && (
                            <span className="text-xs text-slate-400">({elapsedTime})</span>
                        )}
                    </div>
                    {showPercentage && (
                        <span className="text-sm font-medium text-slate-700">{progress}%</span>
                    )}
                </div>
            )}
            <div className={`w-full bg-slate-200 rounded-full ${heights[size]} overflow-hidden`}>
                <div
                    className={`${color} ${heights[size]} rounded-full transition-all duration-300 ease-out`}
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    );
};

export default ProgressBar;
