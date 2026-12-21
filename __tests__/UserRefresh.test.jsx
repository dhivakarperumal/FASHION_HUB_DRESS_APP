import React, { useState } from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { RefreshControl } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import api from '../src/api';
import useProducts from '../src/Users/hooks/useProducts';
import Home from '../src/Users/Home/Home';
import Cart from '../src/Users/Screens/Cart';
import Wishlist from '../src/Users/Screens/Wishlist';
import { clearScreenCache } from '../src/Users/utils/screenCache';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

jest.mock('../src/Users/hooks/useProducts', () => jest.fn());

jest.mock('../src/Users/Components/ProductCard', () => () => null);

beforeEach(() => {
  clearScreenCache();
  api.get.mockReset();
  useProducts.mockReset();
});

test('pulling to refresh reloads home content and product data', async () => {
  const retry = jest.fn().mockResolvedValue(undefined);
  useProducts.mockReturnValue({
    products: [],
    isLoading: false,
    error: '',
    retry,
  });
  api.get.mockResolvedValue({ data: [] });

  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(<Home />);
  });

  await act(async () => {
    await screen.root.findByType(RefreshControl).props.onRefresh();
  });

  expect(retry).toHaveBeenCalledTimes(1);
  expect(api.get.mock.calls.filter(([path]) => path === '/home-section-settings')).toHaveLength(2);
  expect(api.get.mock.calls.filter(([path]) => path === '/categories')).toHaveLength(2);
  expect(api.get.mock.calls.filter(([path]) => path === '/banners')).toHaveLength(4);
  expect(api.get.mock.calls.filter(([path]) => path === '/reviews')).toHaveLength(2);
});

test('pulling to refresh reloads the cart from its backend callback', async () => {
  const onRetry = jest.fn().mockResolvedValue([]);
  let screen;
  await act(() => {
    screen = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <Cart items={[]} onRetry={onRetry} />
      </SafeAreaProvider>,
    );
  });

  await act(async () => {
    await screen.root.findByType(RefreshControl).props.onRefresh();
  });

  expect(onRetry).toHaveBeenCalledTimes(1);
});

test('pulling to refresh reloads wishlist items and indicators', async () => {
  api.get.mockResolvedValue({ data: [] });

  function WishlistHarness() {
    const [refreshKey, setRefreshKey] = useState(0);
    return (
      <Wishlist
        userId={1}
        refreshKey={refreshKey}
        onRefreshIndicators={() => setRefreshKey(current => current + 1)}
        onNavigate={jest.fn()}
      />
    );
  }

  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <WishlistHarness />
      </SafeAreaProvider>,
    );
  });

  expect(api.get).toHaveBeenCalledTimes(1);
  await act(async () => {
    screen.root.findByType(RefreshControl).props.onRefresh();
  });

  expect(api.get).toHaveBeenCalledTimes(2);
  expect(api.get).toHaveBeenLastCalledWith('/wishlist/1');
});
