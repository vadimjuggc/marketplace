import { useState, useEffect, useRef, useCallback } from 'react';

export function useModalAnimation(isOpen, onClose, durationMs = 280) {
    const [entered, setEntered] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const closeTimerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!isOpen) {
            const id = requestAnimationFrame(() => setEntered(false));
            return () => cancelAnimationFrame(id);
        }
        let id2 = 0;
        const id1 = requestAnimationFrame(() => {
            id2 = requestAnimationFrame(() => setEntered(true));
        });
        return () => {
            cancelAnimationFrame(id1);
            cancelAnimationFrame(id2);
        };
    }, [isOpen]);

    const handleClose = useCallback(
        (afterClose) => {
            if (isClosing) return;
            setIsClosing(true);
            closeTimerRef.current = setTimeout(() => {
                setIsClosing(false);
                setEntered(false);
                onClose();
                if (typeof afterClose === 'function') {
                    afterClose();
                }
            }, durationMs + 20);
        },
        [isClosing, onClose, durationMs],
    );

    const shouldRender = isOpen || isClosing;
    const isVisible = isOpen && entered && !isClosing;

    return { shouldRender, isVisible, isClosing, handleClose };
}
