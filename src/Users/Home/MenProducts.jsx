import React from 'react';
import ProductCarouselSection from './ProductCarouselSection';

export default function MenProducts(props) {
  return (
    <ProductCarouselSection
      {...props}
      title="Men's Products"
      description="Smart, stylish and everyday essentials for men."
    />
  );
}
