import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Heart, Trash2, ShoppingBag, MapPin, Check } from 'lucide-react';
import { imageApi } from '../api/endpoints';
import { useFavorites } from '../hooks/useFavorites';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { NO_PHOTO, formatPrice, isOwnProduct, isProductSold } from '../utils/formatters';

export default function FavoritesDrawer({ isOpen, onClose, onSelectProduct, onOpenCart }) {
    const { favorites, removeFavorite, clearFavorites } = useFavorites();
    const { addToCart, isInCart } = useCart();
    const { user } = useAuth();
    const { toast } = useToast();

    const [isClosing, setIsClosing] = useState(false);
    const closeTimerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        };
    }, []);

    const handleClose = useCallback(
        (afterClose) => {
            if (isClosing) return;
            setIsClosing(true);
            closeTimerRef.current = setTimeout(() => {
                setIsClosing(false);
                onClose();
                if (typeof afterClose === 'function') afterClose();
            }, 400);
        },
        [isClosing, onClose]
    );

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') handleClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, handleClose]);

    if (!isOpen && !isClosing) return null;

    const handleMoveToCart = (e, product) => {
        e.stopPropagation();
        if (isInCart(product.id)) {
            if (onOpenCart) handleClose(onOpenCart);
            return;
        }
        const res = addToCart(product);
        if (res?.ok) {
            toast.success(`«${product.title}» добавлен в корзину`);
        } else if (res?.reason === 'own') {
            toast.error('Нельзя добавить свой товар в корзину');
        } else if (res?.reason === 'sold') {
            toast.error('Товар уже продан');
        }
    };

    return (
        <div
            onClick={() => handleClose()}
            className={`${
                isClosing ? 'animate-drawer-backdrop-out' : 'animate-backdrop-in'
            } fixed inset-0 z-[65] flex justify-end bg-black/75 backdrop-blur-sm`}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`${
                    isClosing ? 'animate-drawer-out' : 'animate-drawer-in'
                } w-full max-w-md h-[100dvh] border-l border-white/[0.08] bg-gradient-to-b from-[#151519] to-[#0a0a0c] p-4 sm:p-6 shadow-2xl flex flex-col overscroll-contain`}
            >
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/25 flex items-center justify-center text-rose-400">
                            <Heart size={17} className="fill-rose-400" />
                        </div>
                        <h2 className="text-lg font-bold tracking-tight text-white">Избранное</h2>
                        {favorites.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-white/[0.08] text-xs font-semibold text-zinc-200 tabular-nums">
                                {favorites.length}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {favorites.length > 0 && (
                            <button
                                type="button"
                                onClick={() => {
                                    clearFavorites();
                                    toast.info('Избранное очищено');
                                }}
                                className="text-xs text-zinc-400 hover:text-red-400 transition cursor-pointer px-2 py-1"
                            >
                                Очистить
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => handleClose()}
                            className="btn-graphite p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-3">
                    {favorites.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-zinc-400 px-6">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-zinc-800 to-zinc-900 border border-white/[0.08] flex items-center justify-center mb-3">
                                <Heart size={24} className="text-zinc-400" />
                            </div>
                            <p className="text-sm font-semibold text-zinc-200">Список избранного пуст</p>
                            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                                Нажимайте на сердечко на карточках, чтобы не потерять понравившиеся вещи.
                            </p>
                        </div>
                    ) : (
                        favorites.map((item) => {
                            const photo = item.previewImageId ? imageApi.getUrl(item.previewImageId) : NO_PHOTO;
                            const isSold = isProductSold(item);
                            const isOwner = isOwnProduct(item, user);
                            const inCart = isInCart(item.id);

                            return (
                                <div
                                    key={item.id}
                                    onClick={() => handleClose(() => onSelectProduct(item))}
                                    className="flex items-center justify-between gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl border border-white/[0.08] bg-gradient-to-b from-[#1a1a20] to-[#121216] hover:border-zinc-500 transition cursor-pointer"
                                >
                                    <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden bg-black flex-shrink-0">
                                        <img
                                            src={photo}
                                            alt={item.title}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = NO_PHOTO;
                                            }}
                                            className="w-full h-full object-cover"
                                        />
                                        {isSold && (
                                            <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                                                <span className="text-xs font-medium text-zinc-200">
                                                    Продан
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-semibold text-white truncate">{item.title}</h4>
                                        <div className="flex items-center gap-1 text-xs text-zinc-400 mt-0.5">
                                            <MapPin size={11} className="text-zinc-500" />
                                            <span className="truncate">{item.city}</span>
                                        </div>
                                        <p className="text-sm font-bold text-white mt-1 tabular-nums">
                                            {formatPrice(item.price)}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-1 flex-shrink-0">
                                        {!isSold && !isOwner && (
                                            <button
                                                type="button"
                                                onClick={(e) => handleMoveToCart(e, item)}
                                                title={inCart ? 'Перейти в корзину' : 'В корзину'}
                                                className={`btn-graphite p-2 rounded-lg border cursor-pointer ${
                                                    inCart
                                                        ? 'border-emerald-400/70 bg-zinc-950/90 text-emerald-300'
                                                        : 'border-white/[0.08] bg-[#101014] text-zinc-300 hover:text-white hover:border-zinc-500'
                                                }`}
                                            >
                                                {inCart ? <Check size={15} /> : <ShoppingBag size={15} />}
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeFavorite(item.id);
                                                toast.info('Удалено из избранного', 1800);
                                            }}
                                            className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-950/30 transition cursor-pointer"
                                            title="Убрать из избранного"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
