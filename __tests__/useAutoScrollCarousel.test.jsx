import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { ScrollView } from 'react-native';
import useAutoScrollCarousel from '../src/Users/hooks/useAutoScrollCarousel';

function TestCarousel() {
  const { scrollRef } = useAutoScrollCarousel(4, 2, 100);
  return <ScrollView ref={scrollRef} />;
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('carousels mounted at different times advance on the same cadence', () => {
  let firstCarousel;
  let secondCarousel;
  act(() => {
    firstCarousel = ReactTestRenderer.create(<TestCarousel />);
  });
  const firstScrollTo = jest.spyOn(
    firstCarousel.root.findByType(ScrollView).instance,
    'scrollTo',
  );

  act(() => {
    jest.advanceTimersByTime(1000);
    secondCarousel = ReactTestRenderer.create(<TestCarousel />);
  });
  const secondScrollTo = jest.spyOn(
    secondCarousel.root.findByType(ScrollView).instance,
    'scrollTo',
  );

  act(() => {
    jest.advanceTimersByTime(2500);
  });

  expect(firstScrollTo).toHaveBeenCalledWith({ x: 100, animated: true });
  expect(secondScrollTo).toHaveBeenCalledWith({ x: 100, animated: true });
});
