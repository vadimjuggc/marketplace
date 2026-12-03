import { MapPin, User, Heart, ShoppingBag, Check, Camera, Clock, Scale } from 'lucide-react';
import { imageApi } from '../api/endpoints';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../hooks/useToast';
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
            toast.info('Товар уже в корзине', 2000);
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
                className="group relative flex items-center gap-4 border border-white/[0.07] bg-gradient-to-b from-[#17171c]/85 to-[#0f0f12]/95 hover:from-[#1d1d23] hover:to-[#131317] hover:border-zinc-600/70 rounded-2xl p-3.5 transition duration-200 cursor-pointer"
            >
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-black flex-shrink-0">
                    <img
                        src={photo}
                        alt={product.title}
                        onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = NO_PHOTO;
                        }}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition duration-300"
                    />
                    {photoCount > 1 && (
                        <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-sm text-xs font-medium text-zinc-200 tabular-nums">
                            <Camera size={11} />
                            <span>{photoCount}</span>
                        </div>
                    )}
                    {isSold && (
                        <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px] flex items-center justify-center">
                            <span className="text-xs font-medium text-zinc-200 bg-zinc-900/90 border border-white/15 px-2.5 py-0.5 rounded-md">
                                Продано
                            </span>
                        </div>
                    )}
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                        {isNew && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-xs font-semibold text-emerald-300">
                                Новое
                            </span>
                        )}
                        {isOwner && (
                            <span className="px-2 py-0.5 rounded-md bg-zinc-800 border border-white/15 text-xs font-medium text-zinc-200">
                                Ваше
                            </span>
                        )}
                        <h3 className="text-sm sm:text-base font-semibold text-white group-hover:text-zinc-100 transition truncate">
                            {product.title}
                        </h3>
                    </div>

                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                        {product.description || 'Описание отсутствует'}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 pt-0.5">
                        <span className="flex items-center gap-1">
                            <MapPin size={12} className="text-zinc-500" />
                            {product.city}
                        </span>
                        <button
                            type="button"
                            onClick={handleSellerBadgeClick}
                            className="flex items-center gap-1 hover:text-white transition cursor-pointer"
                        >
                            <User size={12} className="text-zinc-500" />
                            <span>@{product.sellerNickName || 'seller'}</span>
                        </button>
                        {relTime && (
                            <span className="flex items-center gap-1 text-zinc-500">
                                <Clock size={12} />
                                {relTime}
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex flex-col items-end justify-between self-stretch py-0.5 flex-shrink-0 gap-2">
                    <div className="text-base sm:text-lg font-bold text-white whitespace-nowrap tabular-nums">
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
                                <Scale size={15} className="transition-transform duration-200 hover:rotate-12" />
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
                                title={inCart ? 'Уже в корзине' : 'В корзину'}
                                className={`btn-graphite p-2 rounded-xl border cursor-pointer ${
                                    inCart
                                        ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                                        : 'border-white/80 bg-gradient-to-b from-white to-zinc-200 text-zinc-950 hover:brightness-105'
                                }`}
                            >
                                {inCart ? <Check size={15} /> : <ShoppingBag size={15} />}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            onClick={onClick}
            className="group relative flex flex-col justify-between border border-white/[0.07] bg-gradient-to-b from-[#17171c]/85 to-[#0e0e11]/95 hover:from-[#1d1d23] hover:to-[#131317] hover:border-zinc-600/75 rounded-2xl overflow-hidden p-3 transition duration-200 cursor-pointer shadow-sm hover:shadow-xl hover:shadow-black/40"
        >
            <div className="aspect-square w-full rounded-xl overflow-hidden bg-[#08080a] mb-3 relative">
                <img
                    src={photo}
                    alt={product.title}
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = NO_PHOTO;
                    }}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition duration-300 ease-out"
                />

                {/* Top-left badges */}
                <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    {isNew && (
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold shadow">
                            Новое
                        </span>
                    )}
                    {isOwner && (
                        <span className="px-2 py-0.5 rounded-lg bg-zinc-900/90 border border-white/15 text-zinc-100 text-xs font-medium backdrop-blur-sm">
                            Ваш лот
                        </span>
                    )}
                </div>

                {/* Top-right action buttons */}
                <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
                    {onToggleCompare && !isSold && (
                        <button
                            type="button"
                            onClick={handleCompareClick}
                            title={isCompared ? 'Убрать из сравнения' : 'Сравнить'}
                            className={`btn-graphite w-8 h-8 rounded-xl flex items-center justify-center backdrop-blur-md border cursor-pointer ${
                                isCompared
                                    ? 'bg-zinc-200 border-white text-zinc-950 opacity-100'
                                    : 'bg-black/65 border-white/15 text-zinc-300 hover:text-white hover:bg-black/85 opacity-90 sm:opacity-0 sm:group-hover:opacity-100'
                            }`}
                        >
                            <Scale size={14} className="transition-transform duration-200 hover:rotate-12" />
                        </button>
                    )}

                    {(!isSold || favorited) && (
                        <button
                            type="button"
                            onClick={handleToggleFavorite}
                            title={favorited ? 'Убрать из избранного' : 'В избранное'}
                            className={`btn-graphite w-8 h-8 rounded-xl flex items-center justify-center backdrop-blur-md border cursor-pointer ${
                                favorited
                                    ? 'bg-rose-500/25 border-rose-500/45 text-rose-400 opacity-100'
                                    : 'bg-black/65 border-white/15 text-zinc-300 hover:text-white hover:bg-black/85 opacity-90 sm:opacity-0 sm:group-hover:opacity-100'
                            }`}
                        >
                            <Heart size={15} className={favorited ? 'fill-rose-400 animate-heart-pop' : ''} />
                        </button>
                    )}
                </div>

                {/* Bottom-left photo count */}
                {photoCount > 1 && !isSold && (
                    <div className="absolute bottom-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/75 border border-white/10 backdrop-blur-sm text-xs font-medium text-zinc-200 tabular-nums">
                        <Camera size={11} />
                        <span>{photoCount}</span>
                    </div>
                )}

                {/* Bottom-right Quick Add to Cart */}
                {!isSold && !isOwner && (
                    <button
                        type="button"
                        onClick={handleQuickCart}
                        title={inCart ? 'В корзине' : 'Добавить в корзину'}
                        className={`btn-graphite absolute bottom-2 right-2 h-8 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold backdrop-blur-md border cursor-pointer ${
                            inCart
                                ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 opacity-100'
                                : 'bg-gradient-to-b from-white to-zinc-200 border-white text-zinc-950 hover:brightness-105 opacity-100 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 shadow-lg'
                        }`}
                    >
                        {inCart ? <Check size={13} /> : <ShoppingBag size={13} />}
                        <span className="hidden sm:inline">{inCart ? 'В корзине' : 'В корзину'}</span>
                    </button>
                )}

                {isSold && (
                    <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px] flex items-center justify-center">
                        <span className="text-xs font-semibold text-zinc-200 bg-zinc-900/95 border border-white/15 px-3 py-1 rounded-lg">
                            Продано
                        </span>
                    </div>
                )}
            </div>

            <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-white truncate">
                        {product.title}
                    </h3>
                    <span className="text-sm font-bold text-white whitespace-nowrap tabular-nums">
                        {formatPrice(product.price)}
                    </span>
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-400 pt-0.5 gap-2">
                    <div className="flex items-center gap-1 truncate">
                        <MapPin size={12} className="text-zinc-500 flex-shrink-0" />
                        <span className="truncate">{product.city}</span>
                        {relTime && (
                            <span className="text-zinc-500 hidden sm:inline">· {relTime}</span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={handleSellerBadgeClick}
                        className="flex items-center gap-1 flex-shrink-0 hover:text-white transition cursor-pointer max-w-[48%]"
                        title="Профиль продавца"
                    >
                        <User size={12} className="text-zinc-500 flex-shrink-0" />
                        <span className="truncate">@{product.sellerNickName || 'seller'}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
