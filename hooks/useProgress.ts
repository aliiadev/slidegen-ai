import { useState, useEffect, useCallback, useRef } from 'react';

interface UseProgressOptions {
    duration?: number; // Estimated duration in ms
    interval?: number; // Update interval in ms
}

export function useProgress(options: UseProgressOptions = {}) {
    const { duration = 8000, interval = 100 } = options;
    const [progress, setProgress] = useState(0);
    const [elapsedTime, setElapsedTime] = useState(0); // in seconds
    const [isActive, setIsActive] = useState(false);
    const intervalRef = useRef<number | null>(null);
    const startTimeRef = useRef<number>(0);

    const start = useCallback(() => {
        setProgress(0);
        setElapsedTime(0);
        setIsActive(true);
        startTimeRef.current = Date.now();

        intervalRef.current = window.setInterval(() => {
            const elapsed = Date.now() - startTimeRef.current;
            // Ease out curve: fast at start, slow near end, caps at 90%
            const rawProgress = Math.min(elapsed / duration, 1);
            const easedProgress = 1 - Math.pow(1 - rawProgress, 3); // Cubic ease out
            const cappedProgress = Math.min(easedProgress * 90, 90); // Cap at 90%
            setProgress(Math.round(cappedProgress));
            setElapsedTime(Math.floor(elapsed / 1000)); // Update elapsed seconds
        }, interval);
    }, [duration, interval]);

    const complete = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        setProgress(100);
        setTimeout(() => {
            setIsActive(false);
            setProgress(0);
            setElapsedTime(0);
        }, 300);
    }, []);

    const reset = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        setProgress(0);
        setElapsedTime(0);
        setIsActive(false);
    }, []);

    // Format elapsed time as "Xs" or "M:SS"
    const formattedTime = elapsedTime >= 60
        ? `${Math.floor(elapsedTime / 60)}:${(elapsedTime % 60).toString().padStart(2, '0')}`
        : `${elapsedTime}s`;

    useEffect(() => {
        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, []);

    return { progress, elapsedTime, formattedTime, isActive, start, complete, reset };
}
