import { useEffect, useState } from 'react';
import api from '../../api';

export default function useProducts() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      setIsLoading(true);
      setError('');
      try {
        const { data } = await api.get('/products/public');
        if (!Array.isArray(data?.products)) {
          throw new TypeError('The products response must contain a products array.');
        }
        if (active) setProducts(data.products);
      } catch (requestError) {
        if (active) {
          setError(requestError?.message || 'Could not load products. Please try again.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadProducts();
    return () => {
      active = false;
    };
  }, [retryKey]);

  return {
    products,
    isLoading,
    error,
    retry: () => setRetryKey((current) => current + 1),
  };
}
