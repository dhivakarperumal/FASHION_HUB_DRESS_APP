import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../../api';
import {
  CACHE_KEYS,
  getCachedData,
  hasCachedData,
  setCachedData,
} from '../utils/screenCache';

export default function useProducts() {
  const cachedProducts = getCachedData(CACHE_KEYS.PRODUCTS);
  const hasCache = hasCachedData(CACHE_KEYS.PRODUCTS);
  const [products, setProducts] = useState(() => cachedProducts || []);
  const [isLoading, setIsLoading] = useState(() => !hasCache);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);

  const loadProducts = useCallback(async ({ force = false } = {}) => {
    if (!force && hasCachedData(CACHE_KEYS.PRODUCTS)) {
      setProducts(getCachedData(CACHE_KEYS.PRODUCTS));
      setIsLoading(false);
      setError('');
      return;
    }

    const version = ++requestVersion.current;
    setIsLoading(true);
    setError('');
    try {
      const { data } = await api.get('/products/public');
      if (!Array.isArray(data?.products)) {
        throw new TypeError('The products response must contain a products array.');
      }
      setCachedData(CACHE_KEYS.PRODUCTS, data.products);
      if (version === requestVersion.current) setProducts(data.products);
    } catch (requestError) {
      if (version === requestVersion.current) {
        setError(requestError?.message || 'Could not load products. Please try again.');
      }
    } finally {
      if (version === requestVersion.current) setIsLoading(false);
    }
  }, []);

  const retry = useCallback(() => loadProducts({ force: true }), [loadProducts]);

  useEffect(() => {
    loadProducts();
    return () => {
      requestVersion.current += 1;
    };
  }, [loadProducts]);

  return {
    products,
    isLoading,
    error,
    retry,
  };
}
