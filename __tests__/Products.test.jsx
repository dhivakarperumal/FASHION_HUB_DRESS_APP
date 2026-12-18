import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Image, Text } from 'react-native';
import { expect, jest, test } from '@jest/globals';
import api from '../src/api';
import Products from '../src/Admin/Screens/Products';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn(), post: jest.fn(), delete: jest.fn() },
  API_BASE_URL: 'https://example.test/api',
}));

test('loads products and opens product details', async () => {
  api.get.mockResolvedValue({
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
      pagination: { total: 1, totalPages: 1 },
      stats: { total: 1, active: 0, lowStock: 1, outOfStock: 0 },
      filters: { categories: ['Dresses'], purities: [] },
    },
  });
  let renderer;
  const onViewProduct = jest.fn();

  try {
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <Products onNavigate={jest.fn()} onViewProduct={onViewProduct} />,
      );
    });
    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(api.get).toHaveBeenCalledWith('/products/mine', {
      params: {
        page: 1,
        limit: 10,
        search: '',
        status: 'All',
        category: '',
        purity: '',
        stockStatus: '',
        lastPriceUpdate: '',
        sortBy: 'created_at',
        sortOrder: 'desc',
      },
    });
    expect(
      renderer.root.findAllByType(Text).some((node) => node.props.children === 'Silk dress'),
    ).toBe(true);
    expect(renderer.root.findByType(Image).props.source).toEqual({
      uri: 'https://example.test/uploads/silk-dress.jpg',
    });
    const viewButton = renderer.root.findByProps({
      accessibilityLabel: 'View Silk dress',
    });
    ReactTestRenderer.act(() => viewButton.props.onPress());
    expect(onViewProduct).toHaveBeenCalledWith(expect.objectContaining({ id: 'product-1' }));

  } finally {
    if (renderer) {
      ReactTestRenderer.act(() => renderer.unmount());
    }
  }
});
