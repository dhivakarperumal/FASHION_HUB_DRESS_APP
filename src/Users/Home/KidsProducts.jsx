import React from 'react';
import ProductCarouselSection from './ProductCarouselSection';

export default function KidsProducts(props) {
  return (
    <ProductCarouselSection
      {...props}
      title="Kids' Products"
      description="Comfortable and colourful looks for boys and girls."
    />
  );
}
