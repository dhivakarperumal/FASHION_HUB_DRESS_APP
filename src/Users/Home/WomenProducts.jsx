import React from 'react';
import ProductCarouselSection from './ProductCarouselSection';

export default function WomenProducts(props) {
  return (
    <ProductCarouselSection
      {...props}
      title="Women's Products"
      description="Elegant styles and contemporary favorites for women."
    />
  );
}
