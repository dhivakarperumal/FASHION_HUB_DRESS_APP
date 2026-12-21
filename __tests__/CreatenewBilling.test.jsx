import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Image } from 'react-native';
import { expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import api from '../src/api';
import CreatenewBilling from '../src/Admin/Billings/CreatenewBilling';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
  API_BASE_URL: 'https://example.test/api',
}));

test('adds the selected quantity and respects stock in billing preview and summary', async () => {
  api.get.mockImplementation((path) => {
    if (path === '/products/mine') {
      return Promise.resolve({
        data: {
          products: [{
            id: 42,
            name: 'Navy dress',
            category: 'Dresses',
            status: 'Active',
            image_url: '/uploads/navy-dress.jpg',
            final_selling_price: 1500,
            total_stock: 3,
            variants: [{
              color: 'Navy',
              sizes: ['M'],
              sizesStock: { M: 3 },
            }],
          }],
          pagination: { totalPages: 1 },
        },
      });
    }

    if (path === '/auth/users') {
      return Promise.resolve({ data: { users: [] } });
    }

    return Promise.reject(new Error(`Unexpected API request: ${path}`));
  });

  let renderer;
  try {
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 400, height: 800 },
            insets: { top: 24, right: 0, bottom: 24, left: 0 },
          }}
        >
          <CreatenewBilling />
        </SafeAreaProvider>,
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Add Navy dress' }).props.onPress();
    });
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Increase quantity' }).props.onPress();
      renderer.root.findByProps({ accessibilityLabel: 'Increase quantity' }).props.onPress();
    });

    expect(renderer.root.findByProps({ accessibilityLabel: 'Selected quantity 3' })).toBeTruthy();
    expect(renderer.root.findByProps({ accessibilityLabel: 'Increase quantity' }).props.disabled).toBe(true);

    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Add 3 items to bill' }).props.onPress();
    });
    expect(
      renderer.root.findByProps({ accessibilityLabel: 'Add Navy dress' }).props.accessibilityState.selected,
    ).toBe(true);

    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Continue to preview' }).props.onPress();
    });
    expect(
      renderer.root.findAllByType(Image).some(
        (image) => image.props.source?.uri === 'https://example.test/uploads/navy-dress.jpg',
      ),
    ).toBe(true);

    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Continue to customer' }).props.onPress();
    });
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Customer name *' }).props.onChangeText('Test Customer');
      renderer.root.findByProps({ accessibilityLabel: 'Phone number *' }).props.onChangeText('9876543210');
    });
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Continue to summary' }).props.onPress();
    });

    expect(
      renderer.root.findAllByType(Image).some(
        (image) => image.props.source?.uri === 'https://example.test/uploads/navy-dress.jpg',
      ),
    ).toBe(true);
    expect(renderer.root.findByProps({ accessibilityLabel: 'Quantity for Navy dress' }).props.children).toBe(3);
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Decrease quantity for Navy dress' }).props.onPress();
    });
    expect(renderer.root.findByProps({ accessibilityLabel: 'Quantity for Navy dress' }).props.children).toBe(2);
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Increase quantity for Navy dress' }).props.onPress();
    });
    expect(renderer.root.findByProps({ accessibilityLabel: 'Quantity for Navy dress' }).props.children).toBe(3);
    expect(renderer.root.findByProps({ accessibilityLabel: 'Increase quantity for Navy dress' }).props.disabled).toBe(true);
  } finally {
    if (renderer) act(() => renderer.unmount());
  }
});
