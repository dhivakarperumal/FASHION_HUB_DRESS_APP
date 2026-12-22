import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { RefreshControl, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import useProducts from '../src/Users/hooks/useProducts';
import Shop from '../src/Users/Screens/Shop';

jest.mock('../src/Users/hooks/useProducts', () => jest.fn());
jest.mock('../src/Users/Components/ProductCard', () => () => null);

jest.mock('lucide-react-native/icons/chevron-down', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/chevron-left', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/chevron-right', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/check', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/search', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/sliders-horizontal', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/x', () => ({
  __esModule: true,
  default: () => null,
}));

const products = [
  {
    id: 1,
    name: 'Women Dress',
    category: 'Dresses',
    gender: 'Women',
    mrp: 1200,
    offer_price: 900,
    rating: 4.5,
    variants: [{ colorName: 'Red', sizes: ['M'] }],
  },
  {
    id: 2,
    name: 'Men Jacket',
    category: 'Jackets',
    gender: 'Men',
    mrp: 1500,
    offer_price: 1200,
    rating: 4,
    variants: [{ colorName: 'Blue', sizes: ['L'] }],
  },
];

beforeEach(() => {
  useProducts.mockReturnValue({
    products,
    isLoading: false,
    error: '',
    retry: jest.fn(),
  });
});

test('shows product skeletons while the catalog is loading', async () => {
  useProducts.mockReturnValue({
    products: [],
    isLoading: true,
    error: '',
    retry: jest.fn(),
  });

  let screen;
  await act(() => {
    screen = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <Shop wishlistIds={new Set()} />
      </SafeAreaProvider>,
    );
  });

  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Loading products'),
  ).toBeTruthy();
});

test('opens the filter sidebar and filters products by gender', async () => {
  let screen;
  await act(() => {
    screen = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <Shop wishlistIds={new Set()} />
      </SafeAreaProvider>,
    );
  });

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Filters')
      .props.onPress();
  });
  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Men')
      .props.onPress();
  });

  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Show 1 style'),
  ).toBeTruthy();

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Show 1 style')
      .props.onPress();
  });
  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Filters, 1 active'),
  ).toBeTruthy();
});

test('pulling to refresh reloads the shop catalog', async () => {
  const retry = jest.fn().mockResolvedValue(undefined);
  useProducts.mockReturnValue({
    products,
    isLoading: false,
    error: '',
    retry,
  });

  let screen;
  await act(() => {
    screen = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <Shop wishlistIds={new Set()} />
      </SafeAreaProvider>,
    );
  });

  await act(async () => {
    await screen.root.findByType(RefreshControl).props.onRefresh();
  });

  expect(retry).toHaveBeenCalledTimes(1);
});

test('removes category pills and product count text and paginates below', async () => {
  const manyProducts = Array.from({ length: 8 }, (_, index) => ({
    id: index + 1,
    name: `Style ${index + 1}`,
    category: index % 2 === 0 ? 'Denim Collection' : 'Wedding Wear',
    gender: 'Women',
    mrp: 1500,
    offer_price: 1000,
    rating: 4,
    variants: [{ colorName: 'Red', sizes: ['M'] }],
  }));
  useProducts.mockReturnValue({
    products: manyProducts,
    isLoading: false,
    error: '',
    retry: jest.fn(),
  });

  let screen;
  await act(() => {
    screen = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <Shop wishlistIds={new Set()} />
      </SafeAreaProvider>,
    );
  });

  const renderedText = screen.root
    .findAllByType(Text)
    .map(node =>
      Array.isArray(node.props.children)
        ? node.props.children.join('')
        : String(node.props.children ?? ''),
    )
    .join(' | ');
  expect(renderedText).not.toContain('Denim Collection');
  expect(renderedText).not.toContain('8 products');
  expect(renderedText).not.toContain('All (8)');

  const page1 = screen.root.find(node => node.props.accessibilityLabel === 'Page 1');
  const page2 = screen.root.find(node => node.props.accessibilityLabel === 'Page 2');
  expect(page1.props.accessibilityState.selected).toBe(true);
  expect(page2.props.accessibilityState.selected).toBe(false);

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Next page').props.onPress();
  });

  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Page 2').props.accessibilityState.selected,
  ).toBe(true);
});
