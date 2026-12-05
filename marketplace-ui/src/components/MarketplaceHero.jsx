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
        subtitle: 'Гаджеты и девайсы',
        icon: Laptop,
        action: { category: 'tech' },
    },
    {
        id: 'clothing',
        title: 'Одежда',
        subtitle: 'Винтаж и бренды',
        icon: Shirt,
        action: { category: 'clothing' },
    },
    {
        id: 'shoes',
        title: 'Обувь',
        subtitle: 'Кроссовки и пары',
        icon: Footprints,
        action: { category: 'shoes' },
    },
    {
        id: 'budget',
        title: 'До 100 BYN',
        subtitle: 'Выгодные находки',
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
        <section className="relative mb-6 overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-br from-[#1d1d22] via-[#111115] to-[#09090b] p-5 sm:p-7 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]">
            <div className="pointer-events-none absolute -top-28 -right-20 h-72 w-72 rounded-full bg-white/[0.05] blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-zinc-400/[0.045] blur-3xl" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

            <div className="relative z-10 space-y-5">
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

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="max-w-xl space-y-3.5">
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                            Находите редкие вещи и технику напрямую у людей
                        </h1>

                        <p className="text-sm text-zinc-400 leading-relaxed">
                            Удобный поиск по городам, мгновенное оформление заказа в один клик и прозрачная витрина каждого продавца.
                        </p>

                        <div className="pt-1">
                            <button
                                type="button"
                                onClick={onCreateClick}
                                className="group btn-sheen inline-flex items-center gap-2 bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 px-5 py-2.5 rounded-xl text-sm font-semibold hover:brightness-105 shadow-[0_4px_20px_rgba(255,255,255,0.12)] cursor-pointer"
                            >
                                <Plus size={16} className="transition-transform duration-300 group-hover:rotate-90" />
                                <span>Продать вещь</span>
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:w-[410px] flex-shrink-0">
                        {QUICK_PICKS.map((pick) => {
                            const Icon = pick.icon;
                            return (
                                <button
                                    key={pick.id}
                                    type="button"
                                    onClick={() => onQuickFilter(pick.action)}
                                    className="group text-left p-3.5 rounded-2xl border border-white/[0.09] bg-gradient-to-br from-white/[0.06] via-zinc-900/80 to-[#0b0b0e] hover:border-zinc-500/60 hover:from-white/[0.1] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/40 active:scale-[0.98] cursor-pointer flex items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-zinc-100 bg-gradient-to-b from-zinc-700/80 to-zinc-800/90 border border-white/[0.1] transition-transform duration-200 group-hover:scale-105">
                                            <Icon size={17} />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold text-white truncate">
                                                {pick.title}
                                            </div>
                                            <div className="text-xs text-zinc-400 truncate">
                                                {pick.subtitle}
                                            </div>
                                        </div>
                                    </div>
                                    <ArrowRight
                                        size={15}
                                        className="text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all duration-200 flex-shrink-0"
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
