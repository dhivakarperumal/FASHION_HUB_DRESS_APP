import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import api from '../src/api';
import UserHeader from '../src/Users/Navigation/UserHeader';

jest.mock('../src/api', () => ({
  __esModule: true,
  API_BASE_URL: 'https://example.com/api',
  default: { get: jest.fn() },
}));

jest.mock('lucide-react-native/icons/chevron-right', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/clipboard-list', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/search', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/user-round', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/x', () => ({
  __esModule: true,
  default: () => null,
}));

const sampleProducts = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  name: `Silk Saree ${index + 1}`,
  category: 'Sarees',
  subcategory: 'Bridal',
  image: `https://example.com/saree-${index + 1}.jpg`,
}));

beforeEach(() => {
  api.get.mockResolvedValue({ data: { products: sampleProducts } });
});

test('filters up to 6 live search results, opens a product, and submits full search to Shop', async () => {
  const onNavigate = jest.fn();
  const onOpenProduct = jest.fn();
  let screen;

  await act(async () => {
    screen = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <UserHeader
          user={{ name: 'Thenuga' }}
          onNavigate={onNavigate}
          onOpenProduct={onOpenProduct}
        />
      </SafeAreaProvider>,
    );
  });

  await act(async () => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search products')
      .props.onPress();
  });

  expect(api.get).toHaveBeenCalledWith('/products/public');

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search dresses, categories')
      .props.onChangeText('Bridal');
  });

  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Silk Saree 1'),
  ).toBeTruthy();
  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Silk Saree 6'),
  ).toBeTruthy();
  expect(
    screen.root.findAll(node => node.props.accessibilityLabel === 'Silk Saree 7'),
  ).toHaveLength(0);

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Silk Saree 2')
      .props.onPress();
  });
  expect(onOpenProduct).toHaveBeenCalledWith(sampleProducts[1]);

  await act(async () => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search products')
      .props.onPress();
  });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search dresses, categories')
      .props.onChangeText('  Saree  ');
  });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search')
      .props.onPress();
  });
  expect(onNavigate).toHaveBeenCalledWith('Shop', { search: 'Saree' });

  act(() => {
    screen.unmount();
  });
});
