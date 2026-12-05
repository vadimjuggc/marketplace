import { useState, useEffect, useCallback, useMemo } from 'react';
import {
    X,
    MapPin,
    User,
    CheckCircle,
    ChevronLeft,
    ChevronRight,
    ShoppingBag,
    Check,
    Heart,
    Share2,
    Maximize2,
    Clock,
    ShieldCheck,
    Scale,
} from 'lucide-react';
import { imageApi, orderApi } from '../api/endpoints';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../hooks/useToast';
import SmartImage from './SmartImage';
import {
    NO_PHOTO,
    formatPrice,
    formatRelativeDate,
    formatFullDate,
    isOwnProduct,
    isProductSold,
    extractErrorMessage,
} from '../utils/formatters';

export default function ProductDetailModal({
    product,
    similarProducts = [],
    isOpen,
    isCompared = false,
    onToggleCompare,
    onClose,
    onPurchased,
    onOpenAuth,
    onSellerClick,
    onSelectProduct,
}) {
    const { user, isAuthenticated } = useAuth();
    const { addToCart, isInCart } = useCart();
    const { isFavorite, toggleFavorite } = useFavorites();
    const { toast } = useToast();

    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const images = useMemo(
        () =>
            product?.imageIds && product.imageIds.length > 0
                ? product.imageIds
                : product?.previewImageId
                    ? [product.previewImageId]
                    : [],
        [product]
    );

    useEffect(() => {
        if (!isOpen || images.length <= 1) return;
        images.forEach((id) => {
            const preload = new Image();
            preload.src = imageApi.getUrl(id);
        });
    }, [isOpen, images]);

    const handlePrevImage = useCallback(
        (e) => {
            if (e) e.stopPropagation();
            if (images.length <= 1) return;
            setActiveImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
        },
        [images.length]
    );

    const handleNextImage = useCallback(
        (e) => {
            if (e) e.stopPropagation();
            if (images.length <= 1) return;
            setActiveImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
        },
        [images.length]
    );

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (lightboxOpen) {
                    setLightboxOpen(false);
                } else {
                    onClose();
                }
            }
            if (images.length > 1) {
                if (e.key === 'ArrowLeft') handlePrevImage();
                if (e.key === 'ArrowRight') handleNextImage();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, lightboxOpen, images.length, handlePrevImage, handleNextImage, onClose]);

    if (!isOpen || !product) return null;

    const isOwner = isOwnProduct(product, user);
    const activeImageId = images[activeImageIndex] || images[0];
    const mainImageUrl = activeImageId ? imageApi.getUrl(activeImageId) : NO_PHOTO;
    const isSold = isProductSold(product);
    const alreadyInCart = isInCart(product.id);
    const favorited = isFavorite(product.id);

    const handleSellerClick = () => {
        if (product.sellerNickName && onSellerClick) {
            onClose();
            onSellerClick(product.sellerNickName);
        }
    };

    const handleShare = async () => {
        const shareUrl = `${window.location.origin}/?product=${product.id}`;
        try {
            await navigator.clipboard.writeText(shareUrl);
            toast.success('Ссылка на товар скопирована');
        } catch {
            toast.info(`Ссылка: ${shareUrl}`);
        }
    };

    const handleToggleFavorite = () => {
        const res = toggleFavorite(product);
        if (res?.reason === 'sold') {
            toast.error('Нельзя добавить проданный товар в избранное');
            return;
        }
        if (res?.ok) {
            toast.info(res.added ? 'Сохранено в избранное' : 'Убрано из избранного', 2000);
        }
    };

    const handleAddToCart = () => {
        const res = addToCart(product);
        if (res?.ok && !res.alreadyInCart) {
            toast.success(`«${product.title}» добавлен в корзину`);
        }
    };

    const handleBuy = async () => {
        if (!isAuthenticated) {
            onClose();
            onOpenAuth();
            return;
        }

        setLoading(true);
        setError('');

        try {
            await orderApi.create(product.id);
            toast.success(`Вы купили «${product.title}»!`);
            onPurchased([product.id]);
            onClose();
        } catch (err) {
            setError(extractErrorMessage(err, 'Не удалось оформить заказ'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div
                onClick={onClose}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            >
                <div
                    onClick={(e) => e.stopPropagation()}
                    className="animate-fade-scale-in w-full max-w-4xl border border-white/[0.1] bg-gradient-to-b from-[#151519] to-[#0b0b0d] rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[92vh]"
                >
                    <div className="md:w-1/2 bg-[#08080a] flex flex-col justify-between p-4 border-b md:border-b-0 md:border-r border-white/[0.07]">
                        <div className="relative group/gallery w-full flex-1 flex items-center justify-center overflow-hidden min-h-[280px] sm:min-h-[340px] rounded-xl bg-[#101014]">
                            <SmartImage
                                key={mainImageUrl}
                                src={mainImageUrl}
                                alt={product.title}
                                onClick={() => activeImageId && setLightboxOpen(true)}
                                className={`animate-photo-in w-full h-full object-contain max-h-[400px] select-none ${
                                    activeImageId ? 'cursor-zoom-in' : ''
                                }`}
                            />

                            {activeImageId && (
                                <button
                                    type="button"
                                    onClick={() => setLightboxOpen(true)}
                                    title="Увеличить фото"
                                    className="btn-graphite absolute top-2.5 right-2.5 w-8 h-8 rounded-xl bg-black/65 border border-white/15 text-zinc-200 hover:text-white hover:bg-black/85 flex items-center justify-center backdrop-blur-md opacity-85 sm:opacity-0 sm:group-hover/gallery:opacity-100 transition-all duration-200 cursor-pointer"
                                >
                                    <Maximize2 size={15} />
                                </button>
                            )}

                            {images.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handlePrevImage}
                                        className="group/arrow absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 border border-white/20 text-zinc-100 hover:text-white hover:bg-black/90 hover:border-white/35 hover:scale-105 active:scale-90 transition-all duration-200 flex items-center justify-center backdrop-blur-md opacity-90 sm:opacity-0 sm:-translate-x-1.5 sm:group-hover/gallery:opacity-100 sm:group-hover/gallery:translate-x-0 cursor-pointer shadow-lg"
                                        title="Предыдущее фото"
                                    >
                                        <ChevronLeft
                                            size={18}
                                            className="transition-transform duration-200 group-hover/arrow:-translate-x-0.5"
                                        />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleNextImage}
                                        className="group/arrow absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 border border-white/20 text-zinc-100 hover:text-white hover:bg-black/90 hover:border-white/35 hover:scale-105 active:scale-90 transition-all duration-200 flex items-center justify-center backdrop-blur-md opacity-90 sm:opacity-0 sm:translate-x-1.5 sm:group-hover/gallery:opacity-100 sm:group-hover/gallery:translate-x-0 cursor-pointer shadow-lg"
                                        title="Следующее фото"
                                    >
                                        <ChevronRight
                                            size={18}
                                            className="transition-transform duration-200 group-hover/arrow:translate-x-0.5"
                                        />
                                    </button>

                                    <div className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-lg bg-black/75 border border-white/15 text-xs font-medium text-zinc-100 tabular-nums backdrop-blur-md">
                                        {activeImageIndex + 1} / {images.length}
                                    </div>
                                </>
                            )}
                        </div>

                        {images.length > 1 && (
                            <div className="flex gap-2 justify-center mt-3 overflow-x-auto py-1 no-scrollbar">
                                {images.map((id, index) => (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => setActiveImageIndex(index)}
                                        className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer flex-shrink-0 ${
                                            activeImageIndex === index
                                                ? 'border-white opacity-100 scale-105'
                                                : 'border-white/10 opacity-50 hover:opacity-90'
                                        }`}
                                    >
                                        <SmartImage
                                            src={imageApi.getUrl(id)}
                                            alt=""
                                            className="w-full h-full object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="md:w-1/2 p-6 flex flex-col justify-between overflow-y-auto">
                        <div>
                            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07] gap-3">
                                <span className="text-2xl font-black text-white tabular-nums">
                                    {formatPrice(product.price)}
                                </span>

                                <div className="flex items-center gap-1.5">
                                    {onToggleCompare && !isSold && (
                                        <button
                                            type="button"
                                            onClick={() => onToggleCompare(product)}
                                            title={isCompared ? 'Убрать из сравнения' : 'Добавить к сравнению'}
                                            className={`btn-graphite p-2 rounded-xl border cursor-pointer ${
                                                isCompared
                                                    ? 'border-white bg-zinc-200 text-zinc-950'
                                                    : 'border-white/[0.08] bg-[#16161b] text-zinc-400 hover:text-white hover:border-zinc-600'
                                            }`}
                                        >
                                            <Scale size={16} />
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
                                                    : 'border-white/[0.08] bg-[#16161b] text-zinc-400 hover:text-white hover:border-zinc-600'
                                            }`}
                                        >
                                            <Heart size={16} className={favorited ? 'fill-rose-400 animate-heart-pop' : ''} />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleShare}
                                        title="Поделиться ссылкой"
                                        className="btn-graphite p-2 rounded-xl border border-white/[0.08] bg-[#16161b] text-zinc-400 hover:text-white hover:border-zinc-600 cursor-pointer"
                                    >
                                        <Share2 size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="btn-graphite p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>
                            </div>

                            {error && (
                                <div className="mt-3 p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-200 text-xs">
                                    {error}
                                </div>
                            )}

                            <div className="mt-4">
                                <h3 className="text-lg font-bold text-white tracking-normal leading-snug">
                                    {product.title}
                                </h3>

                                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#18181d] border border-white/[0.07]">
                                        <MapPin size={13} className="text-zinc-400" />
                                        <span>{product.city}</span>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleSellerClick}
                                        className="btn-graphite flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#18181d] border border-white/[0.08] text-zinc-200 hover:text-white hover:border-zinc-500 cursor-pointer"
                                        title="Открыть витрину продавца"
                                    >
                                        <User size={13} className="text-zinc-400" />
                                        <span>@{product.sellerNickName || 'Продавец'}</span>
                                    </button>

                                    {product.createdAt && (
                                        <div
                                            title={formatFullDate(product.createdAt)}
                                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.06] text-zinc-400"
                                        >
                                            <Clock size={12} />
                                            <span>{formatRelativeDate(product.createdAt)}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-4 pt-4 border-t border-white/[0.07]">
                                    <div className="text-xs font-semibold text-zinc-400 mb-1.5">
                                        Описание
                                    </div>
                                    <div className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed font-normal">
                                        {product.description || 'Продавец не добавил описание к этому товару.'}
                                    </div>
                                </div>

                                {!isSold && (
                                    <div className="mt-4 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center gap-2.5 text-xs text-zinc-300">
                                        <ShieldCheck size={16} className="text-emerald-400 flex-shrink-0" />
                                        <span>
                                            После нажатия «Купить сразу» товар мгновенно резервируется за вами.
                                        </span>
                                    </div>
                                )}

                                {similarProducts.length > 0 && (
                                    <div className="mt-5 pt-4 border-t border-white/[0.07]">
                                        <div className="text-xs font-semibold text-zinc-400 mb-2.5">
                                            Похожие объявления
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            {similarProducts.slice(0, 3).map((sim) => {
                                                const simPhoto = sim.previewImageId
                                                    ? imageApi.getUrl(sim.previewImageId)
                                                    : NO_PHOTO;
                                                return (
                                                    <div
                                                        key={sim.id}
                                                        onClick={() => onSelectProduct && onSelectProduct(sim)}
                                                        className="group rounded-xl border border-white/[0.07] bg-[#16161b] hover:border-zinc-500 p-1.5 transition cursor-pointer"
                                                    >
                                                        <div className="aspect-square rounded-lg overflow-hidden bg-[#101014] mb-1.5">
                                                            <SmartImage
                                                                src={simPhoto}
                                                                alt={sim.title}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition"
                                                            />
                                                        </div>
                                                        <p className="text-xs text-zinc-200 truncate font-medium">
                                                            {sim.title}
                                                        </p>
                                                        <p className="text-xs font-bold text-white tabular-nums">
                                                            {formatPrice(sim.price)}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-6 pt-4 border-t border-white/[0.07] space-y-2">
                            {isSold ? (
                                <div className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-zinc-300 font-medium text-sm">
                                    <CheckCircle size={16} className="text-emerald-400" />
                                    Товар уже продан
                                </div>
                            ) : isOwner ? (
                                <div className="text-center py-3 rounded-xl bg-zinc-900 border border-white/[0.08] text-zinc-300 text-sm font-medium">
                                    Это ваше объявление
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={handleAddToCart}
                                        disabled={alreadyInCart}
                                        className={`btn-graphite w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2 text-sm ${
                                            alreadyInCart
                                                ? 'bg-zinc-950/90 border border-emerald-400/70 text-emerald-300 cursor-default'
                                                : 'border border-white/10 bg-gradient-to-b from-[#1e1e24] to-[#131317] text-white hover:border-zinc-500 cursor-pointer'
                                        }`}
                                    >
                                        {alreadyInCart ? (
                                            <>
                                                <Check size={16} />
                                                <span>В корзине</span>
                                            </>
                                        ) : (
                                            <>
                                                <ShoppingBag size={16} />
                                                <span>В корзину</span>
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleBuy}
                                        disabled={loading}
                                        className="btn-sheen w-full py-3 rounded-xl bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 font-semibold hover:brightness-105 disabled:opacity-50 cursor-pointer text-sm shadow-[0_2px_18px_rgba(255,255,255,0.12)]"
                                    >
                                        {loading ? 'Оформление...' : 'Купить сразу'}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {lightboxOpen && activeImageId && (
                <div
                    onClick={() => setLightboxOpen(false)}
                    className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4"
                >
                    <button
                        type="button"
                        onClick={() => setLightboxOpen(false)}
                        className="btn-graphite absolute top-4 right-4 p-2.5 rounded-xl bg-zinc-900 border border-white/15 text-zinc-300 hover:text-white cursor-pointer"
                    >
                        <X size={20} />
                    </button>

                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-w-5xl w-full flex items-center justify-center"
                    >
                        <img
                            key={mainImageUrl}
                            src={mainImageUrl}
                            alt={product.title}
                            className="animate-photo-in max-h-[82vh] max-w-full object-contain rounded-xl select-none"
                        />

                        {images.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={handlePrevImage}
                                    className="group/arrow absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-zinc-900/90 border border-white/25 text-white hover:bg-zinc-800 hover:scale-105 active:scale-90 transition-all duration-200 flex items-center justify-center cursor-pointer"
                                >
                                    <ChevronLeft
                                        size={22}
                                        className="transition-transform duration-200 group-hover/arrow:-translate-x-0.5"
                                    />
                                </button>
                                <button
                                    type="button"
                                    onClick={handleNextImage}
                                    className="group/arrow absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-zinc-900/90 border border-white/25 text-white hover:bg-zinc-800 hover:scale-105 active:scale-90 transition-all duration-200 flex items-center justify-center cursor-pointer"
                                >
                                    <ChevronRight
                                        size={22}
                                        className="transition-transform duration-200 group-hover/arrow:translate-x-0.5"
                                    />
                                </button>
                            </>
                        )}
                    </div>

                    {images.length > 1 && (
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="mt-4 flex items-center gap-2 overflow-x-auto max-w-full py-1"
                        >
                            {images.map((id, idx) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setActiveImageIndex(idx)}
                                    className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer flex-shrink-0 ${
                                        activeImageIndex === idx
                                            ? 'border-white opacity-100 scale-105'
                                            : 'border-white/15 opacity-50 hover:opacity-90'
                                    }`}
                                >
                                    <SmartImage
                                        src={imageApi.getUrl(id)}
                                        alt=""
                                        className="w-full h-full object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
