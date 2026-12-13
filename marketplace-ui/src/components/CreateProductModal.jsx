import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Upload, Trash2, Pin, MapPin, Sparkles } from 'lucide-react';
import { imageApi, productApi } from '../api/endpoints';
import { useToast } from '../hooks/useToast';
import { useModalAnimation } from '../hooks/useModalAnimation';
import { POPULAR_CITIES, extractErrorMessage } from '../utils/formatters';
import { compressImageFile } from '../utils/imageCompression';

const MAX_IMAGES = 5;
const QUICK_TAGS = [
    'Новое с биркой',
    'Отличное состояние',
    'Без дефектов',
    'Торг уместен',
    'Отправлю почтой / Европочтой',
];

const INITIAL_FORM_DATA = {
    title: '',
    description: '',
    price: '',
    city: '',
};

function getExistingPhotos(product) {
    const imageIds = product?.imageIds?.length
        ? product.imageIds
        : [product?.previewImageId].filter(Boolean);
    return imageIds.map((id) => ({ id, url: imageApi.getUrl(id) }));
}

export default function CreateProductModal({ isOpen, onClose, onSaved, product }) {
    const { toast } = useToast();
    const isEditing = Boolean(product);
    const descriptionLimit = isEditing ? 2000 : 1000;
    const [formData, setFormData] = useState(() => product ? {
        title: product.title ?? '',
        description: product.description ?? '',
        price: String(product.price ?? ''),
        city: product.city ?? '',
    } : INITIAL_FORM_DATA);
    const [photos, setPhotos] = useState(() => getExistingPhotos(product));
    const [coverIndex, setCoverIndex] = useState(() =>
        Math.max(0, product?.imageIds?.indexOf(product.previewImageId) ?? 0)
    );
    const [isDragging, setIsDragging] = useState(false);
    const [preparingPhotos, setPreparingPhotos] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const objectUrlsRef = useRef(new Set());
    const dialogRef = useRef(null);

    const [showCitySuggestions, setShowCitySuggestions] = useState(false);
    const cityWrapperRef = useRef(null);

    const { shouldRender, isVisible, isClosing, handleClose } = useModalAnimation(isOpen, onClose, 260);
    const isBusy = loading || preparingPhotos || isClosing;
    const cancel = useCallback(() => {
        if (!isBusy) handleClose();
    }, [isBusy, handleClose]);

    useEffect(() => {
        const trigger = document.activeElement;
        dialogRef.current?.focus();
        return () => trigger?.focus();
    }, []);

    useEffect(() => {
        const urls = objectUrlsRef.current;
        return () => {
            urls.forEach((url) => URL.revokeObjectURL(url));
            urls.clear();
        };
    }, []);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (cityWrapperRef.current && !cityWrapperRef.current.contains(e.target)) {
                setShowCitySuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                cancel();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, cancel]);

    if (!shouldRender) return null;

    const handleCityChange = (e) => {
        const value = e.target.value;
        if (/^[\p{L}\s-]*$/u.test(value)) {
            setFormData((prev) => ({ ...prev, city: value }));
            setShowCitySuggestions(true);
        }
    };

    const handleSelectCity = (selectedCity) => {
        setFormData((prev) => ({ ...prev, city: selectedCity }));
        setShowCitySuggestions(false);
    };

    const filteredCities = POPULAR_CITIES.filter((c) =>
        c.toLowerCase().includes(formData.city.trim().toLowerCase())
    );

    const processIncomingFiles = async (incoming) => {
        if (isBusy || incoming.length === 0) return;
        const validImages = incoming.filter((f) => f.type.startsWith('image/'));
        if (validImages.length !== incoming.length) {
            setError('Допускаются только файлы изображений');
        }
        if (!validImages.length) return;

        if (photos.length + validImages.length > MAX_IMAGES) {
            setError(`Максимум можно загрузить ${MAX_IMAGES} фото`);
            return;
        }

        if (validImages.length === incoming.length) setError('');
        setPreparingPhotos(true);
        try {
            const prepared = await Promise.all(validImages.map((file) => compressImageFile(file)));
            const newPhotos = prepared.map((file) => {
                const url = URL.createObjectURL(file);
                objectUrlsRef.current.add(url);
                return { file, url };
            });
            setPhotos((prev) => [...prev, ...newPhotos]);
        } catch {
            setError('Не удалось подготовить фотографии');
        } finally {
            setPreparingPhotos(false);
        }
    };

    const handleImageChange = (e) => {
        const files = Array.from(e.target.files || []);
        processIncomingFiles(files);
        e.target.value = '';
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const files = Array.from(e.dataTransfer?.files || []);
        processIncomingFiles(files);
    };

    const handleRemoveImage = (indexToRemove) => {
        const { url } = photos[indexToRemove];
        if (objectUrlsRef.current.delete(url)) URL.revokeObjectURL(url);
        setPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));

        if (coverIndex === indexToRemove) {
            setCoverIndex(0);
        } else if (coverIndex > indexToRemove) {
            setCoverIndex(coverIndex - 1);
        }
    };

    const handleAddQuickTag = (tag) => {
        setFormData((prev) => {
            const current = prev.description.trim();
            if (current.toLowerCase().includes(tag.toLowerCase())) return prev;
            const nextDesc = current ? `${current}\n• ${tag}` : `• ${tag}`;
            return nextDesc.length <= descriptionLimit ? { ...prev, description: nextDesc } : prev;
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isBusy) return;

        const cleanTitle = formData.title.trim();
        const cleanCity = formData.city.trim();
        const numericPrice = Number(formData.price);

        if (cleanTitle.length < 3) {
            setError('Название должно содержать минимум 3 символа');
            return;
        }
        if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
            setError('Укажите корректную цену больше 0 BYN');
            return;
        }
        if (cleanCity.length < 3) {
            setError('Название города должно содержать минимум 3 символа');
            return;
        }
        if (photos.length === 0 && (!isEditing || product.previewImageId || product.imageIds?.length)) {
            setError('Прикрепите хотя бы одну фотографию товара');
            return;
        }

        setLoading(true);
        setError('');

        const body = new FormData();
        body.append('title', cleanTitle);
        if (formData.description.trim()) {
            body.append('description', formData.description.trim());
        }
        body.append('price', formData.price);
        body.append('city', cleanCity);

        const cover = photos[coverIndex];
        if (cover?.id) body.append('coverImageId', cover.id);
        if (cover?.file) body.append('images', cover.file);
        for (const photo of photos) {
            if (photo.id) body.append('retainedImageIds', photo.id);
            if (photo.file && photo !== cover) body.append('images', photo.file);
        }

        try {
            const { data } = isEditing
                ? await productApi.update(product.id, body)
                : await productApi.create(body);
            toast.success(isEditing ? 'Изменения сохранены' : 'Объявление успешно опубликовано!');
            handleClose(() => onSaved?.(data));
        } catch (err) {
            setError(extractErrorMessage(err, isEditing
                ? 'Не удалось сохранить изменения'
                : 'Не удалось опубликовать товар'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            onClick={cancel}
            className={`fixed inset-0 ${isEditing ? 'z-[70]' : 'z-50'} flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto overscroll-contain transition-opacity duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
        >
            <div className="fixed inset-x-0 -top-28 -bottom-28 bg-black/80 backdrop-blur-sm" />
            <div
                ref={dialogRef}
                role="dialog"
                tabIndex={-1}
                aria-modal="true"
                aria-labelledby="product-form-title"
                onClick={(e) => e.stopPropagation()}
                className={`relative z-10 w-full max-w-lg border border-white/[0.1] bg-gradient-to-b from-[#16161b] to-[#0b0b0e] p-4 sm:p-6 rounded-2xl shadow-2xl my-auto outline-none transform-gpu will-change-transform transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
                }`}
            >
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                    <div>
                        <h2 id="product-form-title" className="text-xl font-bold tracking-tight text-white">
                            {isEditing ? 'Редактировать объявление' : 'Новое объявление'}
                        </h2>
                        {!isEditing && (
                            <p className="text-xs text-zinc-400 mt-0.5">
                                Добавьте фото и описание, чтобы быстрее найти покупателя
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={cancel}
                        disabled={isBusy}
                        aria-label="Закрыть"
                        className="btn-graphite p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                {error && (
                    <div role="alert" className="mt-4 p-3 rounded-xl bg-red-950/60 border border-red-700/70 text-red-200 text-xs">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5">
                    <fieldset disabled={isBusy} className="min-w-0 space-y-4">
                        <div
                            onDragOver={(e) => {
                                e.preventDefault();
                                if (!isBusy) setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                            className={`rounded-2xl p-3.5 border transition ${
                                isDragging
                                    ? 'border-white/50 bg-zinc-800/50'
                                    : 'border-white/[0.08] bg-[#111115]'
                            }`}
                        >
                            <div className="flex justify-between items-center mb-2.5">
                                <label className="text-xs font-semibold text-zinc-200">
                                    Фотографии{' '}
                                    <span className="text-zinc-300 font-semibold tabular-nums ml-1">
                                        {photos.length} из {MAX_IMAGES}
                                    </span>
                                </label>
                                <span className="text-xs text-zinc-400">
                                    {preparingPhotos ? 'Подготовка фото…' : 'Перетащите фото сюда'}
                                </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
                                {photos.map((photo, idx) => {
                                    const isCover = coverIndex === idx;

                                    return (
                                        <div
                                            key={photo.url}
                                            className={`relative aspect-square rounded-xl overflow-hidden border bg-[#08080a] group transition ${
                                                isCover ? 'border-white ring-1 ring-white/40' : 'border-white/10'
                                            }`}
                                        >
                                            <img
                                                src={photo.url}
                                                alt={`Фото ${idx + 1}`}
                                                className="w-full h-full object-cover"
                                            />

                                            <button
                                                type="button"
                                                onClick={() => setCoverIndex(idx)}
                                                title={isCover ? 'Главное фото' : 'Сделать обложкой'}
                                                className={`absolute top-1.5 left-1.5 px-1.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
                                                    isCover
                                                        ? 'bg-white text-zinc-950 shadow'
                                                        : 'bg-black/70 text-zinc-200 hover:text-white hover:bg-black opacity-85 group-hover:opacity-100'
                                                }`}
                                            >
                                                <Pin size={12} className={isCover ? 'fill-zinc-950' : ''} />
                                                {isCover && (
                                                    <span className="text-xs font-medium pr-0.5 select-none">
                                                        Обложка
                                                    </span>
                                                )}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleRemoveImage(idx)}
                                                className="absolute top-1.5 right-1.5 p-1.5 bg-black/75 hover:bg-red-600 rounded-lg text-zinc-200 hover:text-white transition cursor-pointer opacity-85 group-hover:opacity-100"
                                                title="Удалить фото"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    );
                                })}

                                {photos.length < MAX_IMAGES && (
                                    <div className="group border border-dashed border-zinc-700 rounded-xl p-2 text-center hover:border-zinc-400 hover:bg-white/[0.03] transition relative flex flex-col items-center justify-center aspect-square bg-[#15151a] cursor-pointer">
                                        <Upload size={20} className="mb-1.5 text-zinc-300 transition-transform duration-200 group-hover:-translate-y-0.5" />
                                        <span className="text-xs text-zinc-200 font-medium">+ Добавить</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            multiple
                                            aria-label="Добавить фотографии"
                                            onChange={handleImageChange}
                                            className="absolute inset-0 opacity-0 cursor-pointer"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="listing-title" className="text-xs font-semibold text-zinc-300">Название товара</label>
                                <span className="text-xs text-zinc-400 tabular-nums">
                                    {formData.title.length} / 100
                                </span>
                            </div>
                            <input
                                id="listing-title"
                                required
                                maxLength={100}
                                type="text"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                className="w-full bg-[#111115] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-base sm:text-sm focus:outline-none focus:border-zinc-500 transition"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                            <div>
                                <label htmlFor="listing-price" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                                    Цена (BYN)
                                </label>
                                <input
                                    id="listing-price"
                                    required
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={formData.price}
                                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                    className="w-full bg-[#111115] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-base sm:text-sm placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                    placeholder="Например, 120"
                                />
                            </div>

                            <div className="relative" ref={cityWrapperRef}>
                                <label htmlFor="listing-city" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                                    Город
                                </label>
                                <div className="relative">
                                    <input
                                        id="listing-city"
                                        required
                                        type="text"
                                        maxLength={50}
                                        value={formData.city}
                                        onChange={handleCityChange}
                                        onFocus={() => setShowCitySuggestions(true)}
                                        className="w-full bg-[#111115] border border-white/[0.08] rounded-xl pl-9 pr-4 py-3 text-white text-base sm:text-sm placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition"
                                        placeholder="Введите город"
                                        autoComplete="off"
                                    />
                                    <MapPin
                                        size={15}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                                    />
                                </div>

                                {showCitySuggestions && filteredCities.length > 0 && (
                                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-[#16161b] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden z-20 max-h-48 overflow-y-auto">
                                        {filteredCities.map((city) => (
                                            <button
                                                key={city}
                                                type="button"
                                                onClick={() => handleSelectCity(city)}
                                                className="w-full text-left px-3.5 py-2 text-xs text-zinc-200 hover:text-white hover:bg-white/[0.08] transition flex items-center justify-between cursor-pointer"
                                            >
                                                <span>{city}</span>
                                                {formData.city.toLowerCase() === city.toLowerCase() && (
                                                    <span className="text-xs text-zinc-400 font-medium">
                                                        выбрано
                                                    </span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="listing-description" className="text-xs font-semibold text-zinc-300">Описание</label>
                                <span className="text-xs text-zinc-400 tabular-nums">
                                    {formData.description.length} / {descriptionLimit}
                                </span>
                            </div>
                            <textarea
                                id="listing-description"
                                rows={3}
                                maxLength={descriptionLimit}
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full bg-[#111115] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-base sm:text-sm placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition resize-none"
                                placeholder="Состояние, замеры, комплектация, нюансы..."
                            />
                            <div className="flex flex-wrap gap-1.5 mt-2">
                                {QUICK_TAGS.map((tag) => (
                                    <button
                                        key={tag}
                                        type="button"
                                        onClick={() => handleAddQuickTag(tag)}
                                        className="btn-graphite inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16161b] border border-white/[0.08] text-xs text-zinc-300 hover:text-white hover:border-zinc-500 cursor-pointer"
                                    >
                                        <Sparkles size={11} className="text-zinc-400" />
                                        <span>{tag}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className={`pt-2 ${isEditing ? 'grid grid-cols-2 gap-2.5' : ''}`}>
                            {isEditing && (
                                <button
                                    type="button"
                                    onClick={cancel}
                                    className="btn-graphite py-3 rounded-xl border border-white/10 bg-[#18181d] text-zinc-200 font-semibold hover:border-zinc-500 disabled:opacity-50 cursor-pointer"
                                >
                                    Отмена
                                </button>
                            )}
                            <button
                                type="submit"
                                className="btn-sheen w-full bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 font-semibold py-3 rounded-xl hover:brightness-105 transition disabled:opacity-50 cursor-pointer shadow-[0_2px_18px_rgba(255,255,255,0.12)]"
                            >
                                {isEditing
                                    ? (loading ? 'Сохранение…' : 'Сохранить')
                                    : (loading ? 'Публикация…' : 'Опубликовать объявление')}
                            </button>
                        </div>
                    </fieldset>
                </form>
            </div>
        </div>
    );
}
