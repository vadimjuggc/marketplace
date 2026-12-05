export const NO_PHOTO =
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'><rect width='100%' height='100%' fill='%23121215'/><rect x='240' y='230' width='120' height='95' rx='14' fill='none' stroke='%233f3f46' stroke-width='4'/><circle cx='275' cy='262' r='10' fill='%233f3f46'/><path d='M252 312 L288 278 L315 302 L332 286 L348 312 Z' fill='%233f3f46'/><text x='50%' y='370' dominant-baseline='middle' text-anchor='middle' fill='%2352525b' font-family='sans-serif' font-size='16' font-weight='600' letter-spacing='2'>НЕТ ФОТО</text></svg>";

export const POPULAR_CITIES = [
    'Минск',
    'Гродно',
    'Брест',
    'Витебск',
    'Гомель',
    'Могилев',
    'Орша',
    'Слоним',
    'Барановичи',
    'Пинск',
    'Полоцк',
    'Бобруйск',
    'Солигорск',
    'Новополоцк',
];

export const ORDER_STATUS_META = {
    CREATED: {
        label: 'Оформлен',
        badgeClass: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
        dotClass: 'bg-sky-400',
    },
    PAID: {
        label: 'Оплачен',
        badgeClass: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
        dotClass: 'bg-emerald-400',
    },
    COMPLETED: {
        label: 'Завершён',
        badgeClass: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
        dotClass: 'bg-emerald-400',
    },
    CANCELLED: {
        label: 'Отменён',
        badgeClass: 'bg-red-500/10 text-red-300 border-red-500/25',
        dotClass: 'bg-red-400',
    },
};

export const CATEGORIES = [
    { id: 'all', label: 'Все категории', keywords: [] },
    {
        id: 'clothing',
        label: 'Одежда',
        keywords: [
            'куртк', 'худи', 'свитшот', 'футболк', 'джинс', 'брюк', 'штаны', 'пальто',
            'пуховик', 'рубашк', 'свитер', 'кофт', 'костюм', 'платье', 'шорты', 'ветровк',
            'зипк', 'анорак', 'жилет', 'кепк', 'шапк', 'одежд', 'hoodie', 'jacket', 'tee',
        ],
    },
    {
        id: 'shoes',
        label: 'Обувь',
        keywords: [
            'кроссов', 'кеды', 'ботин', 'туфл', 'сапог', 'сланц', 'обув', 'nike',
            'adidas', 'new balance', 'jordan', 'dunk', 'yeezy', 'salomon', 'vans', 'converse',
        ],
    },
    {
        id: 'tech',
        label: 'Техника',
        keywords: [
            'iphone', 'айфон', 'samsung', 'xiaomi', 'телефон', 'смартфон', 'ноут', 'macbook',
            'компьютер', 'пк', 'монитор', 'клавиатур', 'мыш', 'наушник', 'airpods', 'камер',
            'фотоаппарат', 'приставк', 'ps5', 'ps4', 'xbox', 'nintendo', 'часы', 'apple watch',
            'планшет', 'ipad', 'видеокарт', 'ssd', 'роутер', 'колонк',
        ],
    },
    {
        id: 'accessories',
        label: 'Аксессуары',
        keywords: [
            'сумк', 'рюкзак', 'кошел', 'ремень', 'очки', 'кольц', 'цеп', 'браслет',
            'украшен', 'шарф', 'перчатк', 'барсетк', 'чехол', 'портмоне', 'аксессуар',
        ],
    },
    {
        id: 'home',
        label: 'Дом и быт',
        keywords: [
            'стол', 'стул', 'ламп', 'кресл', 'диван', 'посуд', 'кофевар', 'пылесос',
            'книг', 'декор', 'картин', 'светильник', 'полк', 'интерьер', 'техника для дома',
        ],
    },
    {
        id: 'hobby',
        label: 'Спорт и хобби',
        keywords: [
            'велосипед', 'самокат', 'скейт', 'гитар', 'синтезатор', 'винил', 'пластинк',
            'мяч', 'гантел', 'тренажер', 'ролик', 'лыж', 'сноуборд', 'игр', 'конструктор',
            'lego', 'настол', 'комикс',
        ],
    },
];

export function matchProductCategory(product, categoryId) {
    if (!categoryId || categoryId === 'all') return true;
    const category = CATEGORIES.find((c) => c.id === categoryId);
    if (!category || category.keywords.length === 0) return true;

    const haystack = `${product?.title || ''} ${product?.description || ''}`.toLowerCase();
    return category.keywords.some((kw) => haystack.includes(kw));
}

function extractSearchWords(text) {
    return (text || '')
        .toLowerCase()
        .replace(/[^a-zа-яё0-9\s]/gi, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3);
}

export function findSimilarProducts(products, current, limit = 3) {
    if (!Array.isArray(products) || !current?.id) return [];

    const currentCats = CATEGORIES.filter(
        (c) => c.id !== 'all' && matchProductCategory(current, c.id)
    ).map((c) => c.id);
    const currentWords = new Set(extractSearchWords(current.title));
    const currentPrice = Number(current.price || 0);
    const currentCity = (current.city || '').trim().toLowerCase();
    const currentSeller = (current.sellerNickName || '').trim().toLowerCase();

    return products
        .filter((p) => p.id !== current.id)
        .map((p) => {
            const candidateText = `${p.title || ''} ${p.description || ''}`;
            const candidateWords = extractSearchWords(candidateText);
            const sharedWords = candidateWords.filter((w) => currentWords.has(w)).length;
            const sameCategory = currentCats.some((catId) => matchProductCategory(p, catId));
            const sameCity = Boolean(currentCity) && (p.city || '').trim().toLowerCase() === currentCity;
            const sameSeller =
                Boolean(currentSeller) && (p.sellerNickName || '').trim().toLowerCase() === currentSeller;

            const price = Number(p.price || 0);
            const closePrice =
                currentPrice > 0 &&
                price > 0 &&
                Math.abs(price - currentPrice) <= Math.max(20, currentPrice * 0.45);

            const isRelevant = sharedWords > 0 || sameCategory || (sameCity && closePrice);
            if (!isRelevant) return { product: p, score: 0, priceDiff: Infinity };

            const score =
                sharedWords * 6 +
                (sameCategory ? 4 : 0) +
                (closePrice ? 2 : 0) +
                (sameCity ? 1 : 0) +
                (sameSeller ? 1 : 0);

            return {
                product: p,
                score,
                priceDiff: Math.abs(price - currentPrice),
            };
        })
        .filter((item) => item.score >= 3)
        .sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return a.priceDiff - b.priceDiff;
        })
        .slice(0, limit)
        .map((item) => item.product);
}

export function isProductSold(product) {
    return Boolean(product?.sold ?? product?.isSold);
}

export function isOwnProduct(product, user) {
    if (!user?.nickName || !product?.sellerNickName) return false;
    return user.nickName.toLowerCase() === product.sellerNickName.toLowerCase();
}

export function formatPrice(value) {
    const num = Number(value);
    if (Number.isNaN(num)) return `${value ?? 0} BYN`;
    const formatted = new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
        maximumFractionDigits: 2,
    }).format(num);
    return `${formatted} BYN`;
}

export function isNewListing(dateStr) {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return false;
    const diffMs = Date.now() - date.getTime();
    return diffMs >= 0 && diffMs < 24 * 60 * 60 * 1000;
}

export function formatRelativeDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return '';

    const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSeconds < 60) return 'Только что';
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes} мин назад`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} ч назад`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Вчера';
    if (diffDays < 7) return `${diffDays} дн назад`;

    return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short',
    });
}

export function formatFullDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function extractErrorMessage(err, fallback = 'Произошла ошибка') {
    const data = err?.response?.data;
    if (typeof data === 'string' && data.trim()) return data;
    if (data?.message) return data.message;
    if (data && typeof data === 'object') {
        const values = Object.values(data).filter((v) => typeof v === 'string' && v.trim());
        if (values.length > 0) return values[0];
    }
    if (err?.message === 'Network Error') {
        return 'Нет связи с сервером. Проверьте подключение.';
    }
    return fallback;
}
