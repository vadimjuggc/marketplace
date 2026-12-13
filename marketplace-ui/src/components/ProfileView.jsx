import { useState, useEffect, useMemo, useRef } from 'react';
import {
    ArrowLeft,
    Package,
    ShoppingBag,
    Trash2,
    MapPin,
    User,
    Plus,
    Heart,
    TrendingUp,
    CheckCircle2,
    RefreshCw,
    Pencil,
} from 'lucide-react';
import { productApi, orderApi, imageApi } from '../api/endpoints';
import { useAuth } from '../hooks/useAuth';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../hooks/useToast';
import ConfirmModal from './ConfirmModal';
import SmartImage from './SmartImage';
import {
    NO_PHOTO,
    ORDER_STATUS_META,
    formatPrice,
    formatFullDate,
    isProductSold,
    extractErrorMessage,
} from '../utils/formatters';

export default function ProfileView({
    initialTab = 'products',
    onBack,
    onSelectProduct,
    onProductDeleted,
    onOpenCreate,
    onEditProduct,
    productsRevision,
}) {
    const { user } = useAuth();
    const { favorites, removeFavorite } = useFavorites();
    const { toast } = useToast();

    const [activeTab, setActiveTab] = useState(initialTab);
    const [productFilter, setProductFilter] = useState('all');
    const [myProducts, setMyProducts] = useState([]);
    const [myOrders, setMyOrders] = useState([]);
    const [orderProducts, setOrderProducts] = useState({});
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [entered, setEntered] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const closeTimerRef = useRef(null);

    useEffect(() => {
        let id2 = 0;
        const id1 = requestAnimationFrame(() => {
            id2 = requestAnimationFrame(() => setEntered(true));
        });
        return () => {
            cancelAnimationFrame(id1);
            cancelAnimationFrame(id2);
            if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current);
            }
        };
    }, []);

    const handleBack = () => {
        if (isClosing) return;
        setIsClosing(true);
        closeTimerRef.current = setTimeout(() => {
            setIsClosing(false);
            onBack();
        }, 240);
    };

    const hydrateOrderProducts = async (ordersList, isCancelled) => {
        const ids = [...new Set(ordersList.map((o) => o.productId).filter(Boolean))];
        if (ids.length === 0) return;

        const results = await Promise.allSettled(ids.map((id) => productApi.getById(id)));
        if (isCancelled?.()) return;

        const map = {};
        results.forEach((res) => {
            if (res.status === 'fulfilled' && res.value?.data?.id) {
                map[res.value.data.id] = res.value.data;
            }
        });
        setOrderProducts((prev) => ({ ...prev, ...map }));
    };

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                const [productsRes, ordersRes] = await Promise.allSettled([
                    productApi.getMyProducts(),
                    orderApi.getMyOrders(),
                ]);

                if (cancelled) return;

                if (productsRes.status === 'fulfilled') {
                    const data = Array.isArray(productsRes.value.data) ? productsRes.value.data : [];
                    setMyProducts(data);
                }

                if (ordersRes.status === 'fulfilled') {
                    const ordersData = Array.isArray(ordersRes.value.data) ? ordersRes.value.data : [];
                    setMyOrders(ordersData);
                    hydrateOrderProducts(ordersData, () => cancelled);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [productsRevision]);

    const handleRefresh = async () => {
        setRefreshing(true);
        try {
            const [productsRes, ordersRes] = await Promise.allSettled([
                productApi.getMyProducts(),
                orderApi.getMyOrders(),
            ]);
            if (productsRes.status === 'fulfilled') {
                setMyProducts(Array.isArray(productsRes.value.data) ? productsRes.value.data : []);
            }
            if (ordersRes.status === 'fulfilled') {
                const ordersData = Array.isArray(ordersRes.value.data) ? ordersRes.value.data : [];
                setMyOrders(ordersData);
                await hydrateOrderProducts(ordersData);
            }
            toast.info('Данные профиля обновлены', 1800);
        } finally {
            setRefreshing(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!confirmDeleteId) return;
        setDeleting(true);
        try {
            await productApi.delete(confirmDeleteId);
            setMyProducts((prev) => prev.filter((item) => item.id !== confirmDeleteId));
            if (onProductDeleted) {
                onProductDeleted(confirmDeleteId);
            }
            toast.success('Объявление удалено');
            setConfirmDeleteId(null);
        } catch (err) {
            toast.error(extractErrorMessage(err, 'Не удалось удалить товар'));
        } finally {
            setDeleting(false);
        }
    };

    const handleOrderClick = async (productId) => {
        if (!productId || !onSelectProduct) return;
        if (orderProducts[productId]) {
            onSelectProduct(orderProducts[productId]);
            return;
        }
        try {
            const res = await productApi.getById(productId);
            if (res.data) {
                setOrderProducts((prev) => ({ ...prev, [productId]: res.data }));
                onSelectProduct(res.data);
            }
        } catch (err) {
            toast.error(extractErrorMessage(err, 'Информация о товаре недоступна'));
        }
    };

    const stats = useMemo(() => {
        const activeCount = myProducts.filter((p) => !isProductSold(p)).length;
        const soldList = myProducts.filter((p) => isProductSold(p));
        const revenue = soldList.reduce((acc, p) => acc + Number(p.price || 0), 0);
        const spent = myOrders.reduce((acc, o) => acc + Number(o.price || 0), 0);
        return {
            activeCount,
            soldCount: soldList.length,
            revenue,
            ordersCount: myOrders.length,
            spent,
        };
    }, [myProducts, myOrders]);

    const visibleProducts = useMemo(() => {
        if (productFilter === 'active') return myProducts.filter((p) => !isProductSold(p));
        if (productFilter === 'sold') return myProducts.filter((p) => isProductSold(p));
        return myProducts;
    }, [myProducts, productFilter]);

    return (
        <div
            className={`min-h-screen text-zinc-100 p-3.5 sm:p-4 md:p-8 pb-20 sm:pb-8 max-w-6xl mx-auto w-full transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                entered && !isClosing
                    ? 'opacity-100'
                    : 'opacity-0 translate-y-2'
            }`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pb-4 sm:pb-5 border-b border-white/[0.08]">
                <button
                    type="button"
                    onClick={handleBack}
                    className="group flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium text-zinc-400 hover:text-white transition touch-manipulation cursor-pointer"
                >
                    <ArrowLeft size={16} className="transition-transform duration-200 group-hover:-translate-x-1 group-active:-translate-x-1" />
                    <span className="hidden sm:inline">Назад в каталог</span>
                    <span className="sm:hidden">Каталог</span>
                </button>

                <div className="flex items-center gap-1.5 sm:gap-2.5">
                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                        title="Обновить данные"
                        className="btn-graphite p-2 rounded-xl border border-white/[0.08] bg-[#15151a] text-zinc-400 hover:text-white cursor-pointer"
                    >
                        <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                    </button>

                    {onOpenCreate && (
                        <button
                            type="button"
                            onClick={onOpenCreate}
                            className="group btn-sheen flex items-center gap-1 sm:gap-1.5 bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-semibold hover:brightness-105 cursor-pointer shadow-[0_2px_14px_rgba(255,255,255,0.12)] whitespace-nowrap"
                        >
                            <Plus size={15} className="transition-transform duration-300 group-hover:rotate-90 group-active:rotate-90" />
                            <span className="hidden sm:inline">Новое объявление</span>
                            <span className="sm:hidden">Продать</span>
                        </button>
                    )}

                    <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#15151a] border border-white/[0.08]">
                        <div className="w-6 h-6 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-300 flex-shrink-0">
                            <User size={13} />
                        </div>
                        <span className="text-xs sm:text-sm font-semibold text-white max-w-[90px] sm:max-w-none truncate">
                            @{user?.nickName}
                        </span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mt-4 sm:mt-6">
                <div className="rounded-xl sm:rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#17171c] to-[#0f0f12] p-3 sm:p-4">
                    <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-400 gap-1">
                        <span>Активные товары</span>
                        <Package size={14} className="text-zinc-400 flex-shrink-0" />
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-white mt-1 sm:mt-1.5 tabular-nums">
                        {stats.activeCount}
                    </div>
                </div>

                <div className="rounded-xl sm:rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#17171c] to-[#0f0f12] p-3 sm:p-4">
                    <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-400 gap-1">
                        <span>Продано товаров</span>
                        <CheckCircle2 size={14} className="text-emerald-400 flex-shrink-0" />
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-white mt-1 sm:mt-1.5 tabular-nums">
                        {stats.soldCount}
                    </div>
                </div>

                <div className="rounded-xl sm:rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#17171c] to-[#0f0f12] p-3 sm:p-4">
                    <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-400 gap-1">
                        <span>Выручка</span>
                        <TrendingUp size={14} className="text-emerald-400 flex-shrink-0" />
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-white mt-1 sm:mt-1.5 truncate tabular-nums">
                        {formatPrice(stats.revenue)}
                    </div>
                </div>

                <div className="rounded-xl sm:rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#17171c] to-[#0f0f12] p-3 sm:p-4">
                    <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-400 gap-1">
                        <span>Мои покупки ({stats.ordersCount})</span>
                        <ShoppingBag size={14} className="text-zinc-300 flex-shrink-0" />
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-white mt-1 sm:mt-1.5 truncate tabular-nums">
                        {formatPrice(stats.spent)}
                    </div>
                </div>
            </div>

            {/* Main Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <button
                        type="button"
                        onClick={() => setActiveTab('products')}
                        className={`btn-graphite flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap cursor-pointer ${
                            activeTab === 'products'
                                ? 'bg-gradient-to-b from-white to-zinc-200 text-zinc-950 font-semibold shadow-sm'
                                : 'bg-[#15151a] border border-white/[0.08] text-zinc-400 hover:text-white'
                        }`}
                    >
                        <Package size={15} />
                        <span className="tabular-nums">Мои объявления ({myProducts.length})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className={`btn-graphite flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap cursor-pointer ${
                            activeTab === 'orders'
                                ? 'bg-gradient-to-b from-white to-zinc-200 text-zinc-950 font-semibold shadow-sm'
                                : 'bg-[#15151a] border border-white/[0.08] text-zinc-400 hover:text-white'
                        }`}
                    >
                        <ShoppingBag size={15} />
                        <span className="tabular-nums">Купленные товары ({myOrders.length})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('favorites')}
                        className={`btn-graphite flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap cursor-pointer ${
                            activeTab === 'favorites'
                                ? 'bg-gradient-to-b from-white to-zinc-200 text-zinc-950 font-semibold shadow-sm'
                                : 'bg-[#15151a] border border-white/[0.08] text-zinc-400 hover:text-white'
                        }`}
                    >
                        <Heart size={15} />
                        <span className="tabular-nums">Избранное ({favorites.length})</span>
                    </button>
                </div>

                {activeTab === 'products' && myProducts.length > 0 && (
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#15151a] border border-white/[0.08] text-xs">
                        {[
                            { id: 'all', label: 'Все' },
                            { id: 'active', label: 'Активные' },
                            { id: 'sold', label: 'Проданные' },
                        ].map((f) => (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setProductFilter(f.id)}
                                className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                                    productFilter === f.id
                                        ? 'bg-zinc-700/80 text-white'
                                        : 'text-zinc-400 hover:text-white'
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="mt-6 w-full">
                {loading ? (
                    <div className="text-center py-20 text-sm text-zinc-400">Загрузка данных профиля...</div>
                ) : activeTab === 'products' ? (
                    visibleProducts.length === 0 ? (
                        <div className="text-center py-20 border border-dashed border-white/[0.1] rounded-2xl bg-[#121216]/60">
                            <p className="text-zinc-300 text-sm">
                                {myProducts.length === 0
                                    ? 'У вас пока нет размещённых объявлений'
                                    : 'Нет объявлений в выбранном фильтре'}
                            </p>
                            {myProducts.length === 0 && onOpenCreate && (
                                <button
                                    type="button"
                                    onClick={onOpenCreate}
                                    className="group btn-sheen mt-4 inline-flex items-center gap-2 bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                                >
                                    <Plus size={15} className="transition-transform duration-300 group-hover:rotate-90 group-active:rotate-90" />
                                    <span>Разместить первый товар</span>
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
                            {visibleProducts.map((p) => {
                                const photo = p.previewImageId ? imageApi.getUrl(p.previewImageId) : NO_PHOTO;
                                const isSold = isProductSold(p);

                                return (
                                    <div
                                        key={p.id}
                                        onClick={() => onSelectProduct(p)}
                                        className="relative border border-white/[0.07] bg-[#141418] hover:bg-[#19191f] hover:border-zinc-500 rounded-xl sm:rounded-2xl overflow-hidden p-2 sm:p-2.5 transition-[background-color,border-color,transform] duration-200 active:scale-[0.985] touch-manipulation flex flex-col justify-between group cursor-pointer"
                                    >
                                        <div className="aspect-square w-full rounded-xl overflow-hidden bg-[#121216] mb-2.5 relative transform-gpu">
                                            <SmartImage
                                                src={photo}
                                                alt={p.title}
                                                className={`w-full h-full object-cover ${
                                                    isSold
                                                        ? 'blur-[2px] scale-[1.03] group-hover:scale-[1.07] group-active:scale-[1.07]'
                                                        : 'scale-100 group-hover:scale-[1.04] group-active:scale-[1.04]'
                                                }`}
                                            />
                                            {isSold && (
                                                <div className="absolute inset-0 rounded-xl bg-black/55 flex items-center justify-center">
                                                    <span className="text-xs font-medium text-emerald-300 bg-zinc-950/90 border border-emerald-500/30 px-2.5 py-0.5 rounded-md">
                                                        Продано
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="space-y-1">
                                            <div className="flex items-baseline justify-between gap-1.5">
                                                <h4 className="text-sm font-medium text-zinc-200 group-hover:text-white truncate">
                                                    {p.title}
                                                </h4>
                                                <span className="text-sm font-bold text-white whitespace-nowrap tabular-nums">
                                                    {formatPrice(p.price)}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between text-xs text-zinc-400 pt-0.5">
                                                <div className="flex items-center gap-1 truncate">
                                                    <MapPin size={12} className="text-zinc-500 flex-shrink-0" />
                                                    <span className="truncate">{p.city}</span>
                                                </div>

                                                {!isSold && (
                                                    <div className="flex items-center gap-0.5 shrink-0 ml-1">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onEditProduct(p);
                                                            }}
                                                            className="btn-graphite p-1.5 rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
                                                            title="Редактировать объявление"
                                                            aria-label="Редактировать объявление"
                                                        >
                                                            <Pencil size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setConfirmDeleteId(p.id);
                                                            }}
                                                            className="p-1.5 rounded-lg hover:bg-red-950/60 hover:text-red-400 text-zinc-400 transition cursor-pointer"
                                                            title="Удалить товар"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )
                ) : activeTab === 'orders' ? (
                    myOrders.length === 0 ? (
                        <div className="text-center py-20 border border-dashed border-white/[0.1] rounded-2xl bg-[#121216]/60 text-zinc-400 text-sm">
                            История заказов пока пуста
                        </div>
                    ) : (
                        <div className="space-y-2.5 w-full">
                            {myOrders.map((order) => {
                                const orderKey = order.orderId || order.id;
                                const title = order.productTitle || order.title || 'Товар';
                                const statusInfo =
                                    ORDER_STATUS_META[order.status] || ORDER_STATUS_META.CREATED;
                                const productInfo = orderProducts[order.productId];
                                const photoUrl = productInfo?.previewImageId
                                    ? imageApi.getUrl(productInfo.previewImageId)
                                    : productInfo
                                        ? NO_PHOTO
                                        : null;

                                return (
                                    <div
                                        key={orderKey}
                                        onClick={() => handleOrderClick(order.productId)}
                                        className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#17171c]/85 to-[#0e0e11]/95 hover:border-zinc-500 transition cursor-pointer group"
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#1e1e24] border border-white/[0.08] flex items-center justify-center flex-shrink-0 text-zinc-300">
                                                {photoUrl ? (
                                                    <img
                                                        src={photoUrl}
                                                        alt={title}
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = NO_PHOTO;
                                                        }}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                                    />
                                                ) : (
                                                    <ShoppingBag size={20} className="text-zinc-400" />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="text-sm font-semibold text-white truncate">
                                                    {title}
                                                </h4>
                                                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mt-1 tabular-nums">
                                                    <span>Заказ №{orderKey}</span>
                                                    {productInfo?.city && <span>· {productInfo.city}</span>}
                                                    {order.createdAt && (
                                                        <span>· {formatFullDate(order.createdAt)}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 flex-shrink-0">
                                            <div className="text-base font-bold text-white tabular-nums">
                                                {formatPrice(order.price)}
                                            </div>
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-medium ${statusInfo.badgeClass}`}
                                            >
                                                <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
                                                {statusInfo.label}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )
                ) : favorites.length === 0 ? (
                    <div className="text-center py-20 border border-dashed border-white/[0.1] rounded-2xl bg-[#121216]/60 text-zinc-400 text-sm">
                        В избранном пока нет товаров
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
                        {favorites.map((p) => {
                            const photo = p.previewImageId ? imageApi.getUrl(p.previewImageId) : NO_PHOTO;
                            const isSold = isProductSold(p);
                            return (
                                <div
                                    key={p.id}
                                    onClick={() => onSelectProduct(p)}
                                    className="relative border border-white/[0.07] bg-[#141418] hover:bg-[#19191f] hover:border-zinc-500 rounded-xl sm:rounded-2xl overflow-hidden p-2 sm:p-2.5 transition-[background-color,border-color,transform] duration-200 active:scale-[0.985] touch-manipulation flex flex-col justify-between group cursor-pointer"
                                >
                                    <div className="aspect-square w-full rounded-xl overflow-hidden bg-[#121216] mb-2.5 relative transform-gpu">
                                        <SmartImage
                                            src={photo}
                                            alt={p.title}
                                            className={`w-full h-full object-cover ${
                                                isSold
                                                    ? 'blur-[2px] scale-[1.03] group-hover:scale-[1.07] group-active:scale-[1.07]'
                                                    : 'scale-100 group-hover:scale-[1.04] group-active:scale-[1.04]'
                                            }`}
                                        />
                                        {isSold && (
                                            <div className="absolute inset-0 rounded-xl bg-black/55 flex items-center justify-center">
                                                <span className="text-xs font-medium text-zinc-100 bg-zinc-950/90 border border-white/15 px-2.5 py-0.5 rounded-md">
                                                    Продано
                                                </span>
                                            </div>
                                        )}
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeFavorite(p.id);
                                                toast.info('Убрано из избранного', 1800);
                                            }}
                                            className="absolute top-2 right-2 z-10 p-1.5 rounded-lg bg-black/70 text-rose-400 hover:bg-black transition cursor-pointer"
                                            title="Убрать"
                                        >
                                            <Heart size={14} className="fill-rose-400" />
                                        </button>
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-medium text-zinc-200 truncate">{p.title}</h4>
                                        <p className="text-sm font-bold text-white mt-0.5 tabular-nums">
                                            {formatPrice(p.price)}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <ConfirmModal
                isOpen={Boolean(confirmDeleteId)}
                danger
                loading={deleting}
                title="Удалить объявление?"
                description="Объявление будет удалено без возможности восстановления. Это действие нельзя отменить."
                confirmText="Удалить"
                onCancel={() => !deleting && setConfirmDeleteId(null)}
                onConfirm={handleConfirmDelete}
            />
        </div>
    );
}
