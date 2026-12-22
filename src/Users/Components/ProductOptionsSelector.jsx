import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import MinusIcon from 'lucide-react-native/icons/minus';
import PlusIcon from 'lucide-react-native/icons/plus';
import {
  getProductImageUri,
  getProductSizes,
  getProductVariants,
  getVariantAvailableStock,
} from '../utils/catalog';

export default function ProductOptionsSelector({
  product,
  variantIndex,
  onSelectVariant,
  selectedSize,
  onSelectSize,
  quantity,
  onChangeQuantity,
  stock,
}) {
  const variants = getProductVariants(product);
  const selectedVariant = variants[variantIndex] || variants[0];
  const sizes = getProductSizes(selectedVariant, product);
  const activeSize = selectedSize || sizes[0] || 'Free Size';
  const maxQuantity = stock ?? 99;
  const colorName =
    selectedVariant?.colorName || selectedVariant?.color || 'Default';
  const showColorSelector =
    variants.length > 1 || (variants.length === 1 && colorName !== 'Default');
  const [failedImages, setFailedImages] = useState({});

  return (
    <View>
      {showColorSelector ? (
        <View className="mt-4">
          <Text className="mb-2 text-sm font-bold text-text">
            Color: <Text className="font-medium text-muted">{colorName}</Text>
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {variants.map((variant, index) => {
              const label =
                variant.colorName || variant.color || `Color ${index + 1}`;
              const variantImage = getProductImageUri(product, variant);
              const imageKey = `${label}-${index}-${variantImage || ''}`;
              const showImage = Boolean(variantImage) && !failedImages[imageKey];
              const rawSwatchColor =
                variant.colorHex || variant.color_hex || variant.color;
              const swatchColor =
                typeof rawSwatchColor === 'string' &&
                (/^#|^rgb|^[a-z]+$/i.test(rawSwatchColor))
                  ? rawSwatchColor
                  : '#7A284E';
              const selected = index === variantIndex;

              return (
                <Pressable
                  key={`${label}-${index}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${label}`}
                  accessibilityState={{ selected }}
                  onPress={() => onSelectVariant(index)}
                  className={`h-14 w-14 items-center justify-center overflow-hidden rounded-xl border-2 ${
                    selected
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-surface'
                  }`}
                >
                  {showImage ? (
                    <Image
                      source={{ uri: variantImage }}
                      className="h-full w-full bg-background"
                      resizeMode="contain"
                      onError={() =>
                        setFailedImages(current => ({
                          ...current,
                          [imageKey]: true,
                        }))
                      }
                    />
                  ) : (
                    <View
                      className="h-8 w-8 rounded-full border border-border"
                      style={{ backgroundColor: swatchColor }}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <View className="mt-4">
        <Text className="mb-2 text-sm font-bold text-text">
          Size: <Text className="font-medium text-muted">{activeSize}</Text>
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {sizes.map(size => {
            const selected = activeSize === size;
            const sizeStock = getVariantAvailableStock(
              product,
              selectedVariant,
              size,
            );
            return (
              <Pressable
                key={size}
                accessibilityRole="button"
                accessibilityLabel={`Choose size ${size}`}
                accessibilityState={{
                  selected,
                  disabled: sizeStock === 0,
                }}
                disabled={sizeStock === 0}
                onPress={() => onSelectSize(size)}
                className={`min-h-10 min-w-10 items-center justify-center rounded-lg border px-3 ${
                  selected
                    ? 'border-primary bg-primary'
                    : 'border-border bg-surface'
                } ${sizeStock === 0 ? 'opacity-40' : ''}`}
              >
                <Text
                  className={`text-xs font-bold ${
                    selected ? 'text-surface' : 'text-text'
                  }`}
                >
                  {size}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text
          accessibilityRole={stock === 0 ? 'alert' : undefined}
          className={`mt-2 text-xs font-semibold ${
            stock === 0
              ? 'text-danger'
              : stock === null
                ? 'text-muted'
                : 'text-success'
          }`}
        >
          {stock === null
            ? 'Stock availability may vary'
            : stock > 0
              ? `${stock} available`
              : 'Out of stock'}
        </Text>
      </View>

      <View className="mt-4 flex-row items-center">
        <Text className="mr-3 text-sm font-bold text-text">Quantity</Text>
        <View className="flex-row items-center overflow-hidden rounded-lg border border-border">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Decrease quantity"
            accessibilityState={{ disabled: quantity <= 1 }}
            disabled={quantity <= 1}
            onPress={() => onChangeQuantity(Math.max(1, quantity - 1))}
            className="h-10 w-10 items-center justify-center"
          >
            <MinusIcon color={quantity <= 1 ? '#C6B9B3' : '#2C1B22'} size={15} />
          </Pressable>
          <Text
            accessibilityLiveRegion="polite"
            className="min-w-10 text-center text-sm font-semibold text-text"
          >
            {quantity}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Increase quantity up to ${maxQuantity}`}
            accessibilityState={{
              disabled: stock === 0 || quantity >= maxQuantity,
            }}
            disabled={stock === 0 || quantity >= maxQuantity}
            onPress={() =>
              onChangeQuantity(Math.min(maxQuantity, quantity + 1))
            }
            className="h-10 w-10 items-center justify-center"
          >
            <PlusIcon
              color={
                stock === 0 || quantity >= maxQuantity
                  ? '#C6B9B3'
                  : '#2C1B22'
              }
              size={15}
            />
          </Pressable>
        </View>
        {stock !== null ? (
          <Text className="ml-3 text-xs text-muted">Max {stock}</Text>
        ) : null}
      </View>
    </View>
  );
}
