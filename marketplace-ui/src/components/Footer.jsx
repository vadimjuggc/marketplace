import { ArrowUp } from 'lucide-react';

export default function Footer({ onOpenTerms, onOpenCreate }) {
    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <footer className="border-t border-white/[0.07] bg-gradient-to-b from-[#0b0b0e] to-[#070709] mt-10 sm:mt-16">
            <div className="max-w-7xl mx-auto px-3 sm:px-4 pt-6 pb-20 sm:py-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6 pb-5 sm:pb-6 border-b border-white/[0.06]">
                    <div className="space-y-2 max-w-md">
                        <span className="text-xl sm:text-2xl font-black tracking-tighter text-white inline-block">
                            STASH<span className="text-zinc-500">.</span>
                        </span>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                            Локальная площадка для покупки и продажи вещей между пользователями.
                            Прямые сделки, мгновенная бронь и удобный профиль продавца.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs sm:text-sm text-zinc-400">
                        <button
                            type="button"
                            onClick={onOpenCreate}
                            className="hover:text-white transition cursor-pointer"
                        >
                            Подать объявление
                        </button>
                        <button
                            type="button"
                            onClick={onOpenTerms}
                            className="hover:text-white transition cursor-pointer"
                        >
                            Правила и безопасность
                        </button>
                        <button
                            type="button"
                            onClick={scrollToTop}
                            className="group btn-graphite inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/[0.09] bg-gradient-to-b from-zinc-800/60 to-zinc-900/90 text-xs font-medium text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer"
                        >
                            <ArrowUp size={13} className="transition-transform duration-200 group-hover:-translate-y-0.5 group-active:-translate-y-0.5" />
                            <span>Наверх</span>
                        </button>
                    </div>
                </div>

                <div className="pt-5 flex items-center justify-between text-xs text-zinc-500">
                    <span>© {new Date().getFullYear()} STASH. Локальный маркетплейс</span>
                </div>
            </div>
        </footer>
    );
}
