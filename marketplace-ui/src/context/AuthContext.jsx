import { useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/endpoints';
import { AuthContext } from './contexts';

function isTokenExpired(token) {
    if (!token) return true;
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(base64));

        if (!payload.exp) return false;
        return payload.exp * 1000 <= Date.now();
    } catch {
        return true;
    }
}

function getValidToken() {
    const token = localStorage.getItem('stash_token');
    if (!token || isTokenExpired(token)) {
        localStorage.removeItem('stash_token');
        localStorage.removeItem('stash_user');
        return null;
    }
    return token;
}

function readStoredUser(token) {
    if (!token) return null;
    const savedUser = localStorage.getItem('stash_user');
    if (!savedUser) return null;
    try {
        return JSON.parse(savedUser);
    } catch {
        localStorage.removeItem('stash_token');
        localStorage.removeItem('stash_user');
        return null;
    }
}

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(() => getValidToken());
    const [user, setUser] = useState(() => readStoredUser(getValidToken()));

    const logout = useCallback(() => {
        localStorage.removeItem('stash_token');
        localStorage.removeItem('stash_user');
        setToken(null);
        setUser(null);
    }, []);

    useEffect(() => {
        const handleUnauthorized = () => {
            logout();
        };
        window.addEventListener('stash:unauthorized', handleUnauthorized);
        return () => window.removeEventListener('stash:unauthorized', handleUnauthorized);
    }, [logout]);

    useEffect(() => {
        if (!token) return;
        let delay = 0;
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const payload = JSON.parse(atob(base64));
            if (!payload.exp) return;

            delay = Math.max(0, Math.min(payload.exp * 1000 - Date.now(), 2147483647));
        } catch {
            // An unreadable token should be cleared on the next tick.
        }
        const timer = setTimeout(logout, delay);
        return () => clearTimeout(timer);
    }, [token, logout]);

    const login = async (credentials) => {
        const res = await authApi.login(credentials);
        const { id, token: jwt, nickName, role } = res.data;
        const userData = { id, nickName, role };

        localStorage.setItem('stash_token', jwt);
        localStorage.setItem('stash_user', JSON.stringify(userData));
        setToken(jwt);
        setUser(userData);
        return res.data;
    };

    const sendVerificationCode = async (data) => {
        const res = await authApi.sendVerificationCode(data);
        return res.data;
    };

    const register = async (data) => {
        await authApi.register(data);
        return await login({
            identifier: data.email.trim().toLowerCase(),
            password: data.password,
        });
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                login,
                sendVerificationCode,
                register,
                logout,
                isAuthenticated: Boolean(token),
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
