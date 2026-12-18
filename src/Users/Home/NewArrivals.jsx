import React from 'react';
import ProductCarouselSection from './ProductCarouselSection';

export default function NewArrivals(props) {
  return (
    <ProductCarouselSection
      {...props}
      title="New Arrivals"
      description="Take a first look at the latest additions to our collection."
    />
  );
}
