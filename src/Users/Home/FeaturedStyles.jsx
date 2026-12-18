import React from 'react';
import ProductCarouselSection from './ProductCarouselSection';

export default function FeaturedStyles(props) {
  return (
    <ProductCarouselSection
      {...props}
      title="Featured Styles"
      description="Discover handpicked favorites at a price you'll love."
    />
  );
}
