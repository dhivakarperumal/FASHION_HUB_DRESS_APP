import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';
import api from '../../api';
import {
  formatPrice,
  getProductImageUri,
  getProductPrice,
} from '../utils/catalog';

export default function Wishlist({
  userId,
  onAddToCart,
  onNavigate,
  onRemoveFromWishlist,
  refreshKey,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api.get(`/wishlist/${encodeURIComponent(userId)}`)
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError('The wishlist response must be a list.');
        }
        if (active) setItems(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError?.message || 'Could not load your wishlist.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey, retryKey, userId]);

  const removeItem = async (item) => {
    const productId = item.product_id ?? item.productId ?? item.id;
    setRemovingId(productId);
    setError('');
    try {
      await api.delete(`/wishlist/${encodeURIComponent(userId)}/${encodeURIComponent(productId)}`);
      setItems((current) => current.filter(
        (savedItem) => String(savedItem.product_id ?? savedItem.productId ?? savedItem.id) !== String(productId),
      ));
      onRemoveFromWishlist?.(productId);
    } catch (requestError) {
      setError(requestError?.message || 'Could not remove this item from your wishlist.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-4 pb-28 pt-5"
      showsVerticalScrollIndicator={false}
    >
      <Text className="text-2xl font-extrabold text-primary">My Wishlist</Text>
      <Text className="mt-1 text-sm text-muted">Your saved styles, all in one place.</Text>

      {loading ? (
        <View className="min-h-48 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-xs text-muted">Loading wishlist...</Text>
        </View>
      ) : error && items.length === 0 ? (
        <View className="mt-5 rounded-2xl border border-danger/20 bg-surface p-5">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryKey((current) => current + 1)}
            className="mt-3 self-start"
          >
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : items.length ? (
        <>
          {error ? (
            <Text accessibilityRole="alert" className="mt-4 text-sm text-danger">{error}</Text>
          ) : null}
          <View className="mt-5 gap-3">
            {items.map((item, index) => {
              const productId = item.product_id ?? item.productId ?? item.id;
              const image = getProductImageUri(item);
              const product = {
                ...item,
                id: productId,
                product_id: productId,
                offer_price: item.offer_price ?? item.price,
                image: item.image,
              };

              return (
                <View
                  key={productId ?? `${item.name}-${index}`}
                  className="flex-row items-center rounded-2xl border border-border bg-surface p-3"
                >
                  {image ? (
                    <Image
                      source={{ uri: image }}
                      className="h-24 w-20 rounded-xl bg-background"
                      resizeMode="cover"
                      accessible
                      accessibilityLabel={item.name || 'Saved fashion item'}
                    />
                  ) : (
                    <View className="h-24 w-20 items-center justify-center rounded-xl bg-background">
                      <Text className="text-[10px] font-semibold text-muted">Fashion Hub</Text>
                    </View>
                  )}
                  <View className="ml-3 flex-1">
                    <Text numberOfLines={2} className="text-sm font-bold text-text">
                      {item.name || 'Saved style'}
                    </Text>
                    <Text className="mt-1 text-xs text-muted">{item.category || 'Fashion'}</Text>
                    <Text className="mt-1 text-sm font-extrabold text-primary">
                      {formatPrice(getProductPrice(product))}
                    </Text>
                    <View className="mt-3 flex-row gap-2">
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => onAddToCart(product)}
                        className="min-h-9 items-center justify-center rounded-lg bg-primary px-3"
                      >
                        <Text className="text-xs font-bold text-surface">Add to cart</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        disabled={String(removingId) === String(productId)}
                        onPress={() => removeItem(item)}
                        className="min-h-9 items-center justify-center rounded-lg border border-border px-3"
                      >
                        <Text className="text-xs font-semibold text-muted">
                          {String(removingId) === String(productId) ? 'Removing...' : 'Remove'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      ) : (
        <View className="mt-6 items-center rounded-2xl bg-surface px-5 py-8">
          <Text className="text-base font-bold text-text">Your wishlist is empty</Text>
          <Text className="mt-2 text-center text-sm leading-5 text-muted">
            Tap the heart on a style to save it here.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate('Shop')}
            className="mt-5 min-h-11 items-center justify-center rounded-full bg-primary px-5"
          >
            <Text className="text-sm font-bold text-surface">Explore styles</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}
