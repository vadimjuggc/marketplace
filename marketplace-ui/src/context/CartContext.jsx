import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { isOwnProduct, isProductSold } from '../utils/formatters';
import { CartContext } from './contexts';

export const CartProvider = ({ children }) => {
    const { user } = useAuth();
    const [rawCart, setRawCart] = useState(() => {
        try {
            const saved = localStorage.getItem('stash_cart');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    const cart = useMemo(() => {
        if (!user?.nickName) return rawCart;
        return rawCart.filter((item) => !isOwnProduct(item, user));
    }, [rawCart, user]);

    useEffect(() => {
        try {
            localStorage.setItem('stash_cart', JSON.stringify(cart));
        } catch {
            // ignore storage errors
        }
    }, [cart]);

    const addToCart = useCallback(
        (product) => {
            if (!product?.id) return { ok: false, reason: 'invalid' };
            if (isProductSold(product)) return { ok: false, reason: 'sold' };
            if (isOwnProduct(product, user)) return { ok: false, reason: 'own' };

            let added = false;
            setRawCart((prev) => {
                if (prev.some((item) => item.id === product.id)) return prev;
                added = true;
                return [...prev, product];
            });
            return { ok: true, alreadyInCart: !added };
        },
        [user]
    );

    const removeFromCart = useCallback((productId) => {
        setRawCart((prev) => prev.filter((item) => item.id !== productId));
    }, []);

    const clearCart = useCallback(() => {
        setRawCart([]);
    }, []);

    const isInCart = useCallback(
        (productId) => cart.some((item) => item.id === productId),
        [cart]
    );

    const syncCartWithCatalog = useCallback((catalogProducts) => {
        if (!Array.isArray(catalogProducts)) return;
        const byId = new Map(catalogProducts.map((p) => [p.id, p]));
        setRawCart((prev) =>
            prev.map((item) => (byId.has(item.id) ? byId.get(item.id) : item))
        );
    }, []);

    return (
        <CartContext.Provider
            value={{
                cart,
                addToCart,
                removeFromCart,
                clearCart,
                isInCart,
                syncCartWithCatalog,
                totalCount: cart.length,
            }}
        >
            {children}
        </CartContext.Provider>
    );
};
