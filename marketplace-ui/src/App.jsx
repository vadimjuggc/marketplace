import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
    Search,
    Plus,
    User,
    LogOut,
    ShoppingBag,
    X,
    Heart,
    LayoutGrid,
    List,
    SlidersHorizontal,
    RotateCcw,
    Clock,
    Camera,
    Sparkles,
    EyeOff,
    History,
    PackageOpen,
    Scale,
    ChevronDown,
} from 'lucide-react';
import { productApi, imageApi } from './api/endpoints';
import { useAuth } from './hooks/useAuth';
import { useCart } from './hooks/useCart';
import { useFavorites } from './hooks/useFavorites';
import { useToast } from './hooks/useToast';
import { useRecentlyViewed } from './hooks/useRecentlyViewed';
import SellerModal from './components/SellerModal';
import ProductCard from './components/ProductCard';
import ProductDetailModal from './components/ProductDetailModal';
import CreateProductModal from './components/CreateProductModal';
import AuthModal from './components/AuthModal';
import ProfileView from './components/ProfileView';
import CartModal from './components/CartModal';
import FavoritesDrawer from './components/FavoritesDrawer';
import CompareModal from './components/CompareModal';
import TermsModal from './components/TermsModal';
import MarketplaceHero from './components/MarketplaceHero';
import CatalogSkeleton from './components/CatalogSkeleton';
import Footer from './components/Footer';
import SmartImage from './components/SmartImage';
import {
    CATEGORIES,
    NO_PHOTO,
    findSimilarProducts,
    formatPrice,
    isNewListing,
    isOwnProduct,
    isProductSold,
    matchProductCategory,
} from './utils/formatters';

const BASE_CITIES = ['Минск', 'Гродно', 'Брест', 'Витебск', 'Гомель', 'Могилев'];
const SEARCH_HISTORY_KEY = 'stash_search_history';
const HERO_DISMISSED_KEY = 'stash_hero_dismissed';

function readInitialParam(name) {
    try {
        return new URLSearchParams(window.location.search).get(name) || '';
    } catch {
        return '';
    }
}

export default function App() {
    const { user, isAuthenticated, logout } = useAuth();
    const { totalCount, syncCartWithCatalog } = useCart();
    const {
        favoritesCount,
        syncFavoritesWithCatalog,
        updateFavoriteItem,
        markFavoriteSold,
    } = useFavorites();
    const { toast } = useToast();
    const {
        recentItems,
        recordView,
        updateRecentItem,
        markRecentSold,
        clearRecent,
    } = useRecentlyViewed();

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [catalogError, setCatalogError] = useState(false);
    const [catalogSyncKey, setCatalogSyncKey] = useState(0);

    // Search & server-side filters
    const [keyword, setKeyword] = useState(() => readInitialParam('q'));
    const [appliedKeyword, setAppliedKeyword] = useState(() => readInitialParam('q'));
    const [city, setCity] = useState(() => readInitialParam('city'));

    // Client-side discovery & view filters (hidden by default inside Filters panel)
    const [category, setCategory] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [onlyWithPhoto, setOnlyWithPhoto] = useState(false);
    const [onlyNew, setOnlyNew] = useState(false);
    const [hideOwn, setHideOwn] = useState(false);
    const [showFiltersPanel, setShowFiltersPanel] = useState(false);
    const [filtersEntered, setFiltersEntered] = useState(false);
    const [isFiltersClosing, setIsFiltersClosing] = useState(false);
    const [viewMode, setViewMode] = useState('grid');

    const [compareItems, setCompareItems] = useState([]);
    const [isCompareOpen, setIsCompareOpen] = useState(false);

    const [heroDismissed, setHeroDismissed] = useState(() => {
        try {
            return localStorage.getItem(HERO_DISMISSED_KEY) === 'true';
        } catch {
            return false;
        }
    });

    const [searchHistory, setSearchHistory] = useState(() => {
        try {
            const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });
    const [searchFocused, setSearchFocused] = useState(false);
    const desktopSearchRef = useRef(null);
    const mobileSearchRef = useRef(null);

    const [selectedProduct, setSelectedProduct] = useState(null);
    const [selectedSellerNick, setSelectedSellerNick] = useState(() => readInitialParam('seller') || null);
    const [isAuthOpen, setIsAuthOpen] = useState(false);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [profileProductsRevision, setProfileProductsRevision] = useState(0);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isCatalogClosing, setIsCatalogClosing] = useState(false);
    const [profileTab, setProfileTab] = useState('products');
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
    const [isTermsOpen, setIsTermsOpen] = useState(false);
    const profileTimerRef = useRef(null);
    const filtersTimerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (profileTimerRef.current) {
                clearTimeout(profileTimerRef.current);
            }
            if (filtersTimerRef.current) {
                clearTimeout(filtersTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!showFiltersPanel) {
            const id = requestAnimationFrame(() => setFiltersEntered(false));
            return () => cancelAnimationFrame(id);
        }
        let id2 = 0;
        const id1 = requestAnimationFrame(() => {
            id2 = requestAnimationFrame(() => setFiltersEntered(true));
        });
        return () => {
            cancelAnimationFrame(id1);
            cancelAnimationFrame(id2);
        };
    }, [showFiltersPanel]);

    const toggleFiltersPanel = useCallback(() => {
        if (showFiltersPanel) {
            if (isFiltersClosing) return;
            setIsFiltersClosing(true);
            filtersTimerRef.current = setTimeout(() => {
                setIsFiltersClosing(false);
                setFiltersEntered(false);
                setShowFiltersPanel(false);
            }, 240);
        } else {
            setShowFiltersPanel(true);
        }
    }, [showFiltersPanel, isFiltersClosing]);

    const openProfile = useCallback(
        (tab = 'products') => {
            if (isProfileOpen || isCatalogClosing) {
                setProfileTab(tab);
                return;
            }
            setProfileTab(tab);
            setIsCatalogClosing(true);
            profileTimerRef.current = setTimeout(() => {
                setIsCatalogClosing(false);
                setIsProfileOpen(true);
                window.scrollTo({ top: 0 });
            }, 180);
        },
        [isProfileOpen, isCatalogClosing],
    );

    useEffect(() => {
        let cancelled = false;
        let retryTimer = null;

        const fetchCatalog = (attempt = 0) => {
            productApi
                .getAll(appliedKeyword, city)
                .then((res) => {
                    if (cancelled) return;
                    const list = Array.isArray(res.data) ? res.data : [];
                    setProducts(list);
                    setCatalogError(false);
                    setCatalogSyncKey((k) => k + 1);
                    setLoading(false);
                    syncCartWithCatalog(list);
                    syncFavoritesWithCatalog(list);
                })
                .catch((err) => {
                    if (cancelled) return;
                    const status = err?.response?.status;
                    const isTransient = !err?.response || status === 502 || status === 503 || status === 504;
                    if (isTransient && attempt < 4) {
                        retryTimer = setTimeout(() => fetchCatalog(attempt + 1), 2500);
                        return;
                    }
                    setProducts([]);
                    setCatalogError(true);
                    setLoading(false);
                });
        };

        fetchCatalog(0);

        return () => {
            cancelled = true;
            if (retryTimer) clearTimeout(retryTimer);
        };
    }, [appliedKeyword, city, syncCartWithCatalog, syncFavoritesWithCatalog]);

    // Deep-link ?product=ID on mount
    useEffect(() => {
        const productParam = readInitialParam('product');
        if (!productParam) return;
        const id = Number(productParam);
        if (!Number.isFinite(id) || id <= 0) return;

        let cancelled = false;
        productApi
            .getById(id)
            .then((res) => {
                if (!cancelled && res.data) {
                    setSelectedProduct(res.data);
                    recordView(res.data);
                }
            })
            .catch(() => {
                if (!cancelled) toast.error('Товар по ссылке не найден');
            });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const handleClickOutside = (e) => {
            const inDesktop = desktopSearchRef.current && desktopSearchRef.current.contains(e.target);
            const inMobile = mobileSearchRef.current && mobileSearchRef.current.contains(e.target);
            if (!inDesktop && !inMobile) {
                setSearchFocused(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const refreshCatalog = useCallback(async () => {
        setLoading(true);
        setCatalogError(false);
        try {
            const res = await productApi.getAll(appliedKeyword, city);
            const list = Array.isArray(res.data) ? res.data : [];
            setProducts(list);
            setCatalogSyncKey((k) => k + 1);
            syncCartWithCatalog(list);
            syncFavoritesWithCatalog(list);
        } catch {
            setProducts([]);
            setCatalogError(true);
        } finally {
            setLoading(false);
        }
    }, [appliedKeyword, city, syncCartWithCatalog, syncFavoritesWithCatalog]);

    const saveSearchTerm = (term) => {
        const clean = term.trim();
        if (!clean) return;
        setSearchHistory((prev) => {
            const updated = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
            try {
                localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updated));
            } catch {
                // ignore
            }
            return updated;
        });
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const trimmed = keyword.trim();
        saveSearchTerm(trimmed);
        setSearchFocused(false);
        if (trimmed !== appliedKeyword) {
            setLoading(true);
            setAppliedKeyword(trimmed);
        } else {
            refreshCatalog();
        }
    };

    const handlePickHistory = (term) => {
        setKeyword(term);
        setSearchFocused(false);
        setLoading(true);
        setAppliedKeyword(term);
    };

    const handleClearSearch = () => {
        setKeyword('');
        if (appliedKeyword !== '') {
            setLoading(true);
            setAppliedKeyword('');
        }
    };

    const handleSelectCity = (nextCity) => {
        if (nextCity !== city) {
            setLoading(true);
            setCity(nextCity);
        }
    };

    const handleResetAllFilters = () => {
        const serverChanged = appliedKeyword !== '' || city !== '';
        setKeyword('');
        setCategory('all');
        setSortBy('newest');
        setMinPrice('');
        setMaxPrice('');
        setOnlyWithPhoto(false);
        setOnlyNew(false);
        setHideOwn(false);
        if (serverChanged) {
            setLoading(true);
            setAppliedKeyword('');
            setCity('');
        }
    };

    const handleDismissHero = () => {
        setHeroDismissed(true);
        try {
            localStorage.setItem(HERO_DISMISSED_KEY, 'true');
        } catch {
            // ignore
        }
    };

    const handleOpenProduct = useCallback(
        (product) => {
            if (!product?.id) return;
            setSelectedProduct(product);
            recordView(product);

            productApi
                .getById(product.id)
                .then((res) => {
                    const fresh = res.data;
                    if (!fresh) return;
                    setSelectedProduct((curr) => (curr?.id === fresh.id ? fresh : curr));
                    updateRecentItem(fresh);
                    updateFavoriteItem(fresh);
                    if (isProductSold(fresh)) {
                        setCompareItems((prev) => prev.filter((item) => item.id !== fresh.id));
                    }
                })
                .catch(() => {
                    // ignore background sync error
                });
        },
        [recordView, updateRecentItem, updateFavoriteItem]
    );

    const handleToggleCompare = useCallback(
        (product) => {
            if (!product?.id) return;
            const exists = compareItems.some((item) => item.id === product.id);
            if (exists) {
                setCompareItems((prev) => prev.filter((item) => item.id !== product.id));
                toast.info('Убрано из сравнения', 1800);
                return;
            }
            if (isProductSold(product)) {
                toast.error('Нельзя добавить проданный товар в сравнение');
                return;
            }
            if (compareItems.length >= 4) {
                toast.error('Можно сравнивать максимум 4 товара одновременно');
                return;
            }
            setCompareItems((prev) => [...prev, product]);
            toast.success('Добавлено к сравнению', 1800);
        },
        [compareItems, toast]
    );

    const handlePurchased = useCallback(
        (boughtIds = []) => {
            if (Array.isArray(boughtIds) && boughtIds.length > 0) {
                const idSet = new Set(boughtIds);
                boughtIds.forEach((id) => {
                    markRecentSold(id);
                    markFavoriteSold(id);
                });
                setCompareItems((prev) => prev.filter((item) => !idSet.has(item.id)));
            }
            refreshCatalog();
        },
        [markRecentSold, markFavoriteSold, refreshCatalog]
    );

    const handleProductDeleted = (deletedId) => {
        setProducts((prev) => prev.filter((p) => p.id !== deletedId));
    };

    const handleProductSaved = (product) => {
        setProfileProductsRevision((revision) => revision + 1);
        setSelectedProduct((current) => current?.id === product.id ? product : current);
        updateRecentItem(product);
        updateFavoriteItem(product);
        setCompareItems((items) => items.map((item) => item.id === product.id ? product : item));
        refreshCatalog();
    };

    const handleSelectProductFromSeller = (product) => {
        handleOpenProduct(product);
    };

    const handleCloseProductDetail = () => {
        setSelectedProduct(null);
    };

    const availableCities = useMemo(() => ['', ...BASE_CITIES], []);

    const categoryCounts = useMemo(() => {
        const counts = {};
        for (const cat of CATEGORIES) {
            counts[cat.id] =
                cat.id === 'all'
                    ? products.length
                    : products.filter((p) => matchProductCategory(p, cat.id)).length;
        }
        return counts;
    }, [products]);

    const filteredProducts = useMemo(() => {
        const min = minPrice !== '' ? Number(minPrice) : null;
        const max = maxPrice !== '' ? Number(maxPrice) : null;

        const filtered = products.filter((p) => {
            if (!matchProductCategory(p, category)) return false;

            const price = Number(p.price || 0);
            if (min !== null && Number.isFinite(min) && price < min) return false;
            if (max !== null && Number.isFinite(max) && price > max) return false;

            if (onlyWithPhoto && !p.previewImageId && (!p.imageIds || p.imageIds.length === 0)) {
                return false;
            }
            if (onlyNew && !isNewListing(p.createdAt)) return false;
            if (hideOwn && isOwnProduct(p, user)) return false;

            return true;
        });

        return [...filtered].sort((a, b) => {
            if (sortBy === 'price_asc') return Number(a.price) - Number(b.price);
            if (sortBy === 'price_desc') return Number(b.price) - Number(a.price);
            const dateA = new Date(a.createdAt || 0);
            const dateB = new Date(b.createdAt || 0);
            return sortBy === 'newest' ? dateB - dateA : dateA - dateB;
        });
    }, [products, category, minPrice, maxPrice, onlyWithPhoto, onlyNew, hideOwn, user, sortBy]);

    const similarProducts = useMemo(
        () => findSimilarProducts(products, selectedProduct, 3),
        [products, selectedProduct]
    );

    const activeFilterCount =
        (city ? 1 : 0) +
        (category !== 'all' ? 1 : 0) +
        (minPrice !== '' || maxPrice !== '' ? 1 : 0) +
        (onlyWithPhoto ? 1 : 0) +
        (onlyNew ? 1 : 0) +
        (hideOwn ? 1 : 0);

    const hasActiveFilters = Boolean(appliedKeyword) || activeFilterCount > 0;
    const activeCategoryLabel = CATEGORIES.find((c) => c.id === category)?.label;

    return (
        <div className="min-h-screen text-zinc-100 flex flex-col">
            {isProfileOpen ? (
                <ProfileView
                    key={profileTab}
                    initialTab={profileTab}
                    onBack={() => {
                        setIsProfileOpen(false);
                        window.scrollTo({ top: 0 });
                        refreshCatalog();
                    }}
                    onSelectProduct={handleOpenProduct}
                    onProductDeleted={handleProductDeleted}
                    onOpenCreate={() => setIsCreateOpen(true)}
                    onEditProduct={setEditingProduct}
                    productsRevision={profileProductsRevision}
                />
            ) : (
                <div className={`${isCatalogClosing ? 'animate-view-out' : 'animate-view-in'} flex flex-col flex-1`}>
                    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0a0a0d]/85 backdrop-blur-md">
                        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 md:py-0 md:h-16 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
                            <div className="flex items-center gap-4 md:gap-5 md:flex-1 min-w-0">
                                <span
                                    onClick={() => {
                                        handleResetAllFilters();
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                    className="group text-xl sm:text-2xl font-black tracking-tighter text-white cursor-pointer select-none flex-shrink-0 transition-opacity hover:opacity-90"
                                >
                                    STASH
                                    <span className="text-zinc-500 group-hover:text-zinc-200 transition-colors">
                                        .
                                    </span>
                                </span>

                                <div ref={desktopSearchRef} className="hidden md:block relative w-full max-w-md">
                                    <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                                        <input
                                            type="text"
                                            placeholder="Поиск вещей, брендов, моделей..."
                                            value={keyword}
                                            onFocus={() => setSearchFocused(true)}
                                            onChange={(e) => setKeyword(e.target.value)}
                                            className="w-full bg-gradient-to-b from-[#16161a] to-[#111114] border border-white/[0.08] rounded-xl pl-10 pr-9 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition"
                                        />
                                        <button
                                            type="submit"
                                            className="absolute left-3 text-zinc-400 hover:text-white transition cursor-pointer"
                                            title="Искать"
                                        >
                                            <Search size={16} />
                                        </button>

                                        {keyword && (
                                            <button
                                                type="button"
                                                onClick={handleClearSearch}
                                                className="absolute right-3 text-zinc-400 hover:text-white transition cursor-pointer"
                                                title="Очистить"
                                            >
                                                <X size={15} />
                                            </button>
                                        )}
                                    </form>

                                    {searchFocused && searchHistory.length > 0 && (
                                        <div className="animate-fade-scale-in absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-white/[0.1] bg-[#121216] shadow-2xl overflow-hidden z-50">
                                            <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.07] text-xs text-zinc-400">
                                                <span className="flex items-center gap-1.5 font-medium">
                                                    <History size={13} />
                                                    Недавние запросы
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSearchHistory([]);
                                                        localStorage.removeItem(SEARCH_HISTORY_KEY);
                                                    }}
                                                    className="hover:text-white cursor-pointer"
                                                >
                                                    Очистить
                                                </button>
                                            </div>
                                            {searchHistory.map((term) => (
                                                <button
                                                    key={term}
                                                    type="button"
                                                    onClick={() => handlePickHistory(term)}
                                                    className="w-full text-left px-3.5 py-2 text-xs text-zinc-300 hover:bg-white/[0.06] hover:text-white transition flex items-center gap-2 cursor-pointer"
                                                >
                                                    <Clock size={12} className="text-zinc-500" />
                                                    <span className="truncate">{term}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 sm:gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setIsFavoritesOpen(true)}
                                    className="group btn-graphite relative p-2.5 rounded-xl border border-white/[0.08] bg-gradient-to-b from-[#1a1a1f] to-[#111114] text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer"
                                    title="Избранное"
                                >
                                    <Heart
                                        size={19}
                                        className={`transition-transform duration-200 group-hover:scale-110 group-active:scale-110 ${
                                            favoritesCount > 0 ? 'text-rose-400' : ''
                                        }`}
                                    />
                                    {favoritesCount > 0 && (
                                        <span className="animate-fade-scale-in absolute -top-1 -right-1 sm:-top-1.5 sm:-right-1.5 bg-rose-500 text-white font-semibold text-xs min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center tabular-nums shadow">
                                            {favoritesCount}
                                        </span>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setIsCartOpen(true)}
                                    className="group btn-graphite relative p-2.5 rounded-xl border border-white/[0.08] bg-gradient-to-b from-[#1a1a1f] to-[#111114] text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer"
                                    title="Корзина"
                                >
                                    <ShoppingBag
                                        size={19}
                                        className="transition-transform duration-200 group-hover:-translate-y-0.5 group-active:-translate-y-0.5"
                                    />
                                    {totalCount > 0 && (
                                        <span className="animate-fade-scale-in absolute -top-1 -right-1 sm:-top-1.5 sm:-right-1.5 bg-gradient-to-b from-white to-zinc-300 text-zinc-950 font-bold text-xs min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center tabular-nums shadow">
                                            {totalCount}
                                        </span>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => (isAuthenticated ? setIsCreateOpen(true) : setIsAuthOpen(true))}
                                    className="group btn-sheen flex items-center gap-1 sm:gap-1.5 bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 px-3 sm:px-4 py-2.5 rounded-xl text-[13px] sm:text-sm font-semibold hover:brightness-105 shadow-[0_2px_16px_rgba(255,255,255,0.12)] cursor-pointer whitespace-nowrap"
                                >
                                    <Plus size={16} className="transition-transform duration-300 group-hover:rotate-90 group-active:rotate-90" />
                                    <span className="hidden sm:inline">Подать объявление</span>
                                    <span className="sm:hidden">Продать</span>
                                </button>

                                {isAuthenticated ? (
                                    <div className="flex items-center gap-1 sm:gap-1.5 border-l border-white/[0.08] pl-1.5 sm:pl-3">
                                        <button
                                            type="button"
                                            onClick={() => openProfile('products')}
                                            className="btn-graphite flex items-center gap-1.5 border border-white/[0.08] bg-gradient-to-b from-[#1a1a1f] to-[#111114] p-2.5 sm:px-3 sm:py-2 rounded-xl text-[13px] sm:text-sm font-medium text-white hover:border-zinc-600 cursor-pointer"
                                            title={`Профиль @${user?.nickName || ''}`}
                                        >
                                            <User size={17} className="text-zinc-300" />
                                            <span className="hidden min-[440px]:inline max-w-[72px] sm:max-w-none truncate">
                                                @{user?.nickName}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                logout();
                                                toast.info('Вы вышли из аккаунта');
                                            }}
                                            className="btn-graphite p-2 text-zinc-400 hover:text-white cursor-pointer"
                                            title="Выйти"
                                        >
                                            <LogOut size={18} />
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setIsAuthOpen(true)}
                                        className="btn-graphite border border-white/[0.1] bg-gradient-to-b from-[#1a1a1f] to-[#111114] px-3.5 sm:px-4 py-2.5 rounded-xl text-[13px] sm:text-sm font-medium text-zinc-200 hover:text-white hover:border-zinc-600 cursor-pointer whitespace-nowrap"
                                    >
                                        Войти
                                    </button>
                                )}
                            </div>

                            <div ref={mobileSearchRef} className="w-full md:hidden relative">
                                <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                                    <input
                                        type="text"
                                        placeholder="Поиск по каталогу..."
                                        value={keyword}
                                        onFocus={() => setSearchFocused(true)}
                                        onChange={(e) => setKeyword(e.target.value)}
                                        className="w-full bg-gradient-to-b from-[#16161a] to-[#111114] border border-white/[0.08] rounded-xl pl-10 pr-10 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
                                    />
                                    <button
                                        type="submit"
                                        className="absolute left-3 text-zinc-400 hover:text-white cursor-pointer"
                                    >
                                        <Search size={16} />
                                    </button>
                                    {keyword && (
                                        <button
                                            type="button"
                                            onClick={handleClearSearch}
                                            className="absolute right-3 text-zinc-400 hover:text-white cursor-pointer"
                                        >
                                            <X size={15} />
                                        </button>
                                    )}
                                </form>

                                {searchFocused && searchHistory.length > 0 && (
                                    <div className="animate-fade-scale-in absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-white/[0.1] bg-[#121216] shadow-2xl overflow-hidden z-50">
                                        <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.07] text-xs text-zinc-400">
                                            <span className="flex items-center gap-1.5 font-medium">
                                                <History size={13} />
                                                Недавние запросы
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSearchHistory([]);
                                                    localStorage.removeItem(SEARCH_HISTORY_KEY);
                                                }}
                                                className="hover:text-white cursor-pointer"
                                            >
                                                Очистить
                                            </button>
                                        </div>
                                        {searchHistory.map((term) => (
                                            <button
                                                key={term}
                                                type="button"
                                                onClick={() => handlePickHistory(term)}
                                                className="w-full text-left px-3.5 py-2.5 text-xs text-zinc-300 active:bg-white/[0.08] hover:bg-white/[0.06] hover:text-white transition flex items-center gap-2 cursor-pointer"
                                            >
                                                <Clock size={12} className="text-zinc-500" />
                                                <span className="truncate">{term}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </header>

                    <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8 flex-1 w-full">
                        {!heroDismissed && !hasActiveFilters && (
                            <MarketplaceHero
                                onCreateClick={() => (isAuthenticated ? setIsCreateOpen(true) : setIsAuthOpen(true))}
                                onQuickFilter={(preset) => {
                                    if (preset.category) setCategory(preset.category);
                                    if (preset.maxPrice) setMaxPrice(preset.maxPrice);
                                    if (preset.onlyNew) setOnlyNew(true);
                                    setShowFiltersPanel(true);
                                }}
                                onDismiss={handleDismissHero}
                            />
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pb-3.5 sm:pb-4 border-b border-white/[0.08]">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                <button
                                    type="button"
                                    onClick={toggleFiltersPanel}
                                    className={`group btn-graphite inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border text-[13px] sm:text-sm font-medium cursor-pointer ${
                                        showFiltersPanel || activeFilterCount > 0
                                            ? 'border-zinc-500/70 bg-gradient-to-b from-zinc-800 to-zinc-900 text-white shadow-sm'
                                            : 'border-white/[0.09] bg-gradient-to-b from-[#17171c] to-[#101014] text-zinc-200 hover:text-white hover:border-zinc-600'
                                    }`}
                                >
                                    <SlidersHorizontal
                                        size={15}
                                        className="text-zinc-300 transition-transform duration-200 group-hover:scale-110 group-active:scale-110"
                                    />
                                    <span>Фильтры</span>
                                    {activeFilterCount > 0 && (
                                        <span className="px-2 py-0.5 rounded-full bg-white text-zinc-950 text-xs font-bold tabular-nums">
                                            {activeFilterCount}
                                        </span>
                                    )}
                                    <ChevronDown
                                        size={15}
                                        className={`text-zinc-400 transition-transform duration-200 ${
                                            showFiltersPanel ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>

                                {/* Quick removable summary chips ONLY when filters are active */}
                                {category !== 'all' && (
                                    <button
                                        type="button"
                                        onClick={() => setCategory('all')}
                                        className="btn-graphite inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/80 border border-white/[0.1] text-xs font-medium text-zinc-200 hover:border-zinc-500 cursor-pointer"
                                    >
                                        <span>{activeCategoryLabel}</span>
                                        <X size={13} className="text-zinc-400" />
                                    </button>
                                )}

                                {city && (
                                    <button
                                        type="button"
                                        onClick={() => handleSelectCity('')}
                                        className="btn-graphite inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/80 border border-white/[0.1] text-xs font-medium text-zinc-200 hover:border-zinc-500 cursor-pointer"
                                    >
                                        <span>{city}</span>
                                        <X size={13} className="text-zinc-400" />
                                    </button>
                                )}

                                {(minPrice !== '' || maxPrice !== '') && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMinPrice('');
                                            setMaxPrice('');
                                        }}
                                        className="btn-graphite inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/80 border border-white/[0.1] text-xs font-medium text-zinc-200 hover:border-zinc-500 cursor-pointer tabular-nums"
                                    >
                                        <span>
                                            {minPrice || '0'}–{maxPrice || '∞'} BYN
                                        </span>
                                        <X size={13} className="text-zinc-400" />
                                    </button>
                                )}

                                {onlyNew && (
                                    <button
                                        type="button"
                                        onClick={() => setOnlyNew(false)}
                                        className="btn-graphite inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs font-medium text-emerald-200 cursor-pointer"
                                    >
                                        <span>За 24ч</span>
                                        <X size={13} />
                                    </button>
                                )}

                                {onlyWithPhoto && (
                                    <button
                                        type="button"
                                        onClick={() => setOnlyWithPhoto(false)}
                                        className="btn-graphite inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/80 border border-white/[0.1] text-xs font-medium text-zinc-200 cursor-pointer"
                                    >
                                        <span>С фото</span>
                                        <X size={13} />
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
                                {compareItems.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setIsCompareOpen(true)}
                                        className="group btn-graphite inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-zinc-500/60 bg-gradient-to-b from-zinc-800 to-zinc-900 text-xs sm:text-sm font-semibold text-white hover:border-zinc-400 cursor-pointer tabular-nums"
                                    >
                                        <Scale size={14} className="transition-transform duration-200 group-hover:rotate-12 group-active:rotate-12" />
                                        <span className="hidden min-[390px]:inline">Сравнить</span>
                                        <span>({compareItems.length})</span>
                                    </button>
                                )}

                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="bg-gradient-to-b from-[#17171c] to-[#101014] border border-white/[0.09] hover:border-zinc-600 text-[13px] sm:text-sm text-zinc-200 rounded-xl px-2.5 sm:px-3 py-2 sm:py-2.5 max-w-[140px] sm:max-w-none focus:outline-none cursor-pointer transition"
                                >
                                    <option value="newest" className="bg-zinc-900">Сначала новые</option>
                                    <option value="oldest" className="bg-zinc-900">Сначала старые</option>
                                    <option value="price_asc" className="bg-zinc-900">Сначала дешевле</option>
                                    <option value="price_desc" className="bg-zinc-900">Сначала дороже</option>
                                </select>

                                <div className="flex items-center p-1 rounded-xl bg-gradient-to-b from-[#17171c] to-[#101014] border border-white/[0.09]">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('grid')}
                                        title="Сетка"
                                        className={`p-1.5 rounded-lg transition cursor-pointer ${
                                            viewMode === 'grid'
                                                ? 'bg-gradient-to-b from-zinc-100 to-zinc-300 text-zinc-950 shadow-sm'
                                                : 'text-zinc-400 hover:text-white'
                                        }`}
                                    >
                                        <LayoutGrid size={15} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('list')}
                                        title="Список"
                                        className={`p-1.5 rounded-lg transition cursor-pointer ${
                                            viewMode === 'list'
                                                ? 'bg-gradient-to-b from-zinc-100 to-zinc-300 text-zinc-950 shadow-sm'
                                                : 'text-zinc-400 hover:text-white'
                                        }`}
                                    >
                                        <List size={15} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {(showFiltersPanel || isFiltersClosing) && (
                            <div
                                className={`mt-3.5 sm:mt-4 p-4 sm:p-5 rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#17171c]/95 to-[#0f0f13]/95 shadow-2xl space-y-4 sm:space-y-5 transform-gpu transition-[opacity,transform] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    showFiltersPanel && filtersEntered && !isFiltersClosing
                                        ? 'opacity-100 scale-100 translate-y-0'
                                        : 'opacity-0 scale-[0.98] -translate-y-1.5 pointer-events-none'
                                }`}
                            >
                                <div>
                                    <div className="text-xs font-semibold text-zinc-300 mb-2 sm:mb-2.5">Категория</div>
                                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                        {CATEGORIES.map((cat) => {
                                            const count = categoryCounts[cat.id] ?? 0;
                                            const active = category === cat.id;
                                            return (
                                                <button
                                                    key={cat.id}
                                                    type="button"
                                                    onClick={() => setCategory(cat.id)}
                                                    className={`btn-graphite inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-medium cursor-pointer border ${
                                                        active
                                                            ? 'bg-gradient-to-b from-white to-zinc-200 text-zinc-950 border-white shadow-sm'
                                                            : 'bg-zinc-900/90 border-white/[0.07] text-zinc-300 hover:text-white hover:border-zinc-600'
                                                    }`}
                                                >
                                                    <span>{cat.label}</span>
                                                    {count > 0 && (
                                                        <span
                                                            className={`px-1.5 py-0.5 rounded-md text-xs font-semibold tabular-nums ${
                                                                active
                                                                    ? 'bg-black/10 text-zinc-900'
                                                                    : 'bg-white/[0.06] text-zinc-400'
                                                            }`}
                                                        >
                                                            {count}
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div>
                                    <div className="text-xs font-semibold text-zinc-300 mb-2 sm:mb-2.5">Город</div>
                                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                        {availableCities.map((c) => {
                                            const active = city === c;
                                            return (
                                                <button
                                                    key={c || 'all'}
                                                    type="button"
                                                    onClick={() => handleSelectCity(c)}
                                                    className={`btn-graphite px-3 sm:px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium cursor-pointer border ${
                                                        active
                                                            ? 'bg-gradient-to-b from-white to-zinc-200 text-zinc-950 border-white shadow-sm'
                                                            : 'bg-zinc-900/90 border-white/[0.07] text-zinc-300 hover:text-white hover:border-zinc-600'
                                                    }`}
                                                >
                                                    {c === '' ? 'Все города' : c}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Price & Toggles */}
                                <div className="pt-4 border-t border-white/[0.07] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="text-xs font-semibold text-zinc-300">Цена, BYN:</span>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="От"
                                                value={minPrice}
                                                onChange={(e) => setMinPrice(e.target.value)}
                                                className="w-24 bg-[#111114] border border-white/[0.08] rounded-xl px-3 py-2 text-base sm:text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                            <span className="text-zinc-500">—</span>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="До"
                                                value={maxPrice}
                                                onChange={(e) => setMaxPrice(e.target.value)}
                                                className="w-24 bg-[#111114] border border-white/[0.08] rounded-xl px-3 py-2 text-base sm:text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            {[
                                                { label: 'До 50', min: '', max: '50' },
                                                { label: '50–200', min: '50', max: '200' },
                                                { label: '200+', min: '200', max: '' },
                                            ].map((preset) => {
                                                const active =
                                                    minPrice === preset.min && maxPrice === preset.max;
                                                return (
                                                    <button
                                                        key={preset.label}
                                                        type="button"
                                                        onClick={() => {
                                                            if (active) {
                                                                setMinPrice('');
                                                                setMaxPrice('');
                                                            } else {
                                                                setMinPrice(preset.min);
                                                                setMaxPrice(preset.max);
                                                            }
                                                        }}
                                                        className={`btn-graphite px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer tabular-nums ${
                                                            active
                                                                ? 'border-white bg-gradient-to-b from-white to-zinc-200 text-zinc-950 font-semibold'
                                                                : 'border-white/[0.07] bg-zinc-900/90 text-zinc-300 hover:text-white hover:border-zinc-600'
                                                        }`}
                                                    >
                                                        {preset.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setOnlyWithPhoto((p) => !p)}
                                            className={`btn-graphite inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                                                onlyWithPhoto
                                                    ? 'border-white bg-gradient-to-b from-white to-zinc-200 text-zinc-950 font-semibold'
                                                    : 'border-white/[0.07] bg-zinc-900/90 text-zinc-300 hover:text-white hover:border-zinc-600'
                                            }`}
                                        >
                                            <Camera size={13} />
                                            <span>Только с фото</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setOnlyNew((p) => !p)}
                                            className={`btn-graphite inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                                                onlyNew
                                                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                                    : 'border-white/[0.07] bg-zinc-900/90 text-zinc-300 hover:text-white hover:border-zinc-600'
                                            }`}
                                        >
                                            <Sparkles size={13} />
                                            <span>За 24 часа</span>
                                        </button>

                                        {isAuthenticated && (
                                            <button
                                                type="button"
                                                onClick={() => setHideOwn((p) => !p)}
                                                className={`btn-graphite inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                                                    hideOwn
                                                        ? 'border-white bg-gradient-to-b from-white to-zinc-200 text-zinc-950 font-semibold'
                                                        : 'border-white/[0.07] bg-zinc-900/90 text-zinc-300 hover:text-white hover:border-zinc-600'
                                                }`}
                                            >
                                                <EyeOff size={13} />
                                                <span>Скрыть мои</span>
                                            </button>
                                        )}

                                        {hasActiveFilters && (
                                            <button
                                                type="button"
                                                onClick={handleResetAllFilters}
                                                className="group inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:text-white transition cursor-pointer"
                                            >
                                                <RotateCcw
                                                    size={13}
                                                    className="transition-transform duration-300 group-hover:-rotate-90 group-active:-rotate-90"
                                                />
                                                <span>Сбросить</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {!loading && (filteredProducts.length > 0 || hasActiveFilters) && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm sm:text-xs text-zinc-400">
                                <span className="tabular-nums">
                                    Найдено{' '}
                                    <strong className="text-zinc-100 font-semibold">
                                        {filteredProducts.length}
                                    </strong>{' '}
                                    {filteredProducts.length === 1
                                        ? 'объявление'
                                        : filteredProducts.length >= 2 && filteredProducts.length <= 4
                                            ? 'объявления'
                                            : 'объявлений'}
                                    {appliedKeyword && (
                                        <span>
                                            {' '}
                                            по запросу <span className="text-white">«{appliedKeyword}»</span>
                                        </span>
                                    )}
                                </span>

                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={handleResetAllFilters}
                                        className="group inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white transition cursor-pointer"
                                    >
                                        <RotateCcw
                                            size={12}
                                            className="transition-transform duration-300 group-hover:-rotate-90 group-active:-rotate-90"
                                        />
                                        <span>Сбросить всё</span>
                                    </button>
                                )}
                            </div>
                        )}

                        {loading ? (
                            <CatalogSkeleton viewMode={viewMode} />
                        ) : catalogError ? (
                            <div className="mt-8 py-20 px-4 text-center rounded-3xl border border-dashed border-white/[0.1] bg-gradient-to-b from-[#141418]/60 to-[#0c0c0f]/60">
                                <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-b from-zinc-800 to-zinc-900 border border-white/[0.1] flex items-center justify-center text-zinc-300 mb-3">
                                    <PackageOpen size={26} />
                                </div>
                                <h3 className="text-base font-semibold text-white">
                                    Не удалось загрузить каталог
                                </h3>
                                <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto leading-relaxed">
                                    Сервер ещё запускается после обновления или временно недоступен.
                                </p>
                                <div className="mt-5">
                                    <button
                                        type="button"
                                        onClick={refreshCatalog}
                                        className="group btn-sheen inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 text-xs font-semibold shadow-[0_2px_16px_rgba(255,255,255,0.12)] cursor-pointer"
                                    >
                                        <RotateCcw
                                            size={14}
                                            className="transition-transform duration-300 group-hover:-rotate-90 group-active:-rotate-90"
                                        />
                                        <span>Повторить</span>
                                    </button>
                                </div>
                            </div>
                        ) : filteredProducts.length === 0 ? (
                            <div className="mt-8 py-20 px-4 text-center rounded-3xl border border-dashed border-white/[0.1] bg-gradient-to-b from-[#141418]/60 to-[#0c0c0f]/60">
                                <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-b from-zinc-800 to-zinc-900 border border-white/[0.1] flex items-center justify-center text-zinc-300 mb-3">
                                    <PackageOpen size={26} />
                                </div>
                                <h3 className="text-base font-semibold text-white">Объявлений пока нет</h3>
                                <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto leading-relaxed">
                                    {hasActiveFilters
                                        ? 'По выбранным параметрам ничего не найдено. Попробуйте ослабить фильтры.'
                                        : 'Станьте первым, кто разместит здесь крутой товар.'}
                                </p>
                                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                                    {hasActiveFilters && (
                                        <button
                                            type="button"
                                            onClick={handleResetAllFilters}
                                            className="btn-graphite px-4 py-2.5 rounded-xl border border-white/[0.1] bg-zinc-900 text-xs font-medium text-white hover:border-zinc-500 cursor-pointer"
                                        >
                                            Сбросить фильтры
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => (isAuthenticated ? setIsCreateOpen(true) : setIsAuthOpen(true))}
                                        className="group btn-sheen inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 text-xs font-semibold shadow-[0_2px_16px_rgba(255,255,255,0.12)] cursor-pointer"
                                    >
                                        <Plus size={14} className="transition-transform duration-300 group-hover:rotate-90 group-active:rotate-90" />
                                        <span>Подать объявление</span>
                                    </button>
                                </div>
                            </div>
                        ) : viewMode === 'list' ? (
                            <div className="space-y-2.5 sm:space-y-3 mt-4 sm:mt-5">
                                {filteredProducts.map((p) => (
                                    <ProductCard
                                        key={p.id}
                                        product={p}
                                        viewMode="list"
                                        isCompared={compareItems.some((i) => i.id === p.id)}
                                        onToggleCompare={handleToggleCompare}
                                        onClick={() => handleOpenProduct(p)}
                                        onSellerClick={(nick) => setSelectedSellerNick(nick)}
                                        onOpenCart={() => setIsCartOpen(true)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4 mt-4 sm:mt-5">
                                {filteredProducts.map((p) => (
                                    <ProductCard
                                        key={p.id}
                                        product={p}
                                        viewMode="grid"
                                        isCompared={compareItems.some((i) => i.id === p.id)}
                                        onToggleCompare={handleToggleCompare}
                                        onClick={() => handleOpenProduct(p)}
                                        onSellerClick={(nick) => setSelectedSellerNick(nick)}
                                        onOpenCart={() => setIsCartOpen(true)}
                                    />
                                ))}
                            </div>
                        )}

                        {/* Recently Viewed Strip */}
                        {recentItems.length > 0 && (
                            <section className="mt-14 pt-8 border-t border-white/[0.08]">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-2">
                                        <Clock size={16} className="text-zinc-400" />
                                        <h2 className="text-sm sm:text-base font-bold text-white">
                                            Вы недавно смотрели
                                        </h2>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={clearRecent}
                                        className="text-xs text-zinc-400 hover:text-white transition cursor-pointer"
                                    >
                                        Очистить
                                    </button>
                                </div>

                                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                                    {recentItems.map((item) => {
                                        const photo = item.previewImageId
                                            ? imageApi.getUrl(item.previewImageId)
                                            : NO_PHOTO;
                                        const sold = isProductSold(item);
                                        return (
                                            <div
                                                key={item.id}
                                                onClick={() => handleOpenProduct(item)}
                                                className="w-36 sm:w-40 flex-shrink-0 group border border-white/[0.07] bg-[#141418] hover:bg-[#19191f] hover:border-zinc-600 rounded-xl p-2 transition-[background-color,border-color,transform] duration-200 active:scale-[0.98] touch-manipulation cursor-pointer"
                                            >
                                                <div className="relative aspect-square rounded-lg overflow-hidden bg-[#121216] mb-2 transform-gpu">
                                                    <SmartImage
                                                        key={`${photo}-${catalogSyncKey}`}
                                                        src={photo}
                                                        alt={item.title}
                                                        className={`w-full h-full object-cover ${
                                                            sold
                                                                ? 'blur-[2px] scale-[1.03] group-hover:scale-[1.07] group-active:scale-[1.07]'
                                                                : 'scale-100 group-hover:scale-[1.05] group-active:scale-[1.05]'
                                                        }`}
                                                    />
                                                    {sold && (
                                                        <div className="absolute inset-0 rounded-lg bg-black/55 flex items-center justify-center">
                                                            <span className="text-[11px] font-medium text-zinc-100 bg-zinc-950/90 border border-white/15 px-2 py-0.5 rounded-md">
                                                                Продано
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                                <p className="text-xs font-medium text-zinc-200 group-hover:text-white truncate">
                                                    {item.title}
                                                </p>
                                                <p className="text-xs font-bold text-white mt-0.5 tabular-nums">
                                                    {formatPrice(item.price)}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        )}
                    </main>

                    <Footer
                        onOpenTerms={() => setIsTermsOpen(true)}
                        onOpenCreate={() => (isAuthenticated ? setIsCreateOpen(true) : setIsAuthOpen(true))}
                    />
                </div>
            )}

            <AuthModal
                isOpen={isAuthOpen}
                onClose={() => setIsAuthOpen(false)}
                onOpenTerms={() => setIsTermsOpen(true)}
            />

            {(isCreateOpen || editingProduct) && (
                <CreateProductModal
                    isOpen
                    product={editingProduct}
                    onClose={() => {
                        setIsCreateOpen(false);
                        setEditingProduct(null);
                    }}
                    onSaved={handleProductSaved}
                />
            )}

            <CartModal
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                onPurchased={handlePurchased}
                onOpenAuth={() => setIsAuthOpen(true)}
                onSelectProduct={handleOpenProduct}
                onOpenOrders={() => openProfile('orders')}
            />

            <FavoritesDrawer
                isOpen={isFavoritesOpen}
                onClose={() => setIsFavoritesOpen(false)}
                onSelectProduct={handleOpenProduct}
                onOpenCart={() => setIsCartOpen(true)}
            />

            <CompareModal
                items={compareItems}
                isOpen={isCompareOpen}
                onClose={() => setIsCompareOpen(false)}
                onRemoveItem={(id) => setCompareItems((prev) => prev.filter((i) => i.id !== id))}
                onClearAll={() => {
                    setCompareItems([]);
                    setIsCompareOpen(false);
                }}
                onSelectProduct={handleOpenProduct}
            />

            <ProductDetailModal
                key={`product-${selectedProduct?.id ?? 'closed'}-${selectedProduct?.imageIds?.join(',') ?? ''}`}
                product={selectedProduct}
                similarProducts={similarProducts}
                isOpen={Boolean(selectedProduct)}
                isCompared={
                    selectedProduct ? compareItems.some((i) => i.id === selectedProduct.id) : false
                }
                onToggleCompare={handleToggleCompare}
                onClose={handleCloseProductDetail}
                onEditProduct={setEditingProduct}
                isEditing={Boolean(editingProduct)}
                onPurchased={handlePurchased}
                onOpenAuth={() => setIsAuthOpen(true)}
                onOpenCart={() => setIsCartOpen(true)}
                onSellerClick={(nick) => {
                    if (selectedSellerNick && selectedSellerNick.toLowerCase() === nick.toLowerCase()) {
                        return;
                    }
                    setSelectedSellerNick(nick);
                }}
                onSelectProduct={handleOpenProduct}
            />

            <SellerModal
                key={`seller-${selectedSellerNick ?? 'closed'}`}
                nickName={selectedSellerNick}
                isOpen={Boolean(selectedSellerNick)}
                onClose={() => setSelectedSellerNick(null)}
                onSelectProduct={handleSelectProductFromSeller}
                catalogProducts={products}
                onOpenAuth={() => setIsAuthOpen(true)}
                hasOverlayAbove={
                    Boolean(selectedProduct) ||
                    Boolean(editingProduct) ||
                    isAuthOpen ||
                    isCartOpen ||
                    isFavoritesOpen ||
                    isTermsOpen
                }
                refreshTrigger={catalogSyncKey}
            />

            <TermsModal isOpen={isTermsOpen} onClose={() => setIsTermsOpen(false)} />
        </div>
    );
}
