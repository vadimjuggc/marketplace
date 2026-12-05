import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Scale, ShoppingBag, Check, Trash2 } from 'lucide-react';
import { imageApi } from '../api/endpoints';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import {
    NO_PHOTO,
    formatPrice,
    formatRelativeDate,
    isOwnProduct,
    isProductSold,
} from '../utils/formatters';

export default function CompareModal({
    items = [],
    isOpen,
    onClose,
    onRemoveItem,
    onClearAll,
    onSelectProduct,
}) {
    const { addToCart, isInCart } = useCart();
    const { user } = useAuth();
    const { toast } = useToast();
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
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                handleClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, handleClose]);

    if (!isOpen && !isClosing) return null;

    const minPrice = items.length > 0 ? Math.min(...items.map((i) => Number(i.price || 0))) : null;

    const handleAddToCart = (product) => {
        const res = addToCart(product);
        if (res?.ok && !res.alreadyInCart) {
            toast.success(`«${product.title}» в корзине`);
        } else if (res?.reason === 'own') {
            toast.error('Нельзя добавить свой товар в корзину');
        }
    };

    return (
        <div
            onClick={() => handleClose()}
            className={`${isClosing ? 'animate-backdrop-out' : 'animate-backdrop-in'} fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2.5 sm:p-4`}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`${isClosing ? 'animate-fade-scale-out' : 'animate-fade-scale-in'} w-full max-w-4xl rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#16161b] to-[#0b0b0e] p-4 sm:p-6 shadow-2xl flex flex-col max-h-[90dvh] overscroll-contain`}
            >
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-zinc-800/80 border border-white/[0.1] flex items-center justify-center text-zinc-200">
                            <Scale size={18} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-white">Сравнение товаров</h2>
                            <p className="text-xs text-zinc-400">
                                Выбрано {items.length} из 4 товаров
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {items.length > 0 && (
                            <button
                                type="button"
                                onClick={() => handleClose(() => onClearAll && onClearAll())}
                                className="text-xs text-zinc-400 hover:text-red-400 transition px-2.5 py-1.5 cursor-pointer"
                            >
                                Очистить все
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => handleClose()}
                            className="btn-graphite p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {items.length === 0 ? (
                    <div className="py-16 text-center text-sm text-zinc-400">
                        Добавьте товары для сравнения с помощью иконки весов на карточке.
                    </div>
                ) : (
                    <div className="flex-1 overflow-auto mt-4 rounded-xl border border-white/[0.07] bg-[#101014]">
                        <table className="w-full text-left border-collapse min-w-[540px]">
                            <thead>
                                <tr className="border-b border-white/[0.08] bg-[#16161b]/80">
                                    <th className="p-2.5 sm:p-3.5 text-xs font-semibold text-zinc-400 w-24 sm:w-32 align-top sticky left-0 z-10 bg-[#15151a]">
                                        Товар
                                    </th>
                                    {items.map((item) => {
                                        const photo = item.previewImageId
                                            ? imageApi.getUrl(item.previewImageId)
                                            : NO_PHOTO;
                                        return (
                                            <th
                                                key={item.id}
                                                className="p-2.5 sm:p-3.5 align-top border-l border-white/[0.06] min-w-[140px] sm:min-w-[160px]"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div
                                                        onClick={() => handleClose(() => onSelectProduct(item))}
                                                        className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
                                                    >
                                                        <img
                                                            src={photo}
                                                            alt={item.title}
                                                            onError={(e) => {
                                                                e.currentTarget.onerror = null;
                                                                e.currentTarget.src = NO_PHOTO;
                                                            }}
                                                            className="w-11 h-11 rounded-lg object-cover bg-black flex-shrink-0"
                                                        />
                                                        <span className="text-xs font-semibold text-white group-hover:text-zinc-300 transition line-clamp-2">
                                                            {item.title}
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => onRemoveItem(item.id)}
                                                        title="Убрать"
                                                        className="p-1 rounded-lg text-zinc-500 hover:text-red-400 transition cursor-pointer flex-shrink-0"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </th>
                                        );
                                    })}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-white/[0.06] text-xs">
                                <tr>
                                    <td className="p-3.5 font-medium text-zinc-400 bg-[#131317]/60">
                                        Цена
                                    </td>
                                    {items.map((item) => {
                                        const isCheapest =
                                            items.length > 1 && Number(item.price) === minPrice;
                                        return (
                                            <td
                                                key={item.id}
                                                className="p-3.5 border-l border-white/[0.06] tabular-nums"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`text-sm font-bold ${
                                                            isCheapest ? 'text-emerald-400' : 'text-white'
                                                        }`}
                                                    >
                                                        {formatPrice(item.price)}
                                                    </span>
                                                    {isCheapest && (
                                                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[11px] font-medium">
                                                            Мин.
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        );
                                    })}
                                </tr>

                                <tr>
                                    <td className="p-3.5 font-medium text-zinc-400 bg-[#131317]/60">
                                        Город
                                    </td>
                                    {items.map((item) => (
                                        <td key={item.id} className="p-3.5 border-l border-white/[0.06] text-zinc-200">
                                            {item.city}
                                        </td>
                                    ))}
                                </tr>

                                <tr>
                                    <td className="p-3.5 font-medium text-zinc-400 bg-[#131317]/60">
                                        Продавец
                                    </td>
                                    {items.map((item) => (
                                        <td key={item.id} className="p-3.5 border-l border-white/[0.06] text-zinc-200">
                                            @{item.sellerNickName || 'seller'}
                                        </td>
                                    ))}
                                </tr>

                                <tr>
                                    <td className="p-3.5 font-medium text-zinc-400 bg-[#131317]/60">
                                        Фото
                                    </td>
                                    {items.map((item) => {
                                        const count =
                                            item.imageIds?.length || (item.previewImageId ? 1 : 0);
                                        return (
                                            <td
                                                key={item.id}
                                                className="p-3.5 border-l border-white/[0.06] text-zinc-200 tabular-nums"
                                            >
                                                {count} шт.
                                            </td>
                                        );
                                    })}
                                </tr>

                                <tr>
                                    <td className="p-3.5 font-medium text-zinc-400 bg-[#131317]/60">
                                        Размещено
                                    </td>
                                    {items.map((item) => (
                                        <td key={item.id} className="p-3.5 border-l border-white/[0.06] text-zinc-300">
                                            {formatRelativeDate(item.createdAt) || '—'}
                                        </td>
                                    ))}
                                </tr>

                                <tr>
                                    <td className="p-3.5 font-medium text-zinc-400 bg-[#131317]/60 align-top">
                                        Описание
                                    </td>
                                    {items.map((item) => (
                                        <td
                                            key={item.id}
                                            className="p-3.5 border-l border-white/[0.06] text-zinc-400 align-top leading-relaxed"
                                        >
                                            <p className="line-clamp-3">
                                                {item.description || 'Без описания'}
                                            </p>
                                        </td>
                                    ))}
                                </tr>

                                <tr>
                                    <td className="p-3.5 font-medium text-zinc-400 bg-[#131317]/60">
                                        Действие
                                    </td>
                                    {items.map((item) => {
                                        const sold = isProductSold(item);
                                        const own = isOwnProduct(item, user);
                                        const inCart = isInCart(item.id);
                                        return (
                                            <td key={item.id} className="p-3.5 border-l border-white/[0.06]">
                                                {sold ? (
                                                    <span className="text-zinc-500 font-medium">
                                                        Уже продано
                                                    </span>
                                                ) : own ? (
                                                    <span className="text-zinc-500 font-medium">
                                                        Ваш товар
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleAddToCart(item)}
                                                        disabled={inCart}
                                                        className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                                                            inCart
                                                                ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 cursor-default'
                                                                : 'btn-sheen bg-gradient-to-b from-white to-zinc-300 text-zinc-950 hover:brightness-105 cursor-pointer'
                                                        }`}
                                                    >
                                                        {inCart ? <Check size={14} /> : <ShoppingBag size={14} />}
                                                        <span>{inCart ? 'В корзине' : 'В корзину'}</span>
                                                    </button>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
