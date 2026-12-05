import { useState, useEffect, useRef, useCallback } from 'react';
import {
    X,
    Trash2,
    ShoppingBag,
    ArrowRight,
    CheckCircle2,
    AlertTriangle,
    MapPin,
} from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { orderApi, imageApi } from '../api/endpoints';
import { NO_PHOTO, formatPrice, isProductSold, extractErrorMessage } from '../utils/formatters';

export default function CartModal({
    isOpen,
    onClose,
    onPurchased,
    onOpenAuth,
    onSelectProduct,
    onOpenOrders,
}) {
    const { cart, removeFromCart, clearCart } = useCart();
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [completedOrders, setCompletedOrders] = useState([]);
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
                setCompletedOrders([]);
                setError('');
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

    const availableItems = cart.filter((item) => !isProductSold(item));
    const soldItems = cart.filter((item) => isProductSold(item));

    const totalPrice = availableItems.reduce((sum, item) => sum + Number(item.price || 0), 0);

    const handleRemoveSold = () => {
        soldItems.forEach((item) => removeFromCart(item.id));
        toast.info('Проданные товары удалены из корзины');
    };

    const handleCheckout = async () => {
        if (!isAuthenticated) {
            handleClose(onOpenAuth);
            return;
        }

        if (availableItems.length === 0) {
            setError('В корзине нет доступных для покупки товаров');
            return;
        }

        setLoading(true);
        setError('');

        const bought = [];
        const failedMessages = [];

        for (const item of availableItems) {
            try {
                const res = await orderApi.create(item.id);
                bought.push(res.data);
                removeFromCart(item.id);
            } catch (err) {
                failedMessages.push(`«${item.title}»: ${extractErrorMessage(err, 'не удалось оформить')}`);
            }
        }

        if (bought.length > 0) {
            setCompletedOrders(bought);
            onPurchased(bought.map((o) => o.productId).filter(Boolean));
            toast.success(
                bought.length === 1
                    ? 'Заказ успешно оформлен!'
                    : `Оформлено заказов: ${bought.length}`
            );
        }

        if (failedMessages.length > 0) {
            setError(failedMessages.join(' • '));
            onPurchased();
        }

        setLoading(false);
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
                        <div className="w-8 h-8 rounded-xl bg-zinc-800/80 border border-white/[0.1] flex items-center justify-center text-zinc-200">
                            <ShoppingBag size={17} />
                        </div>
                        <h2 className="text-lg font-bold tracking-tight text-white">Корзина</h2>
                        {cart.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-white/[0.08] text-xs font-semibold text-zinc-200 tabular-nums">
                                {cart.length}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {cart.length > 0 && completedOrders.length === 0 && (
                            <button
                                type="button"
                                onClick={() => {
                                    clearCart();
                                    toast.info('Корзина очищена');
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

                {error && (
                    <div className="mt-4 p-3 rounded-xl bg-red-950/60 border border-red-700/70 text-red-200 text-xs leading-relaxed">
                        {error}
                    </div>
                )}

                {completedOrders.length > 0 && cart.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-4">
                        <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                            <CheckCircle2 size={28} />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-lg font-bold text-white">Заказ оформлен!</h3>
                            <p className="text-xs text-zinc-400">
                                Товары зарезервированы и добавлены в вашу историю покупок.
                            </p>
                        </div>

                        <div className="w-full space-y-2 max-h-56 overflow-y-auto pt-2">
                            {completedOrders.map((ord) => (
                                <div
                                    key={ord.orderId}
                                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-white/[0.08] bg-[#16161b] text-left"
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-white truncate">
                                            {ord.productTitle}
                                        </p>
                                        <p className="text-xs text-zinc-400 tabular-nums">
                                            Заказ №{ord.orderId}
                                        </p>
                                    </div>
                                    <span className="text-sm font-bold text-emerald-300 whitespace-nowrap tabular-nums">
                                        {formatPrice(ord.price)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="w-full pt-3 space-y-2">
                            {onOpenOrders && (
                                <button
                                    type="button"
                                    onClick={() => handleClose(onOpenOrders)}
                                    className="btn-sheen w-full bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 font-semibold text-sm py-3 rounded-xl hover:brightness-105 cursor-pointer"
                                >
                                    Перейти к моим заказам
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => handleClose()}
                                className="btn-graphite w-full border border-white/10 text-zinc-300 font-medium text-sm py-3 rounded-xl hover:text-white hover:border-zinc-500 cursor-pointer"
                            >
                                Продолжить покупки
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {soldItems.length > 0 && (
                            <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 text-xs text-amber-200">
                                    <AlertTriangle size={15} className="text-amber-400 flex-shrink-0" />
                                    <span>Некоторые товары уже проданы ({soldItems.length})</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleRemoveSold}
                                    className="text-xs font-semibold text-amber-300 hover:text-white underline cursor-pointer flex-shrink-0"
                                >
                                    Убрать
                                </button>
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto py-4 space-y-3">
                            {cart.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center text-zinc-400 px-6">
                                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-zinc-800 to-zinc-900 border border-white/[0.08] flex items-center justify-center mb-3">
                                        <ShoppingBag size={24} className="text-zinc-400" />
                                    </div>
                                    <p className="text-sm font-semibold text-zinc-200">Корзина пуста</p>
                                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                                        Добавляйте понравившиеся товары из каталога, чтобы оформить всё сразу.
                                    </p>
                                </div>
                            ) : (
                                cart.map((item) => {
                                    const photo = item.previewImageId
                                        ? imageApi.getUrl(item.previewImageId)
                                        : NO_PHOTO;
                                    const sold = isProductSold(item);

                                    return (
                                        <div
                                            key={item.id}
                                            onClick={() => {
                                                if (onSelectProduct) {
                                                    handleClose(() => onSelectProduct(item));
                                                }
                                            }}
                                            className={`flex items-center justify-between gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl border transition cursor-pointer ${
                                                sold
                                                    ? 'border-amber-500/30 bg-[#141418]/40 opacity-70'
                                                    : 'border-white/[0.08] bg-gradient-to-b from-[#1a1a20] to-[#121216] hover:border-zinc-500'
                                            }`}
                                        >
                                            <img
                                                src={photo}
                                                alt={item.title}
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = NO_PHOTO;
                                                }}
                                                className="w-14 h-14 sm:w-16 sm:h-16 object-cover rounded-lg bg-black flex-shrink-0"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-sm font-semibold text-white truncate">
                                                    {item.title}
                                                </h4>
                                                <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
                                                    <span className="flex items-center gap-1 truncate">
                                                        <MapPin size={11} className="text-zinc-500" />
                                                        {item.city}
                                                    </span>
                                                    {item.sellerNickName && (
                                                        <span className="text-zinc-500 truncate">
                                                            · @{item.sellerNickName}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <p className="text-sm font-bold text-white tabular-nums">
                                                        {formatPrice(item.price)}
                                                    </p>
                                                    {sold && (
                                                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                                                            Продан
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    removeFromCart(item.id);
                                                    toast.info('Удалено из корзины', 1800);
                                                }}
                                                className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-950/30 transition cursor-pointer"
                                                title="Удалить из корзины"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {cart.length > 0 && (
                            <div className="pt-4 border-t border-white/[0.08] space-y-3">
                                <div className="space-y-1 text-xs text-zinc-400">
                                    <div className="flex items-center justify-between">
                                        <span>Доступно к покупке</span>
                                        <span className="font-semibold text-zinc-200 tabular-nums">
                                            {availableItems.length} шт.
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm pt-1">
                                        <span className="text-zinc-300 font-medium">Итого к оплате</span>
                                        <span className="text-xl font-black text-white tabular-nums">
                                            {formatPrice(totalPrice)}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleCheckout}
                                    disabled={loading || availableItems.length === 0}
                                    className="group btn-sheen w-full flex items-center justify-center gap-2 bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 font-semibold py-3 rounded-xl hover:brightness-105 transition disabled:opacity-40 cursor-pointer shadow-[0_2px_18px_rgba(255,255,255,0.12)]"
                                >
                                    <span>
                                        {loading
                                            ? 'Оформление...'
                                            : isAuthenticated
                                                ? `Оформить заказ (${availableItems.length})`
                                                : 'Войти и оформить'}
                                    </span>
                                    <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1 group-active:translate-x-1" />
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
