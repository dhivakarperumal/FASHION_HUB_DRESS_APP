import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import ProductCarouselSection from '../src/Users/Home/ProductCarouselSection';

jest.mock('../src/Users/Components/ProductCard', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');

  return function MockProductCard({ product, style, isDuplicate }) {
    return ReactModule.createElement(View, {
      style,
      accessibilityLabel: isDuplicate ? undefined : product.name,
      isDuplicate,
    });
  };
});

const products = [
  { id: 1, name: 'Dress 1' },
  { id: 2, name: 'Dress 2' },
  { id: 3, name: 'Dress 3' },
  { id: 4, name: 'Dress 4' },
];

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('shows two products at a time and loops forward without reversing', async () => {
  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <ProductCarouselSection
        title="Featured"
        description="Popular styles"
        products={products}
        onNavigate={jest.fn()}
        wishlistIds={new Set()}
      />,
    );
  });

  const viewport = screen.root.find(
    node => node.props.className === 'w-full' && node.props.onLayout,
  );
  act(() => {
    viewport.props.onLayout({ nativeEvent: { layout: { width: 360 } } });
  });

  const firstProduct = screen.root.find(
    node =>
      node.props.accessibilityLabel === 'Dress 1' &&
      node.props.style?.width === 174,
  );
  expect(firstProduct).toBeTruthy();

  const scrollView = screen.root.find(node => node.props.horizontal === true);
  const scrollTo = jest.spyOn(scrollView.instance, 'scrollTo');
  act(() => {
    jest.advanceTimersByTime(4500);
  });
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 186, animated: true });

  act(() => {
    jest.advanceTimersByTime(4500 * 3);
  });
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 744, animated: true });

  act(() => {
    jest.advanceTimersByTime(4500);
  });
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: false });
});
