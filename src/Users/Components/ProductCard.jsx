import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import HeartIcon from 'lucide-react-native/icons/heart';
import ShirtIcon from 'lucide-react-native/icons/shirt';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';
import ZapIcon from 'lucide-react-native/icons/zap';
import ProductQuickView from './ProductQuickView';
import {
  getAvailableStock,
  formatPrice,
  getProductImageUri,
  getProductPrice,
} from '../utils/catalog';

export default function ProductCard({
  product,
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onToggleWishlist,
  isWishlisted = false,
  isDuplicate = false,
  style,
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [quickViewVisible, setQuickViewVisible] = useState(false);
  const imageUri = getProductImageUri(product);
  const stock = getAvailableStock(product);
  const isOutOfStock = stock !== null && stock <= 0;
  const price = getProductPrice(product);
  const mrp = Number(product?.mrp) || 0;
  const discount =
    mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const rating = Number(product?.rating ?? product?.ratings);

  return (
    <View
      style={style}
      accessibilityElementsHidden={isDuplicate}
      importantForAccessibility={
        isDuplicate ? 'no-hide-descendants' : 'auto'
      }
      className="overflow-hidden rounded-[18px] border border-border bg-surface shadow-md"
    >
      <View className="aspect-square items-center justify-center overflow-hidden bg-background">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${product?.name || 'product'} details`}
          onPress={() => onOpenProduct?.(product)}
          className="h-full w-full items-center justify-center"
        >
          {imageUri && !imageFailed ? (
            <Image
              source={{ uri: imageUri }}
              className="h-full w-full"
              resizeMode="contain"
              onError={() => setImageFailed(true)}
              accessible
              accessibilityLabel={product?.name || 'Fashion item'}
            />
          ) : (
            <View className="items-center">
              <ShirtIcon color="#A84F76" size={30} strokeWidth={1.5} />
              <Text className="mt-2 text-[10px] font-semibold text-muted">
                Fashion Hub
              </Text>
            </View>
          )}
        </Pressable>
        {product?.category ? (
          <View className="absolute left-2.5 top-2.5 rounded-full bg-primary-dark px-2.5 py-1">
            <Text
              numberOfLines={1}
              className="text-[9px] font-bold uppercase tracking-wide text-surface"
            >
              {product.category}
            </Text>
          </View>
        ) : null}
        {onToggleWishlist ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isWishlisted
                ? `Remove ${product?.name || 'item'} from wishlist`
                : `Add ${product?.name || 'item'} to wishlist`
            }
            accessibilityState={{ selected: isWishlisted }}
            onPress={() => onToggleWishlist(product)}
            className={`absolute right-2.5 top-2.5 h-8 w-8 items-center justify-center rounded-full shadow-sm ${
              isWishlisted ? 'bg-primary' : 'bg-surface/90'
            }`}
          >
            <HeartIcon
              color={isWishlisted ? '#FFFFFF' : '#4A1730'}
              fill={isWishlisted ? '#FFFFFF' : 'transparent'}
              size={15}
            />
          </Pressable>
        ) : null}
      </View>
      <View className="p-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${product?.name || 'product'} details`}
          onPress={() => onOpenProduct?.(product)}
        >
          <Text
            numberOfLines={1}
            className="text-sm font-bold leading-5 text-text"
          >
            {product?.name || 'Fashion item'}
          </Text>
        </Pressable>
        {discount > 0 ? (
          <View className="mt-1 self-start rounded-full bg-secondary-light/35 px-2 py-0.5">
            <Text className="text-[9px] font-extrabold uppercase tracking-wide text-primary-dark">
              {discount}% OFF
            </Text>
          </View>
        ) : null}
        <View className="mt-1.5 flex-row items-center">
          <View className="flex-row items-center">
            {[1, 2, 3, 4, 5].map(star => (
              <Text
                key={star}
                className={`text-xs ${
                  star <= Math.round(rating) ? 'text-secondary' : 'text-border'
                }`}
              >
                ★
              </Text>
            ))}
          </View>
          <Text className="ml-1.5 text-[10px] font-bold text-muted">
            {rating > 0 ? rating : 'New'}
          </Text>
        </View>
        <View className="mt-2.5 min-h-9 flex-row items-end gap-2 border-t border-border pt-2">
          <Text
            numberOfLines={1}
            className="text-lg font-extrabold text-primary-dark"
          >
            {formatPrice(price)}
          </Text>
          {discount > 0 ? (
            <Text
              numberOfLines={1}
              className="mb-0.5 text-[10px] text-muted line-through"
            >
              {formatPrice(mrp)}
            </Text>
          ) : null}
        </View>
        <View className="mt-2.5 flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${product?.name || 'item'} to cart`}
            accessibilityState={{ disabled: isOutOfStock }}
            disabled={isOutOfStock}
            onPress={() => setQuickViewVisible(true)}
            className={`min-h-9 flex-1 flex-row items-center justify-center gap-1 rounded-lg px-1 ${
              isOutOfStock ? 'bg-border' : 'bg-primary'
            }`}
          >
            <ShoppingCartIcon
              color={isOutOfStock ? '#806F76' : '#FFFFFF'}
              size={12}
            />
            <Text
              numberOfLines={1}
              className={`text-[9px] font-bold ${
                isOutOfStock ? 'text-muted' : 'text-surface'
              }`}
            >
              {isOutOfStock ? 'Unavailable' : 'Add to Cart'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Buy ${product?.name || 'item'} now`}
            accessibilityState={{ disabled: isOutOfStock }}
            disabled={isOutOfStock}
            onPress={() => setQuickViewVisible(true)}
            className={`min-h-9 flex-1 flex-row items-center justify-center gap-1 rounded-lg px-1 ${
              isOutOfStock ? 'bg-border' : 'bg-secondary'
            }`}
          >
            <ZapIcon
              color={isOutOfStock ? '#806F76' : '#4A1730'}
              fill={isOutOfStock ? 'transparent' : '#4A1730'}
              size={12}
            />
            <Text
              numberOfLines={1}
              className={`text-[9px] font-bold ${
                isOutOfStock ? 'text-muted' : 'text-primary-dark'
              }`}
            >
              {isOutOfStock ? 'Unavailable' : 'Buy Now'}
            </Text>
          </Pressable>
        </View>
      </View>
      {quickViewVisible ? (
        <ProductQuickView
          visible
          product={product}
          onClose={() => setQuickViewVisible(false)}
          onOpenProduct={onOpenProduct}
          onAddToCart={onAddToCart}
          onBuyNow={onBuyNow}
        />
      ) : null}
    </View>
  );
}
