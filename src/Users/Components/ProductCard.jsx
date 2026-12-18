import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import HeartIcon from 'lucide-react-native/icons/heart';
import {
  getAvailableStock,
  formatPrice,
  getProductImageUri,
  getProductPrice,
} from '../utils/catalog';

export default function ProductCard({
  product,
  onAddToCart,
  onToggleWishlist,
  isWishlisted = false,
  style,
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = getProductImageUri(product);
  const stock = getAvailableStock(product);
  const isOutOfStock = stock !== null && stock <= 0;

  return (
    <View
      style={style}
      className="overflow-hidden rounded-2xl border border-border bg-surface"
    >
      <View className="h-[150px] items-center justify-center bg-[#F6ECEF]">
        {imageUri && !imageFailed ? (
          <Image
            source={{ uri: imageUri }}
            className="h-full w-full"
            resizeMode="cover"
            onError={() => setImageFailed(true)}
            accessible
            accessibilityLabel={product?.name || 'Fashion item'}
          />
        ) : (
          <Text className="text-sm font-semibold text-muted">Fashion Hub</Text>
        )}
        {onToggleWishlist ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isWishlisted ? `Remove ${product?.name || 'item'} from wishlist` : `Add ${product?.name || 'item'} to wishlist`}
            accessibilityState={{ selected: isWishlisted }}
            onPress={() => onToggleWishlist(product)}
            className="absolute right-2 top-2 h-9 w-9 items-center justify-center rounded-full bg-surface/95"
          >
            <HeartIcon
              color={isWishlisted ? '#B83232' : '#806F76'}
              fill={isWishlisted ? '#B83232' : 'transparent'}
              size={18}
              strokeWidth={2}
            />
          </Pressable>
        ) : null}
      </View>
      <View className="p-3">
        <Text numberOfLines={1} className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          {product?.category || 'New style'}
        </Text>
        <Text numberOfLines={2} className="mt-1 min-h-10 text-sm font-bold text-text">
          {product?.name || 'Fashion item'}
        </Text>
        <Text className="mt-1 text-base font-extrabold text-primary">
          {formatPrice(getProductPrice(product))}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isOutOfStock }}
          disabled={isOutOfStock}
          onPress={() => onAddToCart?.(product)}
          className={`mt-3 min-h-10 items-center justify-center rounded-xl px-2 ${
            isOutOfStock ? 'bg-border' : 'bg-primary'
          }`}
        >
          <Text
            className={`text-xs font-bold ${
              isOutOfStock ? 'text-muted' : 'text-surface'
            }`}
          >
            {isOutOfStock ? 'Out of stock' : 'Add to bag'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
