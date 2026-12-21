import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import HeartIcon from 'lucide-react-native/icons/heart';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import XIcon from 'lucide-react-native/icons/x';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../api';
import { colors } from '../../theme/colors';
import ConfirmDialog from '../Components/ConfirmDialog';
import PageContainer from '../Components/PageContainer';
import { SkeletonBlock } from '../Components/Skeleton';
import { showToast } from '../Components/Toast';
import {
  getProductImageUri,
  getProductSizes,
  getProductVariants,
} from '../utils/catalog';
import {
  getCachedData,
  hasCachedData,
  setCachedData,
  wishlistCacheKey,
} from '../utils/screenCache';

function formatWishlistPrice(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getDiscountPercentage(item) {
  const mrp = Number(item?.mrp);
  const sellingPrice = [
    item?.offer_price,
    item?.final_selling_price,
    item?.price,
  ]
    .map(Number)
    .find(value => Number.isFinite(value) && value > 0);

  if (Number.isFinite(mrp) && mrp > 0 && sellingPrice && sellingPrice < mrp) {
    return Math.round(((mrp - sellingPrice) / mrp) * 100);
  }

  const stored = Number(item?.offer_percentage);
  return Number.isFinite(stored) && stored > 0 ? Math.round(stored) : 0;
}

function WishlistSkeletonList() {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading your wishlist"
      className="gap-3"
    >
      {[0, 1, 2].map(index => (
        <View
          key={index}
          style={styles.card}
          className="flex-row gap-3 rounded-xl border border-border/60 bg-surface p-3"
        >
          <SkeletonBlock className="h-20 w-20 rounded-lg" />
          <View className="flex-1 justify-center gap-2.5">
            <SkeletonBlock className="h-4 w-4/5" />
            <SkeletonBlock className="h-3 w-1/2" />
            <SkeletonBlock className="h-4 w-1/3" />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function Wishlist({
  userId,
  onAddToCart,
  onOpenProduct,
  onToggleWishlist,
  onNavigate,
  onRefreshIndicators,
  refreshKey,
}) {
  const insets = useSafeAreaInsets();
  const safeBottom = Math.min(Math.max(insets.bottom, 0), 34);
  const cacheKey = wishlistCacheKey(userId);
  const [items, setItems] = useState(() => getCachedData(cacheKey) || []);
  const [loading, setLoading] = useState(() => !hasCachedData(cacheKey));
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [itemToRemove, setItemToRemove] = useState(null);
  const [addingAll, setAddingAll] = useState(false);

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
        if (active) {
          setError(requestError?.message || 'Could not load your wishlist.');
        }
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

  const handleAddAllToCart = async () => {
    if (addingAll || !items.length || !onAddToCart) return;
    setAddingAll(true);
    let addedCount = 0;
    let failedCount = 0;

    try {
      for (const item of items) {
        const productId = Number(item.product_id ?? item.productId ?? item.id);
        const desiredColor = String(
          item.color ?? item.variant_color ?? item.colorName ?? '',
        )
          .trim()
          .toLowerCase();
        const desiredSize = String(item.size ?? item.variant_size ?? '').trim();

        if (
          !Number.isSafeInteger(productId) ||
          productId < 1 ||
          !desiredColor ||
          !desiredSize
        ) {
          failedCount += 1;
          continue;
        }

        try {
          const { data: productData } = await api.get(
            `/products/public/${productId}`,
          );
          if (
            !productData ||
            typeof productData !== 'object' ||
            Array.isArray(productData)
          ) {
            throw new TypeError('Product details response is invalid.');
          }
          const product = {
            ...productData,
            id: productData.id ?? productData.product_id ?? productId,
          };
          const variant = getProductVariants(product).find(
            option =>
              String(option.colorName ?? option.color ?? '')
                .trim()
                .toLowerCase() === desiredColor,
          );
          if (!variant) {
            failedCount += 1;
            continue;
          }
          const availableSizes = getProductSizes(variant, product);
          if (
            availableSizes.length &&
            !availableSizes.map(String).includes(desiredSize)
          ) {
            failedCount += 1;
            continue;
          }
          const added = await onAddToCart(product, variant, desiredSize, 1, {
            silent: true,
          });
          if (added) {
            addedCount += 1;
          } else {
            failedCount += 1;
          }
        } catch {
          failedCount += 1;
        }
      }

      if (addedCount > 0) {
        showToast({
          type: 'success',
          title: 'Added to cart',
          message: `${addedCount} wishlist ${
            addedCount === 1 ? 'item' : 'items'
          } added to cart.`,
        });
      }
      if (failedCount > 0) {
        showToast({
          type: 'error',
          title: 'Could not add all items',
          message: `${failedCount} wishlist ${
            failedCount === 1 ? 'item could' : 'items could'
          } not be added.`,
        });
      }
    } finally {
      setAddingAll(false);
    }
  };

  const removeItemName =
    String(itemToRemove?.name || '').trim() || 'this product';
  const savedCountLabel = `${items.length} saved ${
    items.length === 1 ? 'item' : 'items'
  }`;

  return (
    <>
      <View className="flex-1 bg-surface">
        <View className="bg-primary-dark">
          <PageContainer className="flex-row items-center justify-between py-3.5">
            <View>
              <Text className="text-lg font-bold text-surface">
                My Wishlist
              </Text>
              <Text className="mt-0.5 text-xs text-[#D8B4C6]">
                {savedCountLabel}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close wishlist"
              onPress={() => onNavigate?.('Home')}
              hitSlop={8}
              className="h-9 w-9 items-center justify-center rounded-full active:bg-surface/10"
            >
              <XIcon color="#FFFFFF" size={20} />
            </Pressable>
          </PageContainer>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={
            items.length > 0 && !loading
              ? styles.listContentWithFooter
              : { paddingBottom: safeBottom + 104 }
          }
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
              <WishlistSkeletonList />
            ) : error && items.length === 0 ? (
              <View className="rounded-2xl border border-danger/20 bg-surface p-5">
                <Text accessibilityRole="alert" className="text-sm text-danger">
                  {error}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setRetryKey(current => current + 1)}
                  className="mt-3 self-start"
                >
                  <Text className="text-sm font-bold text-primary">
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : items.length ? (
              <>
                {error ? (
                  <Text
                    accessibilityRole="alert"
                    className="mb-3 text-sm text-danger"
                  >
                    {error}
                  </Text>
                ) : null}
                <View className="gap-3">
                  {items.map((item, index) => {
                    const productId =
                      item.product_id ?? item.productId ?? item.id;
                    const price = Number(
                      item.final_selling_price ??
                        item.offer_price ??
                        item.price ??
                        0,
                    );
                    const discount = getDiscountPercentage(item);
                    const imageUri = getProductImageUri(item);
                    const variantLabel = [
                      item.colorName || item.variant_color || item.color,
                      item.size || item.variant_size,
                    ]
                      .map(value => String(value || '').trim())
                      .filter(Boolean)
                      .join(' · ');
                    const product = {
                      ...item,
                      id: productId,
                      product_id: productId,
                      offer_price: item.offer_price ?? item.price,
                      image: item.image,
                    };

                    return (
                      <View
                        key={item.id ?? productId ?? `${item.name}-${index}`}
                        style={styles.card}
                        className="flex-row items-start gap-3 rounded-xl border border-border/50 bg-surface p-3"
                      >
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`View ${item.name || 'product'}`}
                          onPress={() => onOpenProduct?.(product)}
                          className="flex-1 flex-row gap-3"
                        >
                          <View className="h-20 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-background">
                            {imageUri ? (
                              <Image
                                source={{ uri: imageUri }}
                                className="h-full w-full"
                                resizeMode="cover"
                                accessible={false}
                              />
                            ) : (
                              <HeartIcon color={colors.muted} size={20} />
                            )}
                          </View>
                          <View className="min-w-0 flex-1 justify-center">
                            <Text
                              numberOfLines={2}
                              className="text-sm font-bold leading-5 text-text"
                            >
                              {item.name || 'Product'}
                            </Text>
                            {variantLabel ? (
                              <Text
                                numberOfLines={1}
                                className="mt-1 text-xs text-muted"
                              >
                                {variantLabel}
                              </Text>
                            ) : null}
                            {Number.isFinite(price) && price > 0 ? (
                              <View className="mt-2 flex-row items-center gap-2">
                                <Text className="text-sm font-extrabold text-primary">
                                  {formatWishlistPrice(price)}
                                </Text>
                                {discount > 0 ? (
                                  <Text className="text-xs font-bold text-primary">
                                    {discount}% off
                                  </Text>
                                ) : null}
                              </View>
                            ) : null}
                          </View>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${
                            item.name || 'product'
                          } from wishlist`}
                          hitSlop={8}
                          onPress={() => setItemToRemove(product)}
                          className="rounded-lg p-1.5 active:bg-danger/10"
                        >
                          <Trash2Icon
                            color={colors.danger}
                            size={18}
                            strokeWidth={2}
                          />
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              </>
            ) : (
              <View className="mt-10 items-center px-5 py-8">
                <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <HeartIcon color={colors.primary} size={32} />
                </View>
                <Text className="text-base font-bold text-text">
                  Your wishlist is empty
                </Text>
                <Text className="mt-2 text-center text-sm leading-5 text-muted">
                  Save products you love to find them here.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onNavigate?.('Shop')}
                  className="mt-5 min-h-11 items-center justify-center rounded-full bg-primary px-6"
                >
                  <Text className="text-sm font-bold text-surface">
                    Continue shopping
                  </Text>
                </Pressable>
              </View>
            )}
          </PageContainer>
        </ScrollView>

        {items.length > 0 && !loading ? (
          <View
            style={{ paddingBottom: safeBottom + 94 }}
            className="border-t border-border bg-surface pt-3"
          >
            <PageContainer className="gap-2.5">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add All to Cart"
                accessibilityState={{ disabled: addingAll }}
                disabled={addingAll}
                onPress={handleAddAllToCart}
                className={`min-h-12 flex-row items-center justify-center gap-2 rounded-full border border-primary px-4 active:bg-primary/5 ${
                  addingAll ? 'opacity-60' : ''
                }`}
              >
                {addingAll ? (
                  <ActivityIndicator color={colors.primary} size="small" />
                ) : (
                  <ShoppingBagIcon
                    color={colors.primary}
                    size={16}
                    strokeWidth={2}
                  />
                )}
                <Text className="text-sm font-bold text-primary">
                  {addingAll ? 'Adding items...' : 'Add All to Cart'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Continue shopping"
                onPress={() => onNavigate?.('Shop')}
                className="min-h-12 flex-row items-center justify-center gap-2 rounded-full bg-primary px-4 active:opacity-90"
              >
                <ShoppingBagIcon color="#FFFFFF" size={16} strokeWidth={2} />
                <Text className="text-sm font-bold text-surface">
                  Continue shopping
                </Text>
              </Pressable>
            </PageContainer>
          </View>
        ) : null}
      </View>

      <ConfirmDialog
        visible={Boolean(itemToRemove)}
        title="Remove this favorite?"
        description={`Remove "${removeItemName}" from your wishlist?`}
        cancelLabel="Keep Item"
        confirmLabel="Remove Item"
        onCancel={() => setItemToRemove(null)}
        onConfirm={handleConfirmRemove}
      />
    </>
  );
}

const styles = StyleSheet.create({
  listContentWithFooter: {
    paddingBottom: 20,
  },
  card: {
    ...Platform.select({
      ios: {
        shadowColor: '#2C0F20',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
});
