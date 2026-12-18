import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import { expect, jest, test } from '@jest/globals';
import api from '../src/api';
import ProductsDetails from '../src/Admin/Products/ProductsDetails';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), delete: jest.fn() },
  API_BASE_URL: 'https://example.test/api',
}));

test('loads product details and switches detail tabs', async () => {
  api.get.mockResolvedValue({
    data: {
      id: 'dress-1',
      name: 'Blue cotton dress',
      category: 'Dresses',
      subcategory: 'Casual',
      mrp: 1800,
      final_selling_price: 1500,
      total_stock: 6,
      rating: 4.5,
      images: [{ url: '/uploads/blue-dress.jpg' }],
      variants: [{
        color: 'Blue',
        colorName: 'Blue',
        images: ['/uploads/blue-dress-variant.jpg'],
        sizesStock: { M: 2, L: 4 },
      }],
      description: {
        about: 'A soft everyday cotton dress.',
        product_details: { Fabric: 'Cotton', Neckline: 'Round neck' },
      },
    },
  });

  let renderer;
  try {
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <ProductsDetails
          product={{ id: 'dress-1', name: 'Blue cotton dress' }}
          onNavigate={jest.fn()}
          onEditProduct={jest.fn()}
        />,
      );
    });
    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(api.get).toHaveBeenCalledWith('/products/dress-1');
    expect(
      renderer.root.findAllByType(Text).some((node) => node.props.children === 'Blue cotton dress'),
    ).toBe(true);

    const imagesTab = renderer.root.findByProps({ accessibilityLabel: 'Images tab' });
    ReactTestRenderer.act(() => imagesTab.props.onPress());
    expect(
      renderer.root.findAllByType(Text).some((node) => (
        Array.isArray(node.props.children)
          ? node.props.children.join('').includes('Product Images (2)')
          : String(node.props.children).includes('Product Images (2)')
      )),
    ).toBe(true);
  } finally {
    if (renderer) {
      ReactTestRenderer.act(() => renderer.unmount());
    }
  }
}, 15000);
