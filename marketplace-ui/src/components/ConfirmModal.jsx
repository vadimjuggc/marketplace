import { useEffect, useCallback } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useModalAnimation } from '../hooks/useModalAnimation';

export default function ConfirmModal({
    isOpen,
    title = 'Подтвердите действие',
    description,
    confirmText = 'Подтвердить',
    cancelText = 'Отмена',
    danger = false,
    loading = false,
    onConfirm,
    onCancel,
}) {
    const { shouldRender, isVisible, handleClose: animateClose } = useModalAnimation(isOpen, onCancel, 260);

    const handleClose = useCallback(() => {
        if (loading) return;
        animateClose();
    }, [loading, animateClose]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                handleClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, handleClose]);

    if (!shouldRender) return null;

    return (
        <div
            onClick={handleClose}
            className={`fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 transition-opacity duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
        >
            <div className="fixed inset-x-0 -top-28 -bottom-28 bg-black/80 backdrop-blur-sm" />
            <div
                onClick={(e) => e.stopPropagation()}
                className={`relative z-10 w-full max-w-sm rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#16161b] to-[#0b0b0e] p-4 sm:p-6 shadow-2xl transform-gpu will-change-transform transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
                }`}
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                                danger
                                    ? 'bg-red-500/10 border-red-500/25 text-red-400'
                                    : 'bg-zinc-800 border-white/15 text-zinc-200'
                            }`}
                        >
                            <AlertTriangle size={18} />
                        </div>
                        <h3 className="text-base font-semibold text-white">{title}</h3>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-zinc-400 hover:text-white transition cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {description && (
                    <p className="mt-3 text-sm text-zinc-400 leading-relaxed">{description}</p>
                )}

                <div className="mt-6 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={loading}
                        className="btn-graphite px-4 py-2.5 rounded-xl border border-white/[0.08] bg-[#16161b] text-sm font-medium text-zinc-300 hover:text-white hover:border-zinc-500 cursor-pointer disabled:opacity-50"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer disabled:opacity-50 ${
                            danger
                                ? 'bg-red-600 text-white hover:bg-red-500'
                                : 'btn-sheen bg-gradient-to-b from-white to-zinc-300 text-zinc-950'
                        }`}
                    >
                        {loading ? 'Подождите...' : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
