import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
    ZoomIn,
    ZoomOut,
    RotateCcw,
    Pencil,
} from 'lucide-react';
import { imageApi, orderApi } from '../api/endpoints';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../hooks/useToast';
import { useModalAnimation } from '../hooks/useModalAnimation';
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
    onOpenCart,
    onSellerClick,
    onSelectProduct,
    onEditProduct,
    isEditing,
}) {
    const { user, isAuthenticated } = useAuth();
    const { addToCart, isInCart } = useCart();
    const { isFavorite, toggleFavorite } = useFavorites();
    const { toast } = useToast();

    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0, moved: false });
    const touchStartXRef = useRef(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const resetZoom = useCallback(() => {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setIsDragging(false);
    }, []);

    const { shouldRender, isVisible, handleClose } = useModalAnimation(isOpen, onClose, 260);
    const {
        shouldRender: showLightbox,
        isVisible: lightboxVisible,
        handleClose: closeLightbox,
    } = useModalAnimation(
        lightboxOpen,
        useCallback(() => {
            resetZoom();
            setLightboxOpen(false);
        }, [resetZoom]),
        240,
    );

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

    const openLightbox = useCallback(() => {
        resetZoom();
        setLightboxOpen(true);
    }, [resetZoom]);

    const selectImageIndex = useCallback(
        (idx) => {
            resetZoom();
            setActiveImageIndex(idx);
        },
        [resetZoom]
    );

    const handlePrevImage = useCallback(
        (e) => {
            if (e) e.stopPropagation();
            if (images.length <= 1) return;
            resetZoom();
            setActiveImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
        },
        [images.length, resetZoom]
    );

    const handleNextImage = useCallback(
        (e) => {
            if (e) e.stopPropagation();
            if (images.length <= 1) return;
            resetZoom();
            setActiveImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
        },
        [images.length, resetZoom]
    );

    useEffect(() => {
        if (!isOpen || isEditing) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (lightboxOpen) {
                    closeLightbox();
                } else {
                    handleClose();
                }
            }
            if (images.length > 1) {
                if (e.key === 'ArrowLeft') handlePrevImage();
                if (e.key === 'ArrowRight') handleNextImage();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isEditing, lightboxOpen, images.length, handlePrevImage, handleNextImage, closeLightbox, handleClose]);

    if (!shouldRender || !product) return null;

    const isOwner = isOwnProduct(product, user);
    const activeImageId = images[activeImageIndex] || images[0];
    const mainImageUrl = activeImageId ? imageApi.getUrl(activeImageId) : NO_PHOTO;
    const isSold = isProductSold(product);
    const alreadyInCart = isInCart(product.id);
    const favorited = isFavorite(product.id);

    const handleSellerClick = () => {
        if (product.sellerNickName && onSellerClick) {
            handleClose(() => onSellerClick(product.sellerNickName));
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
        if (alreadyInCart) {
            handleClose(() => onOpenCart && onOpenCart());
            return;
        }
        const res = addToCart(product);
        if (res?.ok && !res.alreadyInCart) {
            toast.success(`«${product.title}» добавлен в корзину`);
        }
    };

    const handleBuy = async () => {
        if (!isAuthenticated) {
            handleClose(() => onOpenAuth());
            return;
        }

        setLoading(true);
        setError('');

        try {
            await orderApi.create(product.id);
            toast.success(`Вы купили «${product.title}»!`);
            onPurchased([product.id]);
            handleClose();
        } catch (err) {
            setError(extractErrorMessage(err, 'Не удалось оформить заказ'));
        } finally {
            setLoading(false);
        }
    };

    const handleZoomStep = (delta) => {
        setZoom((prev) => {
            const next = Math.min(4, Math.max(1, Number((prev + delta).toFixed(2))));
            if (next <= 1) {
                setPan({ x: 0, y: 0 });
            }
            return next;
        });
    };

    const handleWheelZoom = (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.3 : -0.3;
        handleZoomStep(delta);
    };

    const handlePointerDown = (e) => {
        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            panX: pan.x,
            panY: pan.y,
            moved: false,
        };
        if (zoom > 1) {
            setIsDragging(true);
        }
    };

    const handlePointerMove = (e) => {
        if (!isDragging || zoom <= 1) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            dragStartRef.current.moved = true;
        }
        setPan({
            x: dragStartRef.current.panX + dx,
            y: dragStartRef.current.panY + dy,
        });
    };

    const handlePointerUp = () => {
        if (isDragging) {
            setIsDragging(false);
        }
    };

    const handleLightboxImageClick = () => {
        if (dragStartRef.current.moved) return;
        if (zoom > 1) {
            resetZoom();
        } else {
            setZoom(2.2);
        }
    };

    return (
        <>
            <div
                inert={isEditing ? '' : undefined}
                onClick={() => handleClose()}
                className={`fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 transition-opacity duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
            >
                <div className="fixed inset-x-0 -top-28 -bottom-28 bg-black/80 backdrop-blur-sm" />
                <div
                    onClick={(e) => e.stopPropagation()}
                    className={`relative z-10 w-full max-w-4xl border border-white/[0.1] bg-gradient-to-b from-[#151519] to-[#0b0b0d] rounded-2xl overflow-y-auto md:overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[92dvh] overscroll-contain transform-gpu will-change-transform transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
                    }`}
                >
                    <button
                        type="button"
                        onClick={() => handleClose()}
                        className="md:hidden btn-graphite absolute top-3 right-3 z-30 w-9 h-9 rounded-xl bg-black/75 border border-white/15 text-zinc-200 hover:text-white flex items-center justify-center backdrop-blur-md cursor-pointer"
                        title="Закрыть"
                    >
                        <X size={18} />
                    </button>

                    <div className="md:w-[52%] bg-[#09090c] flex flex-col justify-between p-3 sm:p-4 border-b md:border-b-0 md:border-r border-white/[0.07] flex-shrink-0">
                        <div
                            onTouchStart={(e) => {
                                if (images.length <= 1) return;
                                touchStartXRef.current = e.touches[0].clientX;
                            }}
                            onTouchEnd={(e) => {
                                if (images.length <= 1 || touchStartXRef.current === null) return;
                                const diff = touchStartXRef.current - e.changedTouches[0].clientX;
                                touchStartXRef.current = null;
                                if (Math.abs(diff) > 40) {
                                    if (diff > 0) {
                                        handleNextImage();
                                    } else {
                                        handlePrevImage();
                                    }
                                }
                            }}
                            className="relative group/gallery w-full flex-1 flex items-center justify-center overflow-hidden rounded-xl bg-[#0e0e12] h-72 sm:h-80 md:h-auto md:min-h-[420px] max-h-[480px] touch-pan-y"
                        >
                            {activeImageId && (
                                <img
                                    src={mainImageUrl}
                                    alt=""
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-2xl opacity-20 scale-110 select-none"
                                />
                            )}

                            <SmartImage
                                key={mainImageUrl}
                                src={mainImageUrl}
                                alt={product.title}
                                wrapperClassName="bg-transparent z-10 p-2"
                                onClick={() => activeImageId && openLightbox()}
                                className={`animate-photo-in max-w-full max-h-full object-contain rounded-lg select-none shadow-2xl ${
                                    activeImageId ? 'cursor-zoom-in' : ''
                                }`}
                            />

                            {activeImageId && (
                                <button
                                    type="button"
                                    onClick={openLightbox}
                                    title="Приблизить фото"
                                    className="btn-graphite z-20 absolute top-2.5 left-2.5 md:left-auto md:right-2.5 w-9 h-9 rounded-xl bg-black/70 border border-white/15 text-zinc-200 hover:text-white hover:bg-black/90 flex items-center justify-center backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover/gallery:opacity-100 transition-all duration-200 cursor-pointer"
                                >
                                    <Maximize2 size={15} />
                                </button>
                            )}

                            {images.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handlePrevImage}
                                        className="group/arrow z-20 absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 border border-white/20 text-zinc-100 hover:text-white hover:bg-black/90 hover:border-white/35 hover:scale-105 active:scale-90 transition-all duration-200 flex items-center justify-center backdrop-blur-md opacity-90 sm:opacity-0 sm:-translate-x-1.5 sm:group-hover/gallery:opacity-100 sm:group-hover/gallery:translate-x-0 cursor-pointer shadow-lg"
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
                                        className="group/arrow z-20 absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 border border-white/20 text-zinc-100 hover:text-white hover:bg-black/90 hover:border-white/35 hover:scale-105 active:scale-90 transition-all duration-200 flex items-center justify-center backdrop-blur-md opacity-90 sm:opacity-0 sm:translate-x-1.5 sm:group-hover/gallery:opacity-100 sm:group-hover/gallery:translate-x-0 cursor-pointer shadow-lg"
                                        title="Следующее фото"
                                    >
                                        <ChevronRight
                                            size={18}
                                            className="transition-transform duration-200 group-hover/arrow:translate-x-0.5"
                                        />
                                    </button>

                                    <div className="z-20 absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-lg bg-black/75 border border-white/15 text-xs font-medium text-zinc-100 tabular-nums backdrop-blur-md">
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
                                        onClick={() => selectImageIndex(index)}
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

                    <div className="md:w-[48%] p-4 sm:p-6 flex flex-col justify-between md:overflow-y-auto">
                        <div>
                            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07] gap-3">
                                <span className="text-xl sm:text-2xl font-black text-white tabular-nums">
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
                                        onClick={() => handleClose()}
                                        className="hidden md:inline-flex btn-graphite p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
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

                                {!isSold && !isOwner && (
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
                                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                                            {similarProducts.slice(0, 3).map((sim) => {
                                                const simPhoto = sim.previewImageId
                                                    ? imageApi.getUrl(sim.previewImageId)
                                                    : NO_PHOTO;
                                                return (
                                                    <div
                                                        key={sim.id}
                                                        onClick={() => onSelectProduct && onSelectProduct(sim)}
                                                        className="group rounded-xl border border-white/[0.07] bg-[#16161b] hover:border-zinc-500 p-1 sm:p-1.5 transition-[border-color,transform] duration-200 active:scale-[0.97] touch-manipulation cursor-pointer"
                                                    >
                                                        <div className="aspect-square rounded-lg overflow-hidden bg-[#101014] mb-1 sm:mb-1.5 transform-gpu">
                                                            <SmartImage
                                                                src={simPhoto}
                                                                alt={sim.title}
                                                                className="w-full h-full object-cover scale-100 group-hover:scale-105 group-active:scale-105"
                                                            />
                                                        </div>
                                                        <p className="text-[11px] sm:text-xs text-zinc-200 truncate font-medium">
                                                            {sim.title}
                                                        </p>
                                                        <p className="text-[11px] sm:text-xs font-bold text-white tabular-nums">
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

                        <div className="mt-5 sm:mt-6 pt-3.5 sm:pt-4 pb-2 sm:pb-0 border-t border-white/[0.07] space-y-2">
                            {isSold ? (
                                <div className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-zinc-300 font-medium text-sm">
                                    <CheckCircle size={16} className="text-emerald-400" />
                                    Товар уже продан
                                </div>
                            ) : isOwner ? (
                                <button
                                    type="button"
                                    onClick={() => onEditProduct(product)}
                                    className="btn-graphite w-full py-3 rounded-xl border border-white/10 bg-gradient-to-b from-[#1e1e24] to-[#131317] text-white hover:border-zinc-500 font-semibold flex items-center justify-center gap-2 text-sm cursor-pointer"
                                >
                                    <Pencil size={16} />
                                    Редактировать объявление
                                </button>
                            ) : (
                                <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={handleAddToCart}
                                        title={alreadyInCart ? 'Перейти в корзину' : undefined}
                                        className={`btn-graphite w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2 text-sm cursor-pointer ${
                                            alreadyInCart
                                                ? 'bg-zinc-950/90 border border-emerald-400/70 text-emerald-300 hover:border-emerald-300'
                                                : 'border border-white/10 bg-gradient-to-b from-[#1e1e24] to-[#131317] text-white hover:border-zinc-500'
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

            {showLightbox && activeImageId && (
                <div
                    onClick={() => closeLightbox()}
                    className={`fixed inset-0 z-[75] flex flex-col justify-between p-2.5 sm:p-4 select-none transition-opacity duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        lightboxVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                >
                    <div className="fixed inset-x-0 -top-28 -bottom-28 bg-black/95 backdrop-blur-md" />
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative flex items-center justify-between gap-2 sm:gap-3 z-20"
                    >
                        <div className="text-[11px] sm:text-xs font-medium text-zinc-300 tabular-nums px-2.5 sm:px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-white/10 whitespace-nowrap">
                            {images.length > 1 ? `${activeImageIndex + 1} / ${images.length}` : 'Фото'}
                        </div>

                        <div className="flex items-center gap-0.5 sm:gap-1.5 bg-zinc-900/90 border border-white/15 rounded-xl p-1">
                            <button
                                type="button"
                                onClick={() => handleZoomStep(-0.5)}
                                disabled={zoom <= 1}
                                title="Уменьшить"
                                className="p-1.5 sm:p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 disabled:opacity-35 transition cursor-pointer disabled:cursor-default"
                            >
                                <ZoomOut size={16} />
                            </button>

                            <button
                                type="button"
                                onClick={() => (zoom > 1 ? resetZoom() : setZoom(2.2))}
                                title="Сбросить или приблизить"
                                className="px-1.5 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition cursor-pointer tabular-nums min-w-[44px] sm:min-w-[54px]"
                            >
                                {Math.round(zoom * 100)}%
                            </button>

                            <button
                                type="button"
                                onClick={() => handleZoomStep(0.5)}
                                disabled={zoom >= 4}
                                title="Приблизить"
                                className="p-1.5 sm:p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 disabled:opacity-35 transition cursor-pointer disabled:cursor-default"
                            >
                                <ZoomIn size={16} />
                            </button>

                            {zoom > 1 && (
                                <button
                                    type="button"
                                    onClick={resetZoom}
                                    title="Сбросить масштаб"
                                    className="p-1.5 sm:p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                                >
                                    <RotateCcw size={15} />
                                </button>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={closeLightbox}
                            className="btn-graphite p-2 sm:p-2.5 rounded-xl bg-zinc-900 border border-white/15 text-zinc-300 hover:text-white cursor-pointer"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <div
                        onClick={(e) => e.stopPropagation()}
                        onWheel={handleWheelZoom}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerLeave={handlePointerUp}
                        className="relative flex-1 w-full flex items-center justify-center overflow-hidden my-2 touch-none"
                    >
                        <img
                            key={mainImageUrl}
                            src={mainImageUrl}
                            alt={product.title}
                            draggable={false}
                            onClick={handleLightboxImageClick}
                            style={{
                                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                            }}
                            className={`max-h-[78vh] max-w-full object-contain rounded-xl select-none ${
                                isDragging
                                    ? 'transition-none cursor-grabbing'
                                    : zoom > 1
                                        ? 'transition-transform duration-150 cursor-grab'
                                        : 'animate-photo-in transition-transform duration-200 cursor-zoom-in'
                            }`}
                        />

                        {images.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={handlePrevImage}
                                    className="group/arrow z-20 absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-zinc-900/90 border border-white/25 text-white hover:bg-zinc-800 hover:scale-105 active:scale-90 transition-all duration-200 flex items-center justify-center cursor-pointer"
                                >
                                    <ChevronLeft
                                        size={22}
                                        className="transition-transform duration-200 group-hover/arrow:-translate-x-0.5"
                                    />
                                </button>
                                <button
                                    type="button"
                                    onClick={handleNextImage}
                                    className="group/arrow z-20 absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-zinc-900/90 border border-white/25 text-white hover:bg-zinc-800 hover:scale-105 active:scale-90 transition-all duration-200 flex items-center justify-center cursor-pointer"
                                >
                                    <ChevronRight
                                        size={22}
                                        className="transition-transform duration-200 group-hover/arrow:translate-x-0.5"
                                    />
                                </button>
                            </>
                        )}
                    </div>

                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex flex-col items-center gap-2 z-20"
                    >
                        {images.length > 1 && (
                            <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1">
                                {images.map((id, idx) => (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => selectImageIndex(idx)}
                                        className={`w-11 h-11 sm:w-14 sm:h-14 rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer flex-shrink-0 ${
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
                        <div className="text-[11px] sm:text-xs text-zinc-500 text-center">
                            {zoom > 1
                                ? 'Перетаскивайте фото мышкой · Нажмите для сброса'
                                : 'Нажмите на фото или прокрутите колесо мыши для приближения'}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
