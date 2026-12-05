import { useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastContext } from './contexts';

const TYPE_STYLES = {
    success: {
        border: 'border-emerald-500/30 bg-zinc-950/95',
        icon: <CheckCircle2 size={17} className="text-emerald-400 flex-shrink-0" />,
    },
    error: {
        border: 'border-red-500/30 bg-zinc-950/95',
        icon: <AlertCircle size={17} className="text-red-400 flex-shrink-0" />,
    },
    info: {
        border: 'border-zinc-700 bg-zinc-950/95',
        icon: <Info size={17} className="text-zinc-300 flex-shrink-0" />,
    },
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const timersRef = useRef({});
    const exitTimersRef = useRef({});

    const dismiss = useCallback((id) => {
        if (timersRef.current[id]) {
            clearTimeout(timersRef.current[id]);
            delete timersRef.current[id];
        }
        if (exitTimersRef.current[id]) return;

        setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, closing: true } : t)));
        exitTimersRef.current[id] = setTimeout(() => {
            delete exitTimersRef.current[id];
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 250);
    }, []);

    const showToast = useCallback(
        (message, type = 'info', duration = 3200) => {
            const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            setToasts((prev) => [...prev.slice(-3), { id, message, type, closing: false }]);

            if (duration > 0) {
                timersRef.current[id] = setTimeout(() => {
                    dismiss(id);
                }, duration);
            }
            return id;
        },
        [dismiss]
    );

    const toast = {
        success: (msg, duration) => showToast(msg, 'success', duration),
        error: (msg, duration) => showToast(msg, 'error', duration ?? 4200),
        info: (msg, duration) => showToast(msg, 'info', duration),
    };

    return (
        <ToastContext.Provider value={{ toast, dismiss }}>
            {children}
            <div
                aria-live="polite"
                className="fixed bottom-3 left-3 right-3 sm:left-auto sm:bottom-4 sm:right-4 z-[90] flex flex-col gap-2 sm:max-w-sm pointer-events-none"
            >
                {toasts.map((item) => {
                    const style = TYPE_STYLES[item.type] || TYPE_STYLES.info;
                    return (
                        <div
                            key={item.id}
                            className={`pointer-events-auto ${
                                item.closing ? 'animate-fade-scale-out' : 'animate-fade-scale-in'
                            } flex items-center gap-3 px-4 py-3 rounded-xl border ${style.border} backdrop-blur-md shadow-2xl text-xs sm:text-sm text-zinc-100`}
                        >
                            {style.icon}
                            <span className="flex-1 leading-snug">{item.message}</span>
                            <button
                                type="button"
                                onClick={() => dismiss(item.id)}
                                className="text-zinc-500 hover:text-white transition cursor-pointer"
                                aria-label="Закрыть уведомление"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
};
