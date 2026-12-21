import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Image, Modal, Text } from 'react-native';
import { expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import api from '../src/api';
import Products from '../src/Admin/Screens/Products';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn(), post: jest.fn(), delete: jest.fn() },
  API_BASE_URL: 'https://example.test/api',
}));

test('loads products and opens product details', async () => {
  api.get
    .mockResolvedValueOnce({
    data: {
      products: [{
        id: 'product-1',
        name: 'Silk dress',
        category: 'Dresses',
        final_selling_price: 2400,
        total_stock: 8,
        status: 'Low Stock',
        images: [{ url: '/uploads/silk-dress.jpg' }],
      }],
      pagination: { total: 2, totalPages: 2 },
      stats: { total: 1, active: 0, lowStock: 1, outOfStock: 0 },
      filters: { categories: ['Dresses'], purities: [] },
    },
    })
    .mockResolvedValueOnce({
      data: {
        products: [{
          id: 'product-2',
          name: 'Cotton dress',
          category: 'Dresses',
          final_selling_price: 1800,
          total_stock: 12,
          status: 'Active',
          images: [],
        }],
        pagination: { total: 2, totalPages: 2 },
      },
    });
  let renderer;
  const onViewProduct = jest.fn();

  try {
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 400, height: 800 },
            insets: { top: 24, right: 0, bottom: 24, left: 0 },
          }}
        >
          <Products onNavigate={jest.fn()} onViewProduct={onViewProduct} />
        </SafeAreaProvider>,
      );
    });
    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(api.get).toHaveBeenNthCalledWith(1, '/products/mine', {
      params: {
        page: 1,
        limit: 100,
        search: '',
        status: 'All',
        category: '',
        stockStatus: '',
        lastPriceUpdate: '',
        sortBy: 'created_at',
        sortOrder: 'desc',
      },
    });
    expect(api.get).toHaveBeenNthCalledWith(2, '/products/mine', {
      params: {
        page: 2,
        limit: 100,
        search: '',
        status: 'All',
        category: '',
        stockStatus: '',
        lastPriceUpdate: '',
        sortBy: 'created_at',
        sortOrder: 'desc',
      },
    });
    expect(
      renderer.root.findAllByType(Text).some((node) => node.props.children === 'Silk dress'),
    ).toBe(true);
    expect(
      renderer.root.findAllByType(Text).some((node) => node.props.children === 'Cotton dress'),
    ).toBe(true);
    expect(renderer.root.findAllByProps({ accessibilityLabel: 'Previous page' })).toHaveLength(0);
    expect(renderer.root.findByType(Image).props.source).toEqual({
      uri: 'https://example.test/uploads/silk-dress.jpg',
    });
    const viewButton = renderer.root.findByProps({
      accessibilityLabel: 'View Silk dress',
    });
    expect(renderer.root.findAllByProps({ accessibilityLabel: 'Edit product' }).length).toBeGreaterThan(0);
    expect(renderer.root.findAllByProps({ accessibilityLabel: 'Stock Update product' }).length).toBeGreaterThan(0);
    expect(renderer.root.findAllByProps({ accessibilityLabel: 'Delete product' }).length).toBeGreaterThan(0);
    ReactTestRenderer.act(() => {
      renderer.root.findAllByProps({ accessibilityLabel: 'Stock Update product' })[0].props.onPress();
    });
    expect(renderer.root.findByProps({ accessibilityLabel: 'New stock level' }).props.value).toBe('8');
    ReactTestRenderer.act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Decrease stock' }).props.onPress();
    });
    expect(renderer.root.findByProps({ accessibilityLabel: 'New stock level' }).props.value).toBe('7');
    ReactTestRenderer.act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Increase stock' }).props.onPress();
    });
    expect(renderer.root.findByProps({ accessibilityLabel: 'New stock level' }).props.value).toBe('8');
    ReactTestRenderer.act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'New stock level' }).props.onChangeText('0');
    });
    expect(renderer.root.findByProps({ accessibilityLabel: 'Decrease stock' }).props.disabled).toBe(true);
    ReactTestRenderer.act(() => {
      renderer.root.findAllByType(Modal)
        .find((modal) => modal.props.visible)
        .props.onRequestClose();
    });

    ReactTestRenderer.act(() => viewButton.props.onPress());
    expect(onViewProduct).toHaveBeenCalledWith(expect.objectContaining({ id: 'product-1' }));

  } finally {
    if (renderer) {
      ReactTestRenderer.act(() => renderer.unmount());
    }
  }
});
