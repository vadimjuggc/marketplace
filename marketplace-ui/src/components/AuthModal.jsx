import { useState, useEffect, useCallback } from 'react';
import { X, Eye, EyeOff, Mail, ArrowLeft, RotateCw } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useModalAnimation } from '../hooks/useModalAnimation';
import { extractErrorMessage } from '../utils/formatters';

const INITIAL_FORM_DATA = {
    identifier: '',
    nickName: '',
    email: '',
    password: '',
    code: '',
};

export default function AuthModal({ isOpen, onClose, onOpenTerms }) {
    const { login, sendVerificationCode, register } = useAuth();
    const { toast } = useToast();

    const [isRegister, setIsRegister] = useState(false);
    const [registerStep, setRegisterStep] = useState('form');
    const [formData, setFormData] = useState(INITIAL_FORM_DATA);
    const [showPassword, setShowPassword] = useState(false);
    const [agreedToTerms, setAgreedToTerms] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    const resetForm = useCallback(() => {
        setFormData(INITIAL_FORM_DATA);
        setRegisterStep('form');
        setAgreedToTerms(false);
        setShowPassword(false);
        setCooldown(0);
        setError('');
    }, []);

    const { shouldRender, isVisible, handleClose } = useModalAnimation(
        isOpen,
        useCallback(() => {
            resetForm();
            onClose();
        }, [resetForm, onClose]),
        260,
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

    if (!shouldRender) return null;

    const handleSwitchMode = (registerMode) => {
        setIsRegister(registerMode);
        resetForm();
    };

    const requestCode = async () => {
        const res = await sendVerificationCode({
            nickName: formData.nickName.trim(),
            email: formData.email.trim(),
            password: formData.password,
        });
        setCooldown(Number(res?.cooldownSeconds) || 60);
        setRegisterStep('verify');
        toast.success(`Код отправлен на ${formData.email.trim().toLowerCase()}`);
    };

    const handleResendCode = async () => {
        if (cooldown > 0 || loading) return;
        setLoading(true);
        setError('');
        try {
            await requestCode();
        } catch (err) {
            setError(extractErrorMessage(err, 'Не удалось отправить код повторно'));
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!isRegister) {
            setLoading(true);
            setError('');
            try {
                const res = await login({
                    identifier: formData.identifier.trim(),
                    password: formData.password,
                });
                toast.success(`С возвращением, @${res?.nickName}!`);
                handleClose();
            } catch (err) {
                setError(extractErrorMessage(err, 'Неверный логин или пароль'));
            } finally {
                setLoading(false);
            }
            return;
        }

        if (registerStep === 'form') {
            if (formData.nickName.trim().length < 3) {
                setError('Никнейм должен содержать от 3 символов');
                return;
            }
            if (formData.password.length < 6) {
                setError('Пароль должен содержать минимум 6 символов');
                return;
            }
            if (!agreedToTerms) {
                setError('Необходимо принять условия пользовательского соглашения');
                return;
            }

            setLoading(true);
            setError('');
            try {
                await requestCode();
            } catch (err) {
                setError(extractErrorMessage(err, 'Не удалось отправить код на email'));
            } finally {
                setLoading(false);
            }
            return;
        }

        const cleanCode = formData.code.trim();
        if (!/^\d{6}$/.test(cleanCode)) {
            setError('Введите 6-значный код из письма');
            return;
        }

        setLoading(true);
        setError('');
        try {
            const res = await register({
                nickName: formData.nickName.trim(),
                email: formData.email.trim(),
                password: formData.password,
                code: cleanCode,
            });
            toast.success(`Добро пожаловать на Stash, @${res?.nickName || formData.nickName.trim()}!`);
            handleClose();
        } catch (err) {
            setError(extractErrorMessage(err, 'Неверный код подтверждения'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            onClick={() => handleClose()}
            className={`fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 transition-opacity duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
        >
            <div className="fixed inset-x-0 -top-28 -bottom-28 bg-black/80 backdrop-blur-sm" />
            <div
                onClick={(e) => e.stopPropagation()}
                className={`relative z-10 w-full max-w-sm border border-white/[0.1] bg-gradient-to-b from-[#16161b] to-[#0b0b0e] p-5 sm:p-6 rounded-2xl shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain transform-gpu will-change-transform transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
                }`}
            >
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                    <div>
                        <h2 className="text-xl font-bold tracking-normal text-white">
                            {isRegister
                                ? registerStep === 'verify'
                                    ? 'Подтверждение email'
                                    : 'Регистрация'
                                : 'Вход в аккаунт'}
                        </h2>
                        <p className="text-xs text-zinc-400 mt-0.5">
                            {isRegister
                                ? registerStep === 'verify'
                                    ? 'Введите 6-значный код из письма'
                                    : 'Создайте профиль продавца и покупателя'
                                : 'Войдите, чтобы покупать и продавать'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="btn-graphite p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                    >
                        <X size={20} />
                    </button>
                </div>

                {error && (
                    <div className="mt-4 p-3 rounded-xl bg-red-950/60 border border-red-700/70 text-red-200 text-xs">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    {!isRegister ? (
                        <>
                            <div>
                                <label className="block text-xs text-zinc-300 mb-1.5 font-semibold">
                                    Email или Никнейм
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={formData.identifier}
                                    onChange={(e) => setFormData({ ...formData, identifier: e.target.value })}
                                    placeholder="Введите email или никнейм"
                                    className="w-full bg-[#111115] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-base sm:text-sm placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition"
                                />
                            </div>

                            <div>
                                <label className="block text-xs text-zinc-300 mb-1.5 font-semibold">
                                    Пароль
                                </label>
                                <div className="relative">
                                    <input
                                        required
                                        type={showPassword ? 'text' : 'password'}
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        className="w-full bg-[#111115] border border-white/[0.08] rounded-xl pl-4 pr-10 py-3 text-white text-base sm:text-sm focus:outline-none focus:border-zinc-500 transition"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                                        tabIndex={-1}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : registerStep === 'form' ? (
                        <>
                            <div>
                                <label className="block text-xs text-zinc-300 mb-1.5 font-semibold">
                                    Никнейм <span className="text-zinc-500 font-normal">(от 3 символов)</span>
                                </label>
                                <input
                                    required
                                    minLength={3}
                                    maxLength={50}
                                    type="text"
                                    value={formData.nickName}
                                    onChange={(e) => setFormData({ ...formData, nickName: e.target.value })}
                                    className="w-full bg-[#111115] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-base sm:text-sm focus:outline-none focus:border-zinc-500 transition"
                                />
                            </div>

                            <div>
                                <label className="block text-xs text-zinc-300 mb-1.5 font-semibold">Email</label>
                                <input
                                    required
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full bg-[#111115] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-base sm:text-sm focus:outline-none focus:border-zinc-500 transition"
                                />
                            </div>

                            <div>
                                <label className="block text-xs text-zinc-300 mb-1.5 font-semibold">
                                    Пароль <span className="text-zinc-500 font-normal">(от 6 символов)</span>
                                </label>
                                <div className="relative">
                                    <input
                                        required
                                        minLength={6}
                                        type={showPassword ? 'text' : 'password'}
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        className="w-full bg-[#111115] border border-white/[0.08] rounded-xl pl-4 pr-10 py-3 text-white text-base sm:text-sm focus:outline-none focus:border-zinc-500 transition"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                                        tabIndex={-1}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-start gap-2.5 pt-1">
                                <input
                                    id="terms"
                                    type="checkbox"
                                    checked={agreedToTerms}
                                    onChange={(e) => {
                                        setAgreedToTerms(e.target.checked);
                                        if (
                                            e.target.checked &&
                                            error === 'Необходимо принять условия пользовательского соглашения'
                                        ) {
                                            setError('');
                                        }
                                    }}
                                    className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-white/10 bg-[#111115] text-white accent-zinc-200 cursor-pointer"
                                />
                                <label
                                    htmlFor="terms"
                                    className="text-xs leading-tight text-zinc-400 select-none cursor-pointer"
                                >
                                    Я принимаю условия{' '}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (onOpenTerms) onOpenTerms();
                                        }}
                                        className="text-zinc-200 underline hover:text-white cursor-pointer"
                                    >
                                        пользовательского соглашения
                                    </button>{' '}
                                    и согласен на обработку данных
                                </label>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-start gap-3">
                                <Mail size={18} className="text-zinc-300 mt-0.5 flex-shrink-0" />
                                <div className="text-xs text-zinc-300 leading-relaxed min-w-0">
                                    Код отправлен на{' '}
                                    <span className="font-semibold text-white break-all">
                                        {formData.email.trim().toLowerCase()}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs text-zinc-300 mb-1.5 font-semibold">
                                    Код подтверждения
                                </label>
                                <input
                                    required
                                    autoFocus
                                    inputMode="numeric"
                                    maxLength={6}
                                    type="text"
                                    value={formData.code}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            code: e.target.value.replace(/\D/g, '').slice(0, 6),
                                        })
                                    }
                                    className="w-full bg-[#111115] border border-white/[0.1] rounded-xl px-4 py-3 text-center text-xl font-bold tracking-[0.4em] text-white tabular-nums focus:outline-none focus:border-zinc-400 transition"
                                />
                            </div>

                            <div className="flex items-center justify-between text-xs pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setRegisterStep('form');
                                        setError('');
                                    }}
                                    className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition cursor-pointer"
                                >
                                    <ArrowLeft size={13} />
                                    <span>Изменить данные</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleResendCode}
                                    disabled={cooldown > 0 || loading}
                                    className="inline-flex items-center gap-1 text-zinc-300 hover:text-white disabled:text-zinc-500 transition cursor-pointer disabled:cursor-default tabular-nums"
                                >
                                    <RotateCw size={12} />
                                    <span>
                                        {cooldown > 0
                                            ? `Повторно через ${cooldown} с`
                                            : 'Отправить снова'}
                                    </span>
                                </button>
                            </div>
                        </>
                    )}

                    <button
                        type="submit"
                        disabled={
                            loading ||
                            (isRegister && registerStep === 'form' && !agreedToTerms) ||
                            (isRegister && registerStep === 'verify' && formData.code.length !== 6)
                        }
                        className="btn-sheen w-full bg-gradient-to-b from-white via-zinc-100 to-zinc-300 text-zinc-950 font-semibold text-sm py-3 rounded-xl hover:brightness-105 transition disabled:opacity-40 mt-2 cursor-pointer shadow-[0_2px_16px_rgba(255,255,255,0.12)]"
                    >
                        {loading
                            ? 'Загрузка...'
                            : !isRegister
                                ? 'Войти'
                                : registerStep === 'form'
                                    ? 'Получить код на email'
                                    : 'Подтвердить и создать аккаунт'}
                    </button>
                </form>

                <div className="mt-5 text-center text-xs text-zinc-400">
                    {isRegister ? (
                        <span>
                            Уже есть аккаунт?{' '}
                            <button
                                type="button"
                                onClick={() => handleSwitchMode(false)}
                                className="text-zinc-200 underline hover:text-white font-medium cursor-pointer"
                            >
                                Войти
                            </button>
                        </span>
                    ) : (
                        <span>
                            Впервые на Stash?{' '}
                            <button
                                type="button"
                                onClick={() => handleSwitchMode(true)}
                                className="text-zinc-200 underline hover:text-white font-medium cursor-pointer"
                            >
                                Создать аккаунт
                            </button>
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
