import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { Image, Text } from 'react-native';
import api from '../src/api';
import RNPrint from 'react-native-print';
import Orderdetails from '../src/Admin/Orders/Orderdetails';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn() },
  API_BASE_URL: 'https://example.test/api',
}));
jest.mock('react-native-print', () => ({
  __esModule: true,
  default: { print: jest.fn().mockResolvedValue('Order-FH-42') },
}));
jest.mock('lucide-react-native/icons/check', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/circle-alert', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/package', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/refresh-cw', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/truck', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/user-round', () => ({ __esModule: true, default: () => null }));
jest.mock('../src/Admin/hooks/useAdminRefresh', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/Admin/Commencomponents/ImagePageHeader', () => {
  const { View: NativeView } = require('react-native');
  return function MockImagePageHeader({ children }) {
    return <NativeView>{children}</NativeView>;
  };
});

test('prints a formatted receipt for the loaded order', async () => {
  RNPrint.print.mockClear();
  const order = {
    id: 42,
    order_no: 'FH-42',
    status: 'Order Placed',
    customer_name: 'Test Customer',
    customer: {
      name: 'Test Customer',
      phone: '9876543210',
      address: '145 Park Road',
    },
    order_type: 'Online',
    payment_method: 'Cash on Delivery',
    payment_status: 'Pending',
    created_at: '2026-01-01T12:00:00.000Z',
    items: [{
      product_name: 'Coat Suit Reception',
      color: 'Black',
      size: 'S',
      quantity: 1,
      price: 9359.22,
    }],
    sub_total: 9359.22,
    gst_rate: 3,
    gst_amount: 280.78,
    delivery_charge: 35.44,
    total_amount: 9675.44,
  };
  api.get.mockImplementation((path) => Promise.resolve({
    data: path === '/receipt-settings'
      ? { logoUrl: 'data:image/png;base64,TE9HTw==' }
      : [order],
  }));
  let renderer;

  act(() => {
    renderer = ReactTestRenderer.create(
      <Orderdetails order={{ id: 42, orderNo: 'FH-42', raw: order }} />,
    );
  });

  await act(async () => {
    renderer.root.findByProps({ accessibilityLabel: 'Print order receipt' }).props.onPress();
    await Promise.resolve();
  });

  expect(RNPrint.print).toHaveBeenCalledTimes(1);
  const printOptions = RNPrint.print.mock.calls[0][0];
  expect(printOptions.jobName).toBe('Order-FH-42');
  expect(printOptions.html).toContain('Coat Suit Reception');
  expect(printOptions.html).toContain('Black / S');
  expect(printOptions.html).toContain('Billed &amp; shipped to');
  expect(printOptions.html).toContain('₹9,675.44');
  expect(printOptions.html).toContain('data:image/png;base64,TE9HTw==');
  expect(api.get).toHaveBeenCalledWith('/orders', { params: { status: 'all' } });
});

test('shows order product images from relative and nested image fields', () => {
  const order = {
    id: 42,
    order_no: 'FH-42',
    items: [
      { product_id: 1, product_name: 'Navy dress', image_url: '/uploads/navy-dress.jpg' },
      { product_id: 2, product_name: 'Red dress', product: { image_url: 'uploads/red-dress.jpg' } },
    ],
  };
  let renderer;

  act(() => {
    renderer = ReactTestRenderer.create(<Orderdetails order={{ id: 42, orderNo: 'FH-42', raw: order }} />);
  });

  const imageUris = renderer.root.findAllByType(Image).map((image) => image.props.source.uri);
  expect(imageUris).toEqual([
    'https://example.test/uploads/navy-dress.jpg',
    'https://example.test/uploads/red-dress.jpg',
  ]);
});

test('opens the custom form for each special order status action', () => {
  const order = {
    id: 42,
    order_no: 'FH-42',
    status: 'Packed',
    items: [],
  };
  let renderer;

  act(() => {
    renderer = ReactTestRenderer.create(<Orderdetails order={{ id: 42, orderNo: 'FH-42', raw: order }} />);
  });

  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Update order status' }).props.onPress();
  });
  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Select order status Shipped' }).props.onPress();
  });
  expect(renderer.root.findAllByType(Text).some((text) => text.props.children === 'Courier Name *')).toBe(true);

  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Back to status options' }).props.onPress();
  });
  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Select order status Cancelled' }).props.onPress();
  });
  expect(renderer.root.findAllByType(Text).some((text) => text.props.children === 'Cancellation Reason *')).toBe(true);
});

test('shows a custom confirmation after updating order status', async () => {
  api.put.mockResolvedValue({ data: {} });
  const order = {
    id: 42,
    order_no: 'FH-42',
    status: 'Packed',
    items: [],
  };
  let renderer;

  act(() => {
    renderer = ReactTestRenderer.create(<Orderdetails order={{ id: 42, orderNo: 'FH-42', raw: order }} />);
  });
  act(() => renderer.root.findByProps({ accessibilityLabel: 'Update order status' }).props.onPress());
  act(() => renderer.root.findByProps({ accessibilityLabel: 'Select order status Shipped' }).props.onPress());
  act(() => renderer.root.findByProps({ accessibilityLabel: 'Courier name' }).props.onChangeText('Fast Courier'));
  act(() => renderer.root.findByProps({ accessibilityLabel: 'Tracking number' }).props.onChangeText('TRACK-42'));

  await act(async () => {
    renderer.root.findByProps({ accessibilityLabel: 'Mark order as shipped' }).props.onPress();
    await Promise.resolve();
  });

  expect(api.put).toHaveBeenCalledWith('/orders/42/status', expect.objectContaining({ status: 'Shipped' }));
  expect(renderer.root.findByProps({ accessibilityLabel: 'Close order status message' })).toBeTruthy();
  expect(renderer.root.findAllByType(Text).some((text) => text.props.children === 'Status changed to Shipped.')).toBe(true);

  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Close order status message' }).props.onPress();
  });
  expect(renderer.root.findAllByProps({ accessibilityLabel: 'Close order status message' })).toHaveLength(0);
});
