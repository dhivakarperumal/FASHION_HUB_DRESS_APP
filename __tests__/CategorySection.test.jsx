import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import api from '../src/api';
import CategorySection from '../src/Users/Home/CategorySection';
import { clearScreenCache } from '../src/Users/utils/screenCache';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
  API_BASE_URL: 'https://fashionhub.example/api',
}));

const categories = [
  { id: 1, name: 'Dresses' },
  { id: 2, name: 'Tops' },
  { id: 3, name: 'Sarees' },
  { id: 4, name: 'Accessories' },
];

beforeEach(() => {
  clearScreenCache();
  jest.useFakeTimers();
  api.get.mockResolvedValue({ data: categories });
});

afterEach(() => {
  jest.useRealTimers();
});

test('shows three category cards at a time and auto-advances the carousel', async () => {
  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <CategorySection onNavigate={jest.fn()} />,
    );
    await Promise.resolve();
    await Promise.resolve();
  });

  const viewport = screen.root.find(
    node => node.props.className === 'w-full' && node.props.onLayout,
  );
  act(() => {
    viewport.props.onLayout({ nativeEvent: { layout: { width: 360 } } });
  });

  const firstCard = screen.root.findAll(
    node =>
      node.props.accessibilityLabel === 'Shop Dresses' &&
      node.props.style?.width === 112,
  )[0];
  expect(firstCard).toBeDefined();

  const scrollView = screen.root.find(node => node.props.horizontal === true);
  const scrollTo = jest.spyOn(scrollView.instance, 'scrollTo');
  act(() => {
    jest.advanceTimersByTime(2500);
  });

  expect(scrollTo).toHaveBeenCalledWith({ x: 124, animated: true });

  act(() => {
    jest.advanceTimersByTime(2500 * 3);
  });
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 496, animated: true });

  act(() => {
    jest.advanceTimersByTime(2500);
  });
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: false });
});
