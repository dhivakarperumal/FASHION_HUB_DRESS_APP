import React, { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import ProductCard from '../Components/ProductCard';
import useAutoScrollCarousel from '../hooks/useAutoScrollCarousel';
import ShowcaseHeading from './ShowcaseHeading';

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
  pendingWishlistIds,
  addingCartIds,
}) {
  const { width: screenWidth } = useWindowDimensions();
  const [carouselWidth, setCarouselWidth] = useState(0);
  const effectiveWidth =
    carouselWidth > 0 ? carouselWidth : Math.max(screenWidth * 0.92, 280);
  const cardWidth = Math.max(
    0,
    (effectiveWidth - CARD_GAP * (CARDS_PER_VIEW - 1)) / CARDS_PER_VIEW,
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
      <ShowcaseHeading
        title={title}
        subtitle={description}
        actionLabel="Shop all"
        onAction={() => onNavigate('Shop')}
      />
      <View
        onLayout={event => {
          const nextWidth = Math.round(event.nativeEvent.layout.width);
          if (nextWidth > 0 && Math.abs(nextWidth - carouselWidth) > 1) {
            setCarouselWidth(nextWidth);
          }
        }}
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
              isWishlistPending={pendingWishlistIds?.has(
                String(product.id ?? product.product_id),
              )}
              isAddingToCart={addingCartIds?.has(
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
