import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ProductCard from '../Components/ProductCard';

export default function ProductCarouselSection({
  title,
  description,
  products,
  onNavigate,
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onToggleWishlist,
  wishlistIds,
}) {
  if (!products.length) return null;

  return (
    <View className="mt-7">
      <View className="mb-4 flex-row items-end justify-between">
        <View className="min-w-0 flex-1">
          <Text className="text-xl font-extrabold text-primary">{title}</Text>
          <Text className="mt-1 text-xs text-muted">{description}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => onNavigate('Shop')}
          className="ml-3 py-1"
        >
          <Text className="text-xs font-bold text-primary">Shop all</Text>
        </Pressable>
      </View>
      <ScrollView
        horizontal
        contentContainerClassName="gap-3"
        showsHorizontalScrollIndicator={false}
      >
        {products.map((product, index) => (
          <ProductCard
            key={product.id ?? product.product_id ?? `${product.name}-${index}`}
            product={product}
            onAddToCart={onAddToCart}
            onBuyNow={onBuyNow}
            onOpenProduct={onOpenProduct}
            onToggleWishlist={onToggleWishlist}
            isWishlisted={wishlistIds?.has(
              String(product.id ?? product.product_id),
            )}
            style={styles.productCard}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  productCard: {
    width: 205,
  },
});
