import React, { useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import {
  formatPrice,
  getProductId,
  getProductImageUri,
  getProductPrice,
} from '../utils/catalog';
import ConfirmDialog from '../Components/ConfirmDialog';
import PageContainer from '../Components/PageContainer';
import { ItemListSkeleton } from '../Components/Skeleton';

export default function Cart({
  items,
  isLoading,
  error,
  onChangeQuantity,
  onRemoveItem,
  onContinueShopping,
  onContinueToCheckout,
  onRetry,
}) {
  const [refreshing, setRefreshing] = useState(false);
  const [itemToRemove, setItemToRemove] = useState(null);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const bottomBarHeight =
    (width < 350 ? 76 : 82) + Math.min(Math.max(insets.bottom, 0), 34);
  const total = items.reduce(
    (sum, item) => sum + getProductPrice(item.product) * item.quantity,
    0,
  );

  const refreshCart = async () => {
    setRefreshing(true);
    try {
      await onRetry();
    } finally {
      setRefreshing(false);
    }
  };

  const handleConfirmRemove = () => {
    const target = itemToRemove;
    setItemToRemove(null);
    if (target) {
      onRemoveItem(target);
    }
  };

  const removeItemName =
    String(itemToRemove?.product?.name || '').trim() || 'this item';

  return (
    <>
      <View className="flex-1" style={{ paddingBottom: bottomBarHeight }}>
        <ScrollView
          className="flex-1"
          contentContainerClassName="pb-4"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refreshCart} />
          }
        >
          <PageContainer className="pt-4">
            {isLoading && !items.length ? (
              <ItemListSkeleton className="mt-5" />
            ) : error && !items.length ? (
              <View className="mt-5 rounded-2xl border border-danger/20 bg-surface p-5">
                <Text accessibilityRole="alert" className="text-sm text-danger">
                  {error}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={onRetry}
                  className="mt-3 self-start"
                >
                  <Text className="text-sm font-bold text-primary">Retry</Text>
                </Pressable>
              </View>
            ) : items.length ? (
              <View className="mt-5 gap-3">
                {items.map(cartItem => {
                  const { product, variant, size, quantity } = cartItem;
                  const imageUri = getProductImageUri(product, variant);
                  const selectedColor =
                    variant?.colorName || variant?.color || '';
                  const selectedOptions = [
                    selectedColor === 'Default' ? '' : selectedColor,
                    size === 'Free Size' ? '' : size,
                  ].filter(Boolean);

                  const unitPrice = getProductPrice(product);
                  const lineTotal = unitPrice * quantity;

                  return (
                    <View
                      key={`${getProductId(product)}-${selectedColor}-${size}`}
                      className="flex-row items-stretch rounded-2xl border border-border bg-surface p-3"
                    >
                      {imageUri ? (
                        <Image
                          source={{ uri: imageUri }}
                          className="h-24 w-20 rounded-xl bg-background"
                          resizeMode="cover"
                          accessible
                          accessibilityLabel={product.name || 'Fashion item'}
                        />
                      ) : (
                        <View className="h-24 w-20 items-center justify-center rounded-xl bg-background">
                          <Text className="text-[10px] font-semibold text-muted">
                            Fashion Hub
                          </Text>
                        </View>
                      )}
                      <View className="ml-3 min-w-0 flex-1 justify-between">
                        <View>
                          <Text
                            numberOfLines={2}
                            className="text-sm font-bold text-text"
                          >
                            {product.name}
                          </Text>
                          {selectedOptions.length ? (
                            <Text className="mt-1 text-xs text-muted">
                              {selectedOptions.join(' · ')}
                            </Text>
                          ) : null}
                          <Text className="mt-1 text-xs text-muted">
                            {formatPrice(unitPrice)} each
                          </Text>
                        </View>
                        <View className="mt-3 flex-row items-center">
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Remove one ${product.name}`}
                            onPress={() => onChangeQuantity(cartItem, -1)}
                            className="h-8 w-8 items-center justify-center rounded-full bg-background"
                          >
                            <Text className="text-base font-bold text-primary">
                              −
                            </Text>
                          </Pressable>
                          <Text className="mx-3 text-sm font-bold text-text">
                            {quantity}
                          </Text>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Add one ${product.name}`}
                            onPress={() => onChangeQuantity(cartItem, 1)}
                            className="h-8 w-8 items-center justify-center rounded-full bg-background"
                          >
                            <Text className="text-base font-bold text-primary">
                              +
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                      <View className="ml-2 items-end justify-between">
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${product.name} from cart`}
                          hitSlop={8}
                          onPress={() => setItemToRemove(cartItem)}
                          className="rounded-lg p-1.5 active:bg-danger/10"
                        >
                          <Trash2Icon
                            color={colors.danger}
                            size={18}
                            strokeWidth={2}
                          />
                        </Pressable>
                        <View className="items-end">
                          <Text className="text-sm font-extrabold text-primary">
                            {formatPrice(lineTotal)}
                          </Text>
                          <Text className="mt-0.5 text-[11px] font-medium text-muted">
                            Qty: {quantity}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View className="mt-6 items-center rounded-2xl bg-surface px-5 py-8">
                <Text className="text-base font-bold text-text">
                  Your bag is empty
                </Text>
                <Text className="mt-2 text-center text-sm leading-5 text-muted">
                  Browse the collection and add something you love.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={onContinueShopping}
                  className="mt-5 min-h-11 items-center justify-center rounded-full bg-primary px-5"
                >
                  <Text className="text-sm font-bold text-surface">
                    Continue shopping
                  </Text>
                </Pressable>
              </View>
            )}
          </PageContainer>
        </ScrollView>
        {items.length ? (
          <PageContainer className="pb-3">
            <View className="rounded-2xl bg-surface p-4">
              <View className="flex-row justify-between">
                <Text className="text-sm font-semibold text-muted">
                  Subtotal
                </Text>
                <Text className="text-base font-extrabold text-primary">
                  {formatPrice(total)}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={onContinueToCheckout}
                className="mt-4 min-h-12 items-center justify-center rounded-xl bg-primary px-4"
              >
                <Text className="text-sm font-bold text-surface">
                  Continue to checkout
                </Text>
              </Pressable>
            </View>
          </PageContainer>
        ) : null}
      </View>
      <ConfirmDialog
        visible={Boolean(itemToRemove)}
        title="Remove from bag?"
        description={`Remove "${removeItemName}" from your bag?`}
        cancelLabel="Keep item"
        confirmLabel="Remove"
        onCancel={() => setItemToRemove(null)}
        onConfirm={handleConfirmRemove}
      />
    </>
  );
}
