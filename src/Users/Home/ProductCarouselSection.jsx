import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import ProductCard from '../Components/ProductCard';
import useAutoScrollCarousel from '../hooks/useAutoScrollCarousel';

const CARDS_PER_VIEW = 2;
const CARD_GAP = 12;
const AUTO_SCROLL_INTERVAL = 4500;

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
  const [carouselWidth, setCarouselWidth] = useState(0);
  const cardWidth = Math.max(
    0,
    (carouselWidth - CARD_GAP * (CARDS_PER_VIEW - 1)) / CARDS_PER_VIEW,
  );
  const carouselProducts =
    products.length > CARDS_PER_VIEW ? [...products, ...products] : products;
  const {
    scrollRef,
    onScrollBeginDrag,
    onScrollEnd,
  } = useAutoScrollCarousel(
    products.length,
    CARDS_PER_VIEW,
    cardWidth > 0 ? cardWidth + CARD_GAP : 0,
    AUTO_SCROLL_INTERVAL,
  );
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
      <View
        onLayout={event => setCarouselWidth(event.nativeEvent.layout.width)}
        className="w-full"
      >
        <ScrollView
          ref={scrollRef}
          horizontal
          snapToInterval={cardWidth + CARD_GAP}
          decelerationRate="fast"
          contentContainerStyle={{ columnGap: CARD_GAP }}
          showsHorizontalScrollIndicator={false}
          onScrollBeginDrag={onScrollBeginDrag}
          onScrollEndDrag={onScrollEnd}
          onMomentumScrollEnd={onScrollEnd}
        >
          {carouselProducts.map((product, index) => (
            <ProductCard
              key={`${product.id ?? product.product_id ?? product.name}-${index}`}
              product={product}
              onAddToCart={onAddToCart}
              onBuyNow={onBuyNow}
              onOpenProduct={onOpenProduct}
              onToggleWishlist={onToggleWishlist}
              isWishlisted={wishlistIds?.has(
                String(product.id ?? product.product_id),
              )}
              isDuplicate={index >= products.length}
              style={{ width: cardWidth }}
            />
          ))}
        </ScrollView>
      </View>
    </View>
  );
}
