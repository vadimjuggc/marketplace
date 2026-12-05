import {
    Sparkles,
    Plus,
    Laptop,
    Shirt,
    Footprints,
    Tag,
    X,
    ArrowRight,
} from 'lucide-react';

const QUICK_PICKS = [
    {
        id: 'tech',
        title: 'Техника',
        subtitle: 'Смартфоны и ПК',
        icon: Laptop,
        action: { category: 'tech' },
    },
    {
        id: 'clothing',
        title: 'Одежда',
        subtitle: 'Куртки и вещи',
        icon: Shirt,
        action: { category: 'clothing' },
    },
    {
        id: 'shoes',
        title: 'Обувь',
        subtitle: 'Кроссовки и кеды',
        icon: Footprints,
        action: { category: 'shoes' },
    },
    {
        id: 'budget',
        title: 'До 100 BYN',
        subtitle: 'Выгодные цены',
        icon: Tag,
        action: { maxPrice: '100' },
    },
];

export default function MarketplaceHero({
    onCreateClick,
    onQuickFilter,
    onDismiss,
}) {
    return (
        <section className="relative mb-5 sm:mb-6 overflow-hidden rounded-2xl sm:rounded-3xl border border-white/[0.1] bg-gradient-to-br from-[#1d1d22] via-[#111115] to-[#09090b] p-4 sm:p-7 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]">
            <div className="pointer-events-none absolute -top-28 -right-20 h-72 w-72 rounded-full bg-white/[0.05] blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-zinc-400/[0.045] blur-3xl" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

            <div className="relative z-10 space-y-4 sm:space-y-5">
                <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-zinc-800/90 to-zinc-900/90 border border-white/[0.1] text-xs font-medium text-zinc-300">
                        <Sparkles size={13} className="text-zinc-200" />
                        <span>Локальный маркетплейс</span>
                    </div>

                    {onDismiss && (
                        <button
                            type="button"
                            onClick={onDismiss}
                            title="Скрыть баннер"
                            className="btn-graphite p-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
                    <div className="max-w-xl space-y-3 sm:space-y-3.5">
                        <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                            Находите редкие вещи и технику напрямую у людей
                        </h1>

                        <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                            Удобный поиск по городам, мгновенное оформление заказа в один клик и прозрачная витрина каждого продавца.
                        </p>

                        <div className="pt-0.5 sm:pt-1">
                            <button
                                type="button"
                                onClick={onCreateClick}
                                className="group btn-sheen inline-flex items-center gap-2 bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold hover:brightness-105 shadow-[0_4px_20px_rgba(255,255,255,0.12)] cursor-pointer"
                            >
                                <Plus size={16} className="transition-transform duration-300 group-hover:rotate-90 group-active:rotate-90" />
                                <span>Продать вещь</span>
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:w-[440px] flex-shrink-0">
                        {QUICK_PICKS.map((pick) => {
                            const Icon = pick.icon;
                            return (
                                <button
                                    key={pick.id}
                                    type="button"
                                    onClick={() => onQuickFilter(pick.action)}
                                    className="group text-left p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border border-white/[0.09] bg-[#16161b]/90 hover:bg-[#1d1d24] hover:border-zinc-500/60 transition-[background-color,border-color,box-shadow,transform] duration-200 hover:shadow-lg hover:shadow-black/40 active:scale-[0.97] touch-manipulation cursor-pointer flex items-center justify-between gap-2"
                                >
                                    <div className="flex flex-col items-start sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0 w-full">
                                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 text-zinc-100 bg-zinc-800/90 border border-white/[0.1]">
                                            <Icon size={16} />
                                        </div>
                                        <div className="min-w-0 w-full">
                                            <div className="text-xs sm:text-sm font-semibold text-white">
                                                {pick.title}
                                            </div>
                                            <div className="text-[11px] sm:text-xs text-zinc-400 truncate sm:whitespace-nowrap">
                                                {pick.subtitle}
                                            </div>
                                        </div>
                                    </div>
                                    <ArrowRight
                                        size={15}
                                        className="hidden sm:block text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 group-active:translate-x-0.5 transition-[color,transform] duration-200 flex-shrink-0"
                                    />
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}
