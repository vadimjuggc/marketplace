import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
    X,
    Calendar,
    Package,
    MapPin,
    Share2,
    Search,
    LogIn,
    ArrowUpDown,
} from 'lucide-react';
import { userApi, imageApi } from '../api/endpoints';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { NO_PHOTO, formatPrice, extractErrorMessage, isProductSold } from '../utils/formatters';

export default function SellerModal({
    nickName,
    isOpen,
    onClose,
    onSelectProduct,
    catalogProducts = [],
    onOpenAuth,
    hasOverlayAbove = false,
    refreshTrigger = 0,
}) {
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();

    const fallbackProducts = useMemo(() => {
        if (!nickName) return [];
        return catalogProducts.filter(
            (p) =>
                !isProductSold(p) &&
                p.sellerNickName &&
                p.sellerNickName.toLowerCase() === nickName.toLowerCase()
        );
    }, [catalogProducts, nickName]);

    const [seller, setSeller] = useState(null);
    const [loading, setLoading] = useState(
        Boolean(isOpen && nickName && isAuthenticated && fallbackProducts.length === 0)
    );
    const [authRequired, setAuthRequired] = useState(false);
    const [error, setError] = useState('');
    const [localSearch, setLocalSearch] = useState('');
    const [sortBy, setSortBy] = useState('newest');
    const [isClosing, setIsClosing] = useState(false);
    const closeTimerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current);
            }
        };
    }, []);

    const handleClose = useCallback(
        (afterClose) => {
            if (isClosing) return;
            setIsClosing(true);
            closeTimerRef.current = setTimeout(() => {
                setIsClosing(false);
                onClose();
                if (afterClose) afterClose();
            }, 260);
        },
        [isClosing, onClose],
    );

    useEffect(() => {
        if (!isOpen || hasOverlayAbove) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                handleClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, hasOverlayAbove, handleClose]);

    useEffect(() => {
        if (!isOpen || !nickName || !isAuthenticated) return;

        let cancelled = false;
        userApi
            .getByNickname(nickName)
            .then((res) => {
                if (!cancelled) {
                    setSeller(res.data);
                    setAuthRequired(false);
                }
            })
            .catch((err) => {
                if (cancelled) return;
                const status = err?.response?.status;
                if (status === 401 || status === 403) {
                    setAuthRequired(true);
                } else {
                    setError(extractErrorMessage(err, 'Не удалось загрузить данные продавца'));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [isOpen, nickName, isAuthenticated, refreshTrigger]);

    const allProducts = useMemo(() => {
        return seller?.products ?? fallbackProducts;
    }, [seller?.products, fallbackProducts]);

    const filteredProducts = useMemo(() => {
        const q = localSearch.trim().toLowerCase();
        const list = allProducts.filter(
            (p) =>
                !q ||
                (p.title || '').toLowerCase().includes(q) ||
                (p.city || '').toLowerCase().includes(q)
        );

        return [...list].sort((a, b) => {
            if (sortBy === 'price_asc') return Number(a.price) - Number(b.price);
            if (sortBy === 'price_desc') return Number(b.price) - Number(a.price);
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        });
    }, [allProducts, localSearch, sortBy]);

    if ((!isOpen && !isClosing) || !nickName) return null;

    const formattedDate = seller?.registeredAt
        ? new Date(seller.registeredAt).toLocaleDateString('ru-RU', {
              year: 'numeric',
              month: 'long',
          })
        : null;

    const initials = nickName.slice(0, 2).toUpperCase();

    const handleShareSeller = async () => {
        const url = `${window.location.origin}/?seller=${encodeURIComponent(nickName)}`;
        try {
            await navigator.clipboard.writeText(url);
            toast.success('Ссылка на витрину продавца скопирована');
        } catch {
            toast.info(`Ссылка: ${url}`);
        }
    };

    return (
        <div
            onClick={() => handleClose()}
            className={`${isClosing ? 'animate-backdrop-out' : 'animate-backdrop-in'} fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2.5 sm:p-4`}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`${isClosing ? 'animate-fade-scale-out' : 'animate-fade-scale-in'} w-full max-w-3xl border border-white/[0.1] bg-gradient-to-b from-[#16161b] to-[#0b0b0e] p-4 sm:p-6 rounded-2xl shadow-2xl flex flex-col max-h-[90dvh] overscroll-contain`}
            >
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-zinc-700 to-zinc-900 border border-white/[0.15] flex items-center justify-center text-white font-bold text-sm">
                            {initials}
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-white">@{nickName}</h2>
                            <span className="text-xs text-zinc-400">Витрина продавца</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={handleShareSeller}
                            title="Поделиться профилем"
                            className="btn-graphite p-2 rounded-xl border border-white/[0.08] bg-[#18181d] text-zinc-400 hover:text-white hover:border-zinc-500 cursor-pointer"
                        >
                            <Share2 size={16} />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleClose()}
                            className="btn-graphite p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {loading && allProducts.length === 0 ? (
                    <div className="py-20 text-center text-sm text-zinc-400">Загрузка витрины...</div>
                ) : error && allProducts.length === 0 ? (
                    <div className="py-20 text-center text-sm text-red-400">{error}</div>
                ) : (
                    <div className="flex-1 overflow-y-auto py-4 space-y-5">
                        {(!isAuthenticated || authRequired) && (
                            <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.09] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <p className="text-xs text-zinc-300 leading-relaxed">
                                    Показаны активные объявления из каталога. Войдите в аккаунт, чтобы увидеть
                                    полный профиль и дату регистрации продавца.
                                </p>
                                {onOpenAuth && (
                                    <button
                                        type="button"
                                        onClick={() => handleClose(() => onOpenAuth())}
                                        className="btn-sheen inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-b from-white to-zinc-300 text-zinc-950 text-xs font-semibold cursor-pointer flex-shrink-0"
                                    >
                                        <LogIn size={14} />
                                        <span>Войти</span>
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#16161b] border border-white/[0.07] text-xs text-zinc-300 whitespace-nowrap">
                                <Calendar size={14} className="text-zinc-400 flex-shrink-0" />
                                <span>
                                    {formattedDate ? `На Stash с ${formattedDate}` : 'Продавец Stash'}
                                </span>
                            </div>

                            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#16161b] border border-white/[0.07] text-xs text-zinc-300 whitespace-nowrap">
                                <Package size={14} className="text-zinc-400 flex-shrink-0" />
                                <span className="tabular-nums">В продаже: {allProducts.length}</span>
                            </div>
                        </div>

                        <div>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
                                <h3 className="text-sm font-semibold text-white tabular-nums">
                                    Товары продавца ({filteredProducts.length})
                                </h3>

                                {allProducts.length > 2 && (
                                    <div className="flex items-center gap-2">
                                        <div className="relative flex-1 sm:w-44">
                                            <Search
                                                size={13}
                                                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
                                            />
                                            <input
                                                type="text"
                                                value={localSearch}
                                                onChange={(e) => setLocalSearch(e.target.value)}
                                                placeholder="Поиск у продавца..."
                                                className="w-full bg-[#111115] border border-white/[0.08] rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSortBy((prev) =>
                                                    prev === 'newest'
                                                        ? 'price_asc'
                                                        : prev === 'price_asc'
                                                            ? 'price_desc'
                                                            : 'newest'
                                                )
                                            }
                                            className="btn-graphite flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/[0.08] bg-[#16161b] text-xs text-zinc-300 hover:text-white cursor-pointer"
                                        >
                                            <ArrowUpDown size={12} />
                                            <span>
                                                {sortBy === 'newest'
                                                    ? 'Новые'
                                                    : sortBy === 'price_asc'
                                                        ? 'Дешевле'
                                                        : 'Дороже'}
                                            </span>
                                        </button>
                                    </div>
                                )}
                            </div>

                            {filteredProducts.length === 0 ? (
                                <div className="text-center py-12 text-sm text-zinc-400">
                                    {allProducts.length === 0
                                        ? 'У продавца сейчас нет активных объявлений'
                                        : 'Ничего не найдено по вашему запросу'}
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                                    {filteredProducts.map((p) => {
                                        const photo = p.previewImageId
                                            ? imageApi.getUrl(p.previewImageId)
                                            : NO_PHOTO;
                                        return (
                                            <div
                                                key={p.id}
                                                onClick={() => onSelectProduct(p)}
                                                className="group border border-white/[0.07] bg-gradient-to-b from-[#1a1a20] to-[#111115] hover:border-zinc-500 rounded-xl overflow-hidden p-2 sm:p-2.5 transition-[border-color,transform] duration-200 active:scale-[0.98] touch-manipulation cursor-pointer flex flex-col justify-between"
                                            >
                                                <div className="aspect-square w-full rounded-lg overflow-hidden bg-black mb-2 relative transform-gpu">
                                                    <img
                                                        src={photo}
                                                        alt={p.title}
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = NO_PHOTO;
                                                        }}
                                                        className="w-full h-full object-cover scale-100 group-hover:scale-105 group-active:scale-105 transform-gpu will-change-transform [backface-visibility:hidden] transition-transform duration-300 ease-out"
                                                    />
                                                </div>

                                                <div>
                                                    <div className="flex items-baseline justify-between gap-1">
                                                        <h4 className="text-xs font-medium text-zinc-200 group-hover:text-white truncate">
                                                            {p.title}
                                                        </h4>
                                                        <span className="text-xs font-bold text-white whitespace-nowrap tabular-nums">
                                                            {formatPrice(p.price)}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1 text-xs text-zinc-400 mt-1">
                                                        <MapPin size={11} />
                                                        <span className="truncate">{p.city}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
