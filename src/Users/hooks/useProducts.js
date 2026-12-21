import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../../api';

export default function useProducts() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);

  const loadProducts = useCallback(async () => {
    const version = ++requestVersion.current;
    setIsLoading(true);
    setError('');
    try {
      const { data } = await api.get('/products/public');
      if (!Array.isArray(data?.products)) {
        throw new TypeError('The products response must contain a products array.');
      }
      if (version === requestVersion.current) setProducts(data.products);
    } catch (requestError) {
      if (version === requestVersion.current) {
        setError(requestError?.message || 'Could not load products. Please try again.');
      }
    } finally {
      if (version === requestVersion.current) setIsLoading(false);
    }
  }, []);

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
    retry: loadProducts,
  };
}
