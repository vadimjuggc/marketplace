import { useState, useEffect, useRef, useCallback } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export default function TermsModal({ isOpen, onClose }) {
    const [isClosing, setIsClosing] = useState(false);
    const closeTimerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current);
            }
        };
    }, []);

    const handleClose = useCallback(() => {
        if (isClosing) return;
        setIsClosing(true);
        closeTimerRef.current = setTimeout(() => {
            setIsClosing(false);
            onClose();
        }, 260);
    }, [isClosing, onClose]);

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

    if (!isOpen && !isClosing) return null;

    return (
        <div
            onClick={handleClose}
            className={`${isClosing ? 'animate-backdrop-out' : 'animate-backdrop-in'} fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4`}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`${isClosing ? 'animate-fade-scale-out' : 'animate-fade-scale-in'} w-full max-w-lg rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#16161b] to-[#0b0b0e] p-4 sm:p-6 shadow-2xl flex flex-col max-h-[90dvh] overscroll-contain`}
            >
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                    <div className="flex items-center gap-2.5">
                        <ShieldCheck size={20} className="text-emerald-400" />
                        <h2 className="text-lg font-bold text-white">Правила и соглашение Stash</h2>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-zinc-400 hover:text-white transition cursor-pointer"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-4 text-sm text-zinc-300 leading-relaxed">
                    <section>
                        <h3 className="text-white font-semibold mb-1">1. Общие положения</h3>
                        <p className="text-zinc-400 text-xs leading-relaxed">
                            STASH. — локальная площадка для размещения объявлений и покупки товаров между
                            пользователями. Регистрируясь на платформе, вы подтверждаете достоверность
                            указанных данных и обязуетесь соблюдать правила честной торговли.
                        </p>
                    </section>

                    <section>
                        <h3 className="text-white font-semibold mb-1">2. Требования к объявлениям</h3>
                        <ul className="text-zinc-400 text-xs space-y-1.5 list-disc list-inside">
                            <li>Публикуйте реальные фотографии товара (до 5 снимков в одном объявлении).</li>
                            <li>Указывайте честное состояние, город и актуальную цену в BYN.</li>
                            <li>Запрещено размещение нелегальных, опасных или запрещённых предметов.</li>
                        </ul>
                    </section>

                    <section>
                        <h3 className="text-white font-semibold mb-1">3. Покупка и безопасность</h3>
                        <ul className="text-zinc-400 text-xs space-y-1.5 list-disc list-inside">
                            <li>После оформления заказа товар автоматически резервируется за покупателем.</li>
                            <li>Встречайтесь для проверки товара в людных местах или уточняйте детали доставки заранее.</li>
                            <li>Не передавайте пароли и одноразовые коды третьим лицам.</li>
                        </ul>
                    </section>

                    <section>
                        <h3 className="text-white font-semibold mb-1">4. Обработка данных</h3>
                        <p className="text-zinc-400 text-xs leading-relaxed">
                            Никнейм и публичные объявления видны другим пользователям площадки. Пароли
                            хранятся исключительно в зашифрованном виде.
                        </p>
                    </section>
                </div>

                <div className="pt-4 border-t border-white/[0.08] flex justify-end">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="btn-sheen bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 font-semibold text-sm px-5 py-2.5 rounded-xl hover:brightness-105 transition cursor-pointer"
                    >
                        Понятно
                    </button>
                </div>
            </div>
        </div>
    );
}
