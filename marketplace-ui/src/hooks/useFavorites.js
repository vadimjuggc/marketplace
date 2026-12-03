import { useContext } from 'react';
import { FavoritesContext } from '../context/contexts';

export const useFavorites = () => useContext(FavoritesContext);
