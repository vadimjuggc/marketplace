import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'stash_recent';
const MAX_RECENT = 10;

export function useRecentlyViewed() {
    const [recentItems, setRecentItems] = useState(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(recentItems));
        } catch {
            // ignore storage errors
        }
    }, [recentItems]);

    const recordView = useCallback((product) => {
        if (!product?.id) return;
        setRecentItems((prev) => {
            const filtered = prev.filter((item) => item.id !== product.id);
            return [product, ...filtered].slice(0, MAX_RECENT);
        });
    }, []);

    const updateRecentItem = useCallback((updatedProduct) => {
        if (!updatedProduct?.id) return;
        setRecentItems((prev) =>
            prev.map((item) => (item.id === updatedProduct.id ? updatedProduct : item))
        );
    }, []);

    const markRecentSold = useCallback((productId) => {
        if (!productId) return;
        setRecentItems((prev) =>
            prev.map((item) =>
                item.id === productId ? { ...item, isSold: true, sold: true } : item
            )
        );
    }, []);

    const clearRecent = useCallback(() => {
        setRecentItems([]);
    }, []);

    return { recentItems, recordView, updateRecentItem, markRecentSold, clearRecent };
}
