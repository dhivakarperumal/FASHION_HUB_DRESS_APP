import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import HeartIcon from 'lucide-react-native/icons/heart';
import ShirtIcon from 'lucide-react-native/icons/shirt';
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
  const price = getProductPrice(product);
  const mrp = Number(product?.mrp) || 0;
  const discount =
    mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const rating = Number(product?.rating ?? product?.ratings);

  return (
    <View
      style={style}
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
    >
      <View className="h-[168px] items-center justify-center bg-[#F6ECEF]">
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
          <View className="items-center">
            <ShirtIcon color="#A84F76" size={30} strokeWidth={1.5} />
            <Text className="mt-2 text-[10px] font-semibold text-muted">
              Fashion Hub
            </Text>
          </View>
        )}
        {discount > 0 ? (
          <View className="absolute left-2 top-2 rounded-full bg-primary px-2.5 py-1">
            <Text className="text-[9px] font-extrabold text-surface">
              {discount}% OFF
            </Text>
          </View>
        ) : null}
        {isOutOfStock ? (
          <View className="absolute bottom-2 left-2 rounded-full bg-text/80 px-2.5 py-1">
            <Text className="text-[9px] font-bold text-surface">
              Out of stock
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
      <View className="p-3.5">
        <Text
          numberOfLines={1}
          className="text-[10px] font-bold uppercase tracking-wider text-muted"
        >
          {product?.category || 'New style'}
        </Text>
        <Text
          numberOfLines={2}
          className="mt-1 min-h-[38px] text-sm font-bold leading-[18px] text-text"
        >
          {product?.name || 'Fashion item'}
        </Text>
        {Number.isFinite(rating) && rating > 0 ? (
          <View className="mt-1 flex-row items-center">
            <Text className="text-[11px] text-secondary">★</Text>
            <Text className="ml-1 text-[10px] font-semibold text-muted">
              {Math.min(5, Math.max(0, rating)).toFixed(1)}
            </Text>
          </View>
        ) : (
          <View className="mt-1 h-[14px]" />
        )}
        <View className="mt-1 min-h-6 flex-row items-center">
          <Text
            numberOfLines={1}
            className="text-base font-extrabold text-primary"
          >
            {formatPrice(price)}
          </Text>
          {discount > 0 ? (
            <Text
              numberOfLines={1}
              className="ml-2 text-[10px] text-muted line-through"
            >
              {formatPrice(mrp)}
            </Text>
          ) : null}
        </View>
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
            {isOutOfStock ? 'Unavailable' : 'Add to bag'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
