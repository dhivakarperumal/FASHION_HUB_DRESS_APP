import React, { useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import api from '../../api';
import ConfirmDialog from '../Components/ConfirmDialog';
import PageContainer from '../Components/PageContainer';
import ProductCard from '../Components/ProductCard';
import { ProductGridSkeleton } from '../Components/Skeleton';
import {
  getCachedData,
  hasCachedData,
  setCachedData,
  wishlistCacheKey,
} from '../utils/screenCache';

export default function Wishlist({
  userId,
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onToggleWishlist,
  onNavigate,
  onRefreshIndicators,
  refreshKey,
}) {
  const cacheKey = wishlistCacheKey(userId);
  const [items, setItems] = useState(() => getCachedData(cacheKey) || []);
  const [loading, setLoading] = useState(() => !hasCachedData(cacheKey));
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [itemToRemove, setItemToRemove] = useState(null);

  useEffect(() => {
    const isInitialLoad = !refreshKey && !retryKey;
    if (isInitialLoad && hasCachedData(cacheKey)) {
      setItems(getCachedData(cacheKey));
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError('');

    api
      .get(`/wishlist/${encodeURIComponent(userId)}`)
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError('The wishlist response must be a list.');
        }
        setCachedData(cacheKey, data);
        if (active) setItems(data);
      })
      .catch(requestError => {
        if (active)
          setError(requestError?.message || 'Could not load your wishlist.');
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      active = false;
    };
  }, [cacheKey, refreshKey, retryKey, userId]);

  const refreshWishlist = () => {
    setRefreshing(true);
    if (onRefreshIndicators) {
      onRefreshIndicators();
    } else {
      setRetryKey(current => current + 1);
    }
  };

  const handleConfirmRemove = () => {
    const product = itemToRemove;
    setItemToRemove(null);
    if (product) {
      onToggleWishlist(product);
    }
  };

  const removeItemName = String(itemToRemove?.name || '').trim() || 'this item';

  return (
    <>
      <ScrollView
      className="flex-1"
      contentContainerClassName="pb-28"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refreshWishlist}
        />
      }
    >
      <PageContainer className="pt-4">
      {loading ? (
        <ProductGridSkeleton className="mt-5" />
      ) : error && items.length === 0 ? (
        <View className="mt-5 rounded-2xl border border-danger/20 bg-surface p-5">
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryKey(current => current + 1)}
            className="mt-3 self-start"
          >
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : items.length ? (
        <>
          {error ? (
            <Text
              accessibilityRole="alert"
              className="mt-4 text-sm text-danger"
            >
              {error}
            </Text>
          ) : null}
          <View className="mt-5 flex-row flex-wrap justify-between gap-y-3">
            {items.map((item, index) => {
              const productId = item.product_id ?? item.productId ?? item.id;
              const product = {
                ...item,
                id: productId,
                product_id: productId,
                offer_price: item.offer_price ?? item.price,
                image: item.image,
              };

              return (
                <ProductCard
                  key={productId ?? `${item.name}-${index}`}
                  product={product}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                  onOpenProduct={onOpenProduct}
                  onToggleWishlist={setItemToRemove}
                  isWishlisted
                  style={styles.productCard}
                />
              );
            })}
          </View>
        </>
      ) : (
        <View className="mt-6 items-center rounded-2xl bg-surface px-5 py-8">
          <Text className="text-base font-bold text-text">
            Your wishlist is empty
          </Text>
          <Text className="mt-2 text-center text-sm leading-5 text-muted">
            Tap the heart on a style to save it here.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate('Shop')}
            className="mt-5 min-h-11 items-center justify-center rounded-full bg-primary px-5"
          >
            <Text className="text-sm font-bold text-surface">
              Explore styles
            </Text>
          </Pressable>
        </View>
      )}
      </PageContainer>
    </ScrollView>
      <ConfirmDialog
        visible={Boolean(itemToRemove)}
        title="Remove from wishlist?"
        description={`Remove "${removeItemName}" from your wishlist?`}
        cancelLabel="Keep item"
        confirmLabel="Remove"
        onCancel={() => setItemToRemove(null)}
        onConfirm={handleConfirmRemove}
      />
    </>
  );
}

const styles = StyleSheet.create({
  productCard: {
    width: '48.5%',
  },
});
