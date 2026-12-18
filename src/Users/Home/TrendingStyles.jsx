import React from 'react';
import ProductCarouselSection from './ProductCarouselSection';

export default function TrendingStyles(props) {
  return (
    <ProductCarouselSection
      {...props}
      title="Trending Styles"
      description="Explore styles customers are loving right now."
    />
  );
}
