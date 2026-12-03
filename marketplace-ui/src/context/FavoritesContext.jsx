import { useState, useEffect, useCallback } from 'react';
import { isProductSold } from '../utils/formatters';
import { FavoritesContext } from './contexts';

const STORAGE_KEY = 'stash_favorites';

export const FavoritesProvider = ({ children }) => {
    const [favorites, setFavorites] = useState(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
        } catch {
            // ignore storage errors
        }
    }, [favorites]);

    const isFavorite = useCallback(
        (productId) => favorites.some((item) => item.id === productId),
        [favorites]
    );

    const toggleFavorite = useCallback((product) => {
        if (!product?.id) return { ok: false, added: false, reason: 'invalid' };

        const alreadyExists = favorites.some((item) => item.id === product.id);
        if (alreadyExists) {
            setFavorites((prev) => prev.filter((item) => item.id !== product.id));
            return { ok: true, added: false };
        }

        if (isProductSold(product)) {
            return { ok: false, added: false, reason: 'sold' };
        }

        setFavorites((prev) => {
            if (prev.some((item) => item.id === product.id)) return prev;
            return [product, ...prev];
        });
        return { ok: true, added: true };
    }, [favorites]);

    const removeFavorite = useCallback((productId) => {
        setFavorites((prev) => prev.filter((item) => item.id !== productId));
    }, []);

    const clearFavorites = useCallback(() => {
        setFavorites([]);
    }, []);

    const syncFavoritesWithCatalog = useCallback((catalogProducts) => {
        if (!Array.isArray(catalogProducts)) return;
        const byId = new Map(catalogProducts.map((p) => [p.id, p]));
        setFavorites((prev) =>
            prev.map((item) => (byId.has(item.id) ? byId.get(item.id) : item))
        );
    }, []);

    const updateFavoriteItem = useCallback((updatedProduct) => {
        if (!updatedProduct?.id) return;
        setFavorites((prev) =>
            prev.map((item) => (item.id === updatedProduct.id ? updatedProduct : item))
        );
    }, []);

    const markFavoriteSold = useCallback((productId) => {
        if (!productId) return;
        setFavorites((prev) =>
            prev.map((item) =>
                item.id === productId ? { ...item, isSold: true, sold: true } : item
            )
        );
    }, []);

    return (
        <FavoritesContext.Provider
            value={{
                favorites,
                isFavorite,
                toggleFavorite,
                removeFavorite,
                clearFavorites,
                syncFavoritesWithCatalog,
                updateFavoriteItem,
                markFavoriteSold,
                favoritesCount: favorites.length,
            }}
        >
            {children}
        </FavoritesContext.Provider>
    );
};
