import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { ToastProvider } from './context/ToastContext';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <ToastProvider>
            <AuthProvider>
                <FavoritesProvider>
                    <CartProvider>
                        <App />
                    </CartProvider>
                </FavoritesProvider>
            </AuthProvider>
        </ToastProvider>
    </React.StrictMode>
);
