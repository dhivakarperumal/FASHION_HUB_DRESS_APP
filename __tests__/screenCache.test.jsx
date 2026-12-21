import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, expect, jest, test } from '@jest/globals';
import api from '../src/api';
import useProducts from '../src/Users/hooks/useProducts';
import { clearScreenCache } from '../src/Users/utils/screenCache';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

function ProductsProbe({ onState }) {
  const state = useProducts();
  onState(state);
  return null;
}

beforeEach(() => {
  clearScreenCache();
  api.get.mockReset();
});

test('loads products once across remounts and refetches only on explicit retry or cache clear', async () => {
  const sample = [{ id: 1, name: 'Silk Saree' }];
  api.get.mockResolvedValue({ data: { products: sample } });

  let latest;
  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <ProductsProbe onState={state => (latest = state)} />,
    );
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(api.get).toHaveBeenCalledTimes(1);
  expect(latest.products).toEqual(sample);
  expect(latest.isLoading).toBe(false);

  act(() => {
    screen.unmount();
  });

  // Remounting should serve cached data with zero extra API calls
  await act(async () => {
    screen = ReactTestRenderer.create(
      <ProductsProbe onState={state => (latest = state)} />,
    );
  });

  expect(api.get).toHaveBeenCalledTimes(1);
  expect(latest.products).toEqual(sample);
  expect(latest.isLoading).toBe(false);

  // Explicit retry/refresh bypasses cache and updates it
  const updated = [{ id: 2, name: 'Linen Kurta' }];
  api.get.mockResolvedValue({ data: { products: updated } });
  await act(async () => {
    await latest.retry();
  });

  expect(api.get).toHaveBeenCalledTimes(2);
  expect(latest.products).toEqual(updated);

  // Clearing cache (logout) triggers a fresh fetch on next mount
  act(() => {
    screen.unmount();
  });
  clearScreenCache();

  await act(async () => {
    screen = ReactTestRenderer.create(
      <ProductsProbe onState={state => (latest = state)} />,
    );
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(api.get).toHaveBeenCalledTimes(3);

  act(() => {
    screen.unmount();
  });
});
