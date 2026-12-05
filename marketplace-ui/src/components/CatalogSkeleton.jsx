export default function CatalogSkeleton({ viewMode = 'grid', count = 10 }) {
    if (viewMode === 'list') {
        return (
            <div className="space-y-2.5 sm:space-y-3 mt-4 sm:mt-5">
                {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                        key={idx}
                        className="flex items-center gap-3 sm:gap-4 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border border-white/[0.06] bg-gradient-to-b from-[#16161a] to-[#0f0f12] animate-pulse"
                    >
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-zinc-800/70 flex-shrink-0" />
                        <div className="flex-1 space-y-2.5">
                            <div className="h-4 w-2/5 bg-zinc-800 rounded" />
                            <div className="h-3 w-3/4 bg-zinc-800/50 rounded" />
                            <div className="h-3 w-1/4 bg-zinc-800/60 rounded" />
                        </div>
                        <div className="h-6 w-16 sm:w-20 bg-zinc-800 rounded-lg" />
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4 mt-4 sm:mt-5">
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    className="border border-white/[0.06] bg-gradient-to-b from-[#16161a] to-[#0f0f12] rounded-xl sm:rounded-2xl p-2.5 sm:p-3 animate-pulse"
                >
                    <div className="aspect-square w-full rounded-xl bg-zinc-800/60 mb-3" />
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <div className="h-4 w-2/3 bg-zinc-800 rounded" />
                            <div className="h-4 w-1/4 bg-zinc-800 rounded" />
                        </div>
                        <div className="flex items-center justify-between pt-1">
                            <div className="h-3 w-1/3 bg-zinc-800/50 rounded" />
                            <div className="h-3 w-1/3 bg-zinc-800/50 rounded" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
