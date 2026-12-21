import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { Modal, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ProfileOrders from '../src/Users/Screens/Profile/ProfileOrders';

jest.mock('lucide-react-native/icons/badge-check', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/box', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/calendar-days', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/chevron-down', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/circle-x', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/credit-card', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/map-pin', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/package-check', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/shopping-bag', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/truck', () => ({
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

const order = {
  id: 42,
  order_no: 'FH-42',
  status: 'shipped',
  created_at: '2025-01-01',
  total_amount: 1250,
  customer_name: 'Customer Name',
  customer_phone: '5551234',
  sub_total: 1100,
  discount_amount: 50,
  gst_amount: 55,
  gst_rate: 5,
  tax_mode: 'Tax Exclusive',
  delivery_charge: 40,
  delivery_base_charge: 30,
  delivery_distance_charge: 10,
  delivery_express_charge: 0,
  delivery_distance_km: 2,
  payment_method: 'Cash on Delivery',
  payment_status: 'Pending',
  coupon_code: 'SAVE50',
  courier_name: 'Fast Courier',
  courier_number: 'TRACK-42',
  customers: [
    {
      name: 'Customer Name',
      email: 'customer@example.com',
      phone: '5551234',
      address: '12 Main Street',
      city: 'Tirupattur',
      district: 'Tirupattur',
      state: 'Tamil Nadu',
      pincode: '635601',
    },
  ],
  items: [
    {
      product_id: 7,
      product_name: 'Coat Suit Reception',
      price: 1100,
      quantity: 1,
      color: 'Black',
      size: 'S',
      images: [],
    },
  ],
};

test('shows selected order details in a sheet and closes from its header', () => {
  const onSelectOrder = jest.fn();
  let renderer;
  act(() => {
    renderer = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <ProfileOrders
          orders={[order]}
          loading={false}
          error=""
          onRetry={jest.fn()}
          onNavigate={jest.fn()}
          selectedOrderId="42"
          onSelectOrder={onSelectOrder}
        />
      </SafeAreaProvider>,
    );
  });

  expect(renderer.root.findByType(Modal).props.visible).toBe(true);
  const detailLabels = renderer.root
    .findAllByType(Text)
    .map(text => text.props.children);
  for (const label of [
    'Placed on',
    'Payment method',
    'Estimated delivery',
    'Order Tracking',
    'Customer Details',
    'Delivery Address',
    'Shipment Details',
    'Payment Summary',
    'Items (1)',
    'customer@example.com',
    'TRACK-42',
  ]) {
    expect(detailLabels).toContain(label);
  }
  expect(
    renderer.root
      .findAllByType(Text)
      .some(text => text.props.children === 'FH-42'),
  ).toBe(true);

  act(() => {
    renderer.root
      .findByProps({ accessibilityLabel: 'Close order details' })
      .props.onPress();
  });

  expect(onSelectOrder).toHaveBeenCalledWith('');
});
