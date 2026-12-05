import { MapPin, User, Heart, ShoppingBag, Check, Camera, Clock, Scale } from 'lucide-react';
import { imageApi } from '../api/endpoints';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../hooks/useToast';
import SmartImage from './SmartImage';
import {
    NO_PHOTO,
    formatPrice,
    formatRelativeDate,
    isNewListing,
    isOwnProduct,
    isProductSold,
} from '../utils/formatters';

export default function ProductCard({
    product,
    viewMode = 'grid',
    isCompared = false,
    onToggleCompare,
    onClick,
    onSellerClick,
    onOpenCart,
}) {
    const { user } = useAuth();
    const { addToCart, isInCart } = useCart();
    const { isFavorite, toggleFavorite } = useFavorites();
    const { toast } = useToast();

    const photo = product.previewImageId ? imageApi.getUrl(product.previewImageId) : NO_PHOTO;
    const isSold = isProductSold(product);
    const isOwner = isOwnProduct(product, user);
    const inCart = isInCart(product.id);
    const favorited = isFavorite(product.id);
    const isNew = !isSold && isNewListing(product.createdAt);
    const photoCount = Array.isArray(product.imageIds) ? product.imageIds.length : 0;
    const relTime = formatRelativeDate(product.createdAt);

    const handleSellerBadgeClick = (e) => {
        if (product.sellerNickName && onSellerClick) {
            e.stopPropagation();
            onSellerClick(product.sellerNickName);
        }
    };

    const handleToggleFavorite = (e) => {
        e.stopPropagation();
        const res = toggleFavorite(product);
        if (res?.reason === 'sold') {
            toast.error('Нельзя добавить проданный товар в избранное');
            return;
        }
        if (res?.ok) {
            toast.info(res.added ? 'Добавлено в избранное' : 'Удалено из избранного', 2000);
        }
    };

    const handleCompareClick = (e) => {
        e.stopPropagation();
        if (onToggleCompare) onToggleCompare(product);
    };

    const handleQuickCart = (e) => {
        e.stopPropagation();
        if (inCart) {
            if (onOpenCart) {
                onOpenCart();
            } else {
                toast.info('Товар уже в корзине', 2000);
            }
            return;
        }
        const res = addToCart(product);
        if (res?.ok) {
            toast.success(`«${product.title}» в корзине`);
        } else if (res?.reason === 'own') {
            toast.error('Нельзя добавить свой товар в корзину');
        }
    };

    if (viewMode === 'list') {
        return (
            <div
                onClick={onClick}
                className="group relative flex items-start sm:items-center gap-3 sm:gap-4 border border-white/[0.07] bg-[#141418] hover:bg-[#19191f] hover:border-zinc-600/70 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 transition-[background-color,border-color,box-shadow,transform] duration-200 active:scale-[0.985] touch-manipulation cursor-pointer"
            >
                <div className="relative w-20 h-20 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-[#121216] flex-shrink-0 transform-gpu">
                    <SmartImage
                        key={photo}
                        src={photo}
                        alt={product.title}
                        className={`w-full h-full object-cover ${
                            isSold
                                ? 'blur-[2px] scale-[1.03] group-hover:scale-[1.07] group-active:scale-[1.07]'
                                : 'scale-100 group-hover:scale-[1.04] group-active:scale-[1.04]'
                        }`}
                    />
                    {photoCount > 1 && !isSold && (
                        <div className="absolute bottom-1 left-1 sm:bottom-1.5 sm:left-1.5 flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md bg-black/80 text-[11px] sm:text-xs font-medium text-zinc-200 tabular-nums">
                            <Camera size={10} />
                            <span>{photoCount}</span>
                        </div>
                    )}
                    {isSold && (
                        <div className="absolute inset-0 rounded-xl bg-black/55 flex items-center justify-center">
                            <span className="text-[11px] sm:text-xs font-semibold text-zinc-100 bg-zinc-950/90 border border-white/15 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg">
                                Продано
                            </span>
                        </div>
                    )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                    <div className="flex-1 min-w-0 space-y-1 sm:space-y-1.5">
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                            {isNew && (
                                <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-[11px] sm:text-xs font-semibold text-emerald-300">
                                    Новое
                                </span>
                            )}
                            <h3 className="text-sm sm:text-base font-semibold text-white group-hover:text-zinc-100 transition truncate">
                                {product.title}
                            </h3>
                        </div>

                        <p className="text-xs text-zinc-400 line-clamp-1 sm:line-clamp-2 leading-relaxed">
                            {product.description || 'Описание отсутствует'}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 text-[11px] sm:text-xs text-zinc-400 pt-0.5">
                            <span className="flex items-center gap-1">
                                <MapPin size={11} className="text-zinc-500" />
                                {product.city}
                            </span>
                            <button
                                type="button"
                                onClick={handleSellerBadgeClick}
                                className="flex items-center gap-1 hover:text-white transition cursor-pointer"
                            >
                                <User size={11} className="text-zinc-500" />
                                <span>@{product.sellerNickName || 'seller'}</span>
                            </button>
                            {relTime && (
                                <span className="hidden sm:flex items-center gap-1 text-zinc-500">
                                    <Clock size={12} />
                                    {relTime}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:self-stretch py-0.5 flex-shrink-0 gap-2">
                        <div className="text-sm sm:text-lg font-bold text-white whitespace-nowrap tabular-nums">
                            {formatPrice(product.price)}
                        </div>

                        <div className="flex items-center gap-1.5">
                        {onToggleCompare && !isSold && (
                            <button
                                type="button"
                                onClick={handleCompareClick}
                                title={isCompared ? 'Убрать из сравнения' : 'Сравнить'}
                                className={`btn-graphite p-2 rounded-xl border cursor-pointer ${
                                    isCompared
                                        ? 'border-zinc-400 bg-zinc-700/60 text-white'
                                        : 'border-white/[0.08] bg-[#111114] text-zinc-400 hover:text-white hover:border-zinc-600'
                                }`}
                            >
                                <Scale size={15} className="transition-transform duration-200 hover:rotate-12 active:rotate-12" />
                            </button>
                        )}

                        {(!isSold || favorited) && (
                            <button
                                type="button"
                                onClick={handleToggleFavorite}
                                title={favorited ? 'Убрать из избранного' : 'В избранное'}
                                className={`btn-graphite p-2 rounded-xl border cursor-pointer ${
                                    favorited
                                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                                        : 'border-white/[0.08] bg-[#111114] text-zinc-400 hover:text-white hover:border-zinc-600'
                                }`}
                            >
                                <Heart size={15} className={favorited ? 'fill-rose-400 animate-heart-pop' : ''} />
                            </button>
                        )}

                        {!isSold && !isOwner && (
                            <button
                                type="button"
                                onClick={handleQuickCart}
                                title={inCart ? 'Перейти в корзину' : 'В корзину'}
                                className={`btn-graphite p-2 rounded-xl border cursor-pointer ${
                                    inCart
                                        ? 'border-emerald-400/70 bg-zinc-950/90 text-emerald-300 shadow-md'
                                        : 'border-white/80 bg-gradient-to-b from-white to-zinc-200 text-zinc-950 hover:brightness-105'
                                }`}
                            >
                                {inCart ? <Check size={15} /> : <ShoppingBag size={15} />}
                            </button>
                        )}
                    </div>
                </div>
                </div>
            </div>
        );
    }

    return (
        <div
            onClick={onClick}
            className="group relative flex flex-col justify-between border border-white/[0.07] bg-[#141418] hover:bg-[#19191f] hover:border-zinc-600/75 rounded-xl sm:rounded-2xl overflow-hidden p-2.5 sm:p-3 transition-[background-color,border-color,box-shadow,transform] duration-200 active:scale-[0.985] touch-manipulation cursor-pointer shadow-sm hover:shadow-xl hover:shadow-black/40"
        >
            <div className="aspect-square w-full rounded-lg sm:rounded-xl overflow-hidden bg-[#121216] mb-2 sm:mb-3 relative transform-gpu">
                <SmartImage
                    key={photo}
                    src={photo}
                    alt={product.title}
                    className={`w-full h-full object-cover ${
                        isSold
                            ? 'blur-[2px] scale-[1.03] group-hover:scale-[1.07] group-active:scale-[1.07]'
                            : 'scale-100 group-hover:scale-[1.04] group-active:scale-[1.04]'
                    }`}
                />

                {isNew && (
                    <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 z-10">
                        <span className="px-1.5 sm:px-2 py-0.5 rounded-md sm:rounded-lg bg-emerald-500 text-zinc-950 text-[11px] sm:text-xs font-bold shadow">
                            Новое
                        </span>
                    </div>
                )}

                <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 flex items-center gap-1 sm:gap-1.5 z-10">
                    {onToggleCompare && !isSold && (
                        <button
                            type="button"
                            onClick={handleCompareClick}
                            title={isCompared ? 'Убрать из сравнения' : 'Сравнить'}
                            className={`btn-graphite w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl flex items-center justify-center backdrop-blur-md border cursor-pointer ${
                                isCompared
                                    ? 'bg-zinc-200 border-white text-zinc-950 opacity-100'
                                    : 'bg-black/70 border-white/15 text-zinc-200 hover:text-white hover:bg-black/85 opacity-90 sm:opacity-0 sm:group-hover:opacity-100'
                            }`}
                        >
                            <Scale size={13} className="transition-transform duration-200 hover:rotate-12 active:rotate-12" />
                        </button>
                    )}

                    {(!isSold || favorited) && (
                        <button
                            type="button"
                            onClick={handleToggleFavorite}
                            title={favorited ? 'Убрать из избранного' : 'В избранное'}
                            className={`btn-graphite w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl flex items-center justify-center backdrop-blur-md border cursor-pointer ${
                                favorited
                                    ? 'bg-zinc-950/85 border-rose-500/60 text-rose-400 opacity-100 shadow'
                                    : 'bg-black/70 border-white/15 text-zinc-200 hover:text-white hover:bg-black/85 opacity-90 sm:opacity-0 sm:group-hover:opacity-100'
                            }`}
                        >
                            <Heart size={14} className={favorited ? 'fill-rose-400 animate-heart-pop' : ''} />
                        </button>
                    )}
                </div>

                {photoCount > 1 && !isSold && (
                    <div className="absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md sm:rounded-lg bg-black/80 border border-white/15 text-[11px] sm:text-xs font-medium text-zinc-100 tabular-nums shadow">
                        <Camera size={11} />
                        <span>{photoCount}</span>
                    </div>
                )}

                {!isSold && !isOwner && (
                    <button
                        type="button"
                        onClick={handleQuickCart}
                        title={inCart ? 'Перейти в корзину' : 'Добавить в корзину'}
                        className={`btn-graphite absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg sm:rounded-xl flex items-center gap-1.5 text-xs font-semibold border cursor-pointer shadow-lg ${
                            inCart
                                ? 'bg-zinc-950/90 border-emerald-400/75 text-emerald-300 opacity-100'
                                : 'bg-gradient-to-b from-white to-zinc-200 border-white text-zinc-950 hover:brightness-105 opacity-100 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0'
                        }`}
                    >
                        {inCart ? <Check size={13} /> : <ShoppingBag size={13} />}
                        <span className="hidden sm:inline">{inCart ? 'В корзине' : 'В корзину'}</span>
                    </button>
                )}

                {isSold && (
                    <div className="absolute inset-0 rounded-lg sm:rounded-xl bg-black/55 flex items-center justify-center">
                        <span className="text-xs font-semibold text-zinc-100 bg-zinc-950/90 border border-white/15 px-2.5 sm:px-3 py-1 rounded-lg shadow">
                            Продано
                        </span>
                    </div>
                )}
            </div>

            <div className="space-y-1 sm:space-y-1.5">
                <div className="text-sm sm:text-base font-extrabold text-white tracking-tight tabular-nums leading-tight">
                    {formatPrice(product.price)}
                </div>

                <h3 className="text-xs sm:text-sm font-medium text-zinc-200 group-hover:text-white truncate leading-snug">
                    {product.title}
                </h3>

                <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-zinc-400 pt-0.5 sm:pt-1">
                    <div className="flex items-center gap-1 min-w-0">
                        <MapPin size={12} className="text-zinc-500 flex-shrink-0" />
                        <span className="truncate">{product.city}</span>
                    </div>
                    {relTime && (
                        <span className="text-zinc-500 whitespace-nowrap flex-shrink-0">
                            {relTime}
                        </span>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleSellerBadgeClick}
                    className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition cursor-pointer w-full pt-1 border-t border-white/[0.05]"
                    title="Профиль продавца"
                >
                    <User size={12} className="text-zinc-500 flex-shrink-0" />
                    <span className="truncate">@{product.sellerNickName || 'seller'}</span>
                </button>
            </div>
        </div>
    );
}
