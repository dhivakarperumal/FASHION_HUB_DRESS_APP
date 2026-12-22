import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { Modal, Text } from 'react-native';
import RNPrint from 'react-native-print';
import api from '../src/api';
import Order from '../src/Admin/Screens/Order';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('react-native-print', () => ({
  __esModule: true,
  default: { print: jest.fn() },
}));
jest.mock('../src/Admin/Components/GlobalSearchFilter/GlobalSearchFilter', () => () => null);
jest.mock('lucide-react-native/icons/calendar-days', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/check', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/chevron-right', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/circle-alert', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/clipboard-list', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/grid-2x2', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/list', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/printer', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/receipt-text', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/refresh-cw', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/shopping-bag', () => ({ __esModule: true, default: () => null }));

test('closing status update does not open an order details bottom sheet', async () => {
  api.get.mockResolvedValue({
    data: [{
      id: 42,
      order_no: 'FH-42',
      order_status: 'Packed',
      customer_name: 'Test Customer',
      customer: { phone: '9876543210' },
      total_amount: 1250,
      paid_amount: 0,
      created_at: '2026-01-01',
    }],
  });
  const onViewOrder = jest.fn();
  let renderer;

  await act(async () => {
    renderer = ReactTestRenderer.create(
      <Order onViewOrder={onViewOrder} />,
    );
    await Promise.resolve();
  });

  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Update status for order FH-42' }).props.onPress();
  });
  expect(renderer.root.findAllByType(Modal).some((modal) => modal.props.visible)).toBe(true);

  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Close status update' }).props.onPress();
  });
  expect(renderer.root.findAllByType(Modal).some((modal) => modal.props.visible)).toBe(false);
  expect(renderer.root.findAllByType(Text).some((text) => text.props.children === 'Order Details')).toBe(false);

  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'View details for order FH-42' }).props.onPress();
  });
  expect(onViewOrder).toHaveBeenCalledWith(expect.objectContaining({ orderNo: 'FH-42' }));
});

test('prints the selected order receipt from the order card', async () => {
  const order = {
      id: 42,
      order_no: 'FH-42',
      order_status: 'Packed',
      customer_name: 'Test Customer',
      customer: { phone: '9876543210' },
      items: [{ product_name: 'Silk Dress', quantity: 2, price: 625 }],
      total_amount: 1250,
      paid_amount: 0,
      created_at: '2026-01-01',
  };
  api.get.mockImplementation((path) => Promise.resolve({
    data: path === '/receipt-settings'
      ? { logoUrl: 'data:image/png;base64,TE9HTw==' }
      : [order],
  }));
  RNPrint.print.mockResolvedValue(undefined);
  let renderer;

  await act(async () => {
    renderer = ReactTestRenderer.create(<Order />);
    await Promise.resolve();
  });
  await act(async () => {
    await renderer.root.findByProps({
      accessibilityLabel: 'Print receipt for order FH-42',
    }).props.onPress();
  });

  expect(RNPrint.print).toHaveBeenCalledWith(expect.objectContaining({
    jobName: 'Order-FH-42',
    html: expect.stringContaining('Silk Dress'),
  }));
  expect(api.get).toHaveBeenCalledWith('/orders', { params: { status: 'all' } });
});
