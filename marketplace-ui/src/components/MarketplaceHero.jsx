import {
    Sparkles,
    Plus,
    Laptop,
    Shirt,
    Footprints,
    Tag,
    ShieldCheck,
    X,
    ArrowRight,
} from 'lucide-react';

const QUICK_PICKS = [
    {
        id: 'tech',
        title: 'Техника',
        subtitle: 'Гаджеты и девайсы',
        icon: Laptop,
        accent: 'from-zinc-800/75 via-zinc-900/85 to-[#0b0b0d] border-white/[0.08] hover:border-zinc-500/45',
        iconColor: 'text-zinc-100 bg-gradient-to-b from-zinc-700/80 to-zinc-800/90 border border-white/[0.1]',
        action: { category: 'tech' },
    },
    {
        id: 'clothing',
        title: 'Одежда',
        subtitle: 'Винтаж и бренды',
        icon: Shirt,
        accent: 'from-[#232328]/80 via-[#151519]/90 to-[#0b0b0d] border-white/[0.08] hover:border-zinc-500/45',
        iconColor: 'text-zinc-100 bg-gradient-to-b from-zinc-700/80 to-zinc-800/90 border border-white/[0.1]',
        action: { category: 'clothing' },
    },
    {
        id: 'shoes',
        title: 'Обувь',
        subtitle: 'Кроссовки и пары',
        icon: Footprints,
        accent: 'from-neutral-800/75 via-zinc-900/85 to-[#0b0b0d] border-white/[0.08] hover:border-zinc-500/45',
        iconColor: 'text-zinc-100 bg-gradient-to-b from-zinc-700/80 to-zinc-800/90 border border-white/[0.1]',
        action: { category: 'shoes' },
    },
    {
        id: 'budget',
        title: 'До 100 BYN',
        subtitle: 'Выгодные находки',
        icon: Tag,
        accent: 'from-zinc-700/45 via-zinc-900/85 to-[#0b0b0d] border-white/[0.1] hover:border-zinc-400/50',
        iconColor: 'text-white bg-gradient-to-b from-zinc-600/80 to-zinc-800/90 border border-white/[0.15]',
        action: { maxPrice: '100' },
    },
];

export default function MarketplaceHero({
    onCreateClick,
    onQuickFilter,
    onDismiss,
}) {
    return (
        <section className="relative mb-6 overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-br from-[#1d1d22] via-[#111115] to-[#09090b] p-6 sm:p-7 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]">
            {/* Graphite metallic ambient glows */}
            <div className="pointer-events-none absolute -top-28 -right-20 h-72 w-72 rounded-full bg-white/[0.05] blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-zinc-400/[0.045] blur-3xl" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

            {onDismiss && (
                <button
                    type="button"
                    onClick={onDismiss}
                    title="Скрыть баннер"
                    className="btn-graphite absolute top-4 right-4 p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] cursor-pointer z-20"
                >
                    <X size={16} />
                </button>
            )}

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-xl space-y-3.5">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-zinc-800/90 to-zinc-900/90 border border-white/[0.1] text-xs font-medium text-zinc-300">
                        <Sparkles size={13} className="text-zinc-200" />
                        <span>Локальный маркетплейс</span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                        Находите редкие вещи и технику напрямую у людей
                    </h1>

                    <p className="text-sm text-zinc-400 leading-relaxed">
                        Удобный поиск по городам, мгновенное бронирование лота в один клик и прозрачная витрина каждого продавца.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                            type="button"
                            onClick={onCreateClick}
                            className="group btn-sheen inline-flex items-center gap-2 bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 px-4 py-2.5 rounded-xl text-sm font-semibold hover:brightness-105 shadow-[0_4px_20px_rgba(255,255,255,0.12)] cursor-pointer"
                        >
                            <Plus size={16} className="transition-transform duration-300 group-hover:rotate-90" />
                            <span>Продать вещь</span>
                        </button>

                        <div className="inline-flex items-center gap-2 text-xs text-zinc-400 px-3 py-2 rounded-xl bg-gradient-to-b from-white/[0.05] to-white/[0.02] border border-white/[0.07]">
                            <ShieldCheck size={15} className="text-emerald-400/90 flex-shrink-0" />
                            <span>Фиксация заказа сразу при покупке</span>
                        </div>
                    </div>
                </div>

                {/* Quick Pick Category Cards */}
                <div className="grid grid-cols-2 gap-2.5 lg:w-[360px] flex-shrink-0">
                    {QUICK_PICKS.map((pick) => {
                        const Icon = pick.icon;
                        return (
                            <button
                                key={pick.id}
                                type="button"
                                onClick={() => onQuickFilter(pick.action)}
                                className={`group text-left p-3.5 rounded-2xl border bg-gradient-to-br ${pick.accent} transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/40 active:scale-[0.98] cursor-pointer`}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${pick.iconColor}`}>
                                        <Icon size={16} />
                                    </div>
                                    <ArrowRight
                                        size={14}
                                        className="text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all duration-200"
                                    />
                                </div>
                                <div className="text-sm font-semibold text-white">{pick.title}</div>
                                <div className="text-xs text-zinc-400 mt-0.5">{pick.subtitle}</div>
                            </button>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
