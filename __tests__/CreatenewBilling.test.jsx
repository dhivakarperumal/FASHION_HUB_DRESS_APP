import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Image, Modal, Text } from 'react-native';
import { expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import api from '../src/api';
import CreatenewBilling from '../src/Admin/Billings/CreatenewBilling';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
  API_BASE_URL: 'https://example.test/api',
}));

async function renderCreatedBill(onNavigate) {
  api.get.mockImplementation((path) => {
    if (path === '/products/mine') {
      return Promise.resolve({
        data: {
          products: [{
            id: 21,
            name: 'Linen kurta',
            category: 'Menswear',
            status: 'Active',
            final_selling_price: 1200,
            total_stock: 5,
          }],
          pagination: { totalPages: 1 },
        },
      });
    }
    if (path === '/auth/users') return Promise.resolve({ data: { users: [] } });
    return Promise.reject(new Error(`Unexpected API request: ${path}`));
  });
  api.post.mockResolvedValue({ data: { order_no: 'FH-OR-0331' } });

  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 0, left: 0 },
        }}
      >
        <CreatenewBilling onNavigate={onNavigate} />
      </SafeAreaProvider>,
    );
    await Promise.resolve();
    await Promise.resolve();
  });

  act(() => renderer.root.findByProps({ accessibilityLabel: 'Add Linen kurta' }).props.onPress());
  act(() => renderer.root.findByProps({ accessibilityLabel: 'Add 1 item to bill' }).props.onPress());
  act(() => renderer.root.findByProps({ accessibilityLabel: 'Continue to preview' }).props.onPress());
  act(() => renderer.root.findByProps({ accessibilityLabel: 'Continue to customer' }).props.onPress());
  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Customer name *' }).props.onChangeText('Test Customer');
    renderer.root.findByProps({ accessibilityLabel: 'Phone number *' }).props.onChangeText('9876543210');
  });
  act(() => renderer.root.findByProps({ accessibilityLabel: 'Continue to summary' }).props.onPress());
  await act(async () => {
    renderer.root.findByProps({ accessibilityLabel: 'Save bill' }).props.onPress();
    await Promise.resolve();
  });
  return renderer;
}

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
      return Promise.resolve({
        data: {
          users: [{
            id: 7,
            role: 'user',
            name: 'Test Customer',
            phone: '9876543210',
            email: 'test@example.com',
          }],
        },
      });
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
    expect(
      renderer.root.findAllByType(Text).some((text) => text.props.children === 'Total bill'),
    ).toBe(false);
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

    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Continue to customer' }).props.onPress();
    });
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Saved customer (optional)' }).props.onPress();
    });
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Search saved customers' }).props.onChangeText('Test');
    });
    expect(renderer.root.findByProps({
      accessibilityLabel: 'Select customer Test Customer',
    })).toBeTruthy();
    act(() => {
      renderer.root.findByProps({
        accessibilityLabel: 'Select customer Test Customer',
      }).props.onPress();
    });
    expect(renderer.root.findByProps({ accessibilityLabel: 'Customer name *' }).props.value).toBe('Test Customer');
    expect(renderer.root.findByProps({ accessibilityLabel: 'Phone number *' }).props.value).toBe('9876543210');
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Continue to summary' }).props.onPress();
    });

    expect(
      renderer.root.findAllByType(Text).some((text) => text.props.children === 'Total bill'),
    ).toBe(true);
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

    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Preview bill' }).props.onPress();
    });
    expect(renderer.root.findByProps({ accessibilityLabel: 'Quantity for Navy dress' }).props.children).toBe(3);
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Remove Navy dress' }).props.onPress();
    });
    expect(renderer.root.findAllByProps({ accessibilityLabel: 'Quantity for Navy dress' })).toHaveLength(0);
  } finally {
    if (renderer) act(() => renderer.unmount());
  }
});

test('shows a custom bill confirmation with a working cancel action', async () => {
  const onNavigate = jest.fn();
  const renderer = await renderCreatedBill(onNavigate);
  try {
    expect(renderer.root.findByProps({ accessibilityLabel: 'Cancel bill confirmation' })).toBeTruthy();
    expect(renderer.root.findByProps({ accessibilityLabel: 'View bills' })).toBeTruthy();
    expect(renderer.root.findAllByType(Text).some((text) => text.props.children === 'FH-OR-0331')).toBe(true);

    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Cancel bill confirmation' }).props.onPress();
    });

    expect(renderer.root.findAllByType(Modal).some((modal) => modal.props.visible)).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();
  } finally {
    act(() => renderer.unmount());
  }
});

test('navigates to bills from the custom bill confirmation', async () => {
  const onNavigate = jest.fn();
  const renderer = await renderCreatedBill(onNavigate);
  try {
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'View bills' }).props.onPress();
    });
    expect(onNavigate).toHaveBeenCalledWith('Billing');
    expect(renderer.root.findAllByType(Modal).some((modal) => modal.props.visible)).toBe(false);
  } finally {
    act(() => renderer.unmount());
  }
});
