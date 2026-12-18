import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { Modal, Text } from 'react-native';
import ProfileOrders from '../src/Users/Screens/Profile/ProfileOrders';

jest.mock('lucide-react-native/icons/badge-check', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/box', () => ({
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
jest.mock('lucide-react-native/icons/package-check', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/truck', () => ({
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
  items: [],
};

test('shows selected order details in a sheet and closes from its header', () => {
  const onSelectOrder = jest.fn();
  let renderer;
  act(() => {
    renderer = ReactTestRenderer.create(
      <ProfileOrders
        orders={[order]}
        loading={false}
        error=""
        onRetry={jest.fn()}
        onNavigate={jest.fn()}
        selectedOrderId="42"
        onSelectOrder={onSelectOrder}
      />,
    );
  });

  expect(renderer.root.findByType(Modal).props.visible).toBe(true);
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
