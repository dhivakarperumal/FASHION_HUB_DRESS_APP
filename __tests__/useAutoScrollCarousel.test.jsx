import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { ScrollView } from 'react-native';
import useAutoScrollCarousel from '../src/Users/hooks/useAutoScrollCarousel';

function TestCarousel({ interval }) {
  const { scrollRef } = useAutoScrollCarousel(4, 2, 100, interval);
  return <ScrollView ref={scrollRef} />;
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('category carousel advances before the slower product carousel', () => {
  let categoryCarousel;
  let productCarousel;
  act(() => {
    categoryCarousel = ReactTestRenderer.create(<TestCarousel interval={2500} />);
    productCarousel = ReactTestRenderer.create(<TestCarousel interval={4500} />);
  });
  const categoryScrollTo = jest.spyOn(
    categoryCarousel.root.findByType(ScrollView).instance,
    'scrollTo',
  );
  const productScrollTo = jest.spyOn(
    productCarousel.root.findByType(ScrollView).instance,
    'scrollTo',
  );

  act(() => {
    jest.advanceTimersByTime(2500);
  });

  expect(categoryScrollTo).toHaveBeenCalledWith({ x: 100, animated: true });
  expect(productScrollTo).not.toHaveBeenCalled();

  act(() => {
    jest.advanceTimersByTime(2000);
  });

  expect(productScrollTo).toHaveBeenCalledWith({ x: 100, animated: true });
});
