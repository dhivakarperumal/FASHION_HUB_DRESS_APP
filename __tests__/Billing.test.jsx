import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import RNPrint from 'react-native-print';
import api from '../src/api';
import Billing from '../src/Admin/Screens/Billing';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));
jest.mock('react-native-print', () => ({
  __esModule: true,
  default: { print: jest.fn() },
}));
jest.mock('../src/Admin/Components/GlobalSearchFilter/GlobalSearchFilter', () => () => null);
jest.mock('lucide-react-native/icons/credit-card', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/chevron-left', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/chevron-right', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/dollar-sign', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/eye', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/plus', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/printer', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/receipt-text', () => ({ __esModule: true, default: () => null }));

test('prints a shop order receipt from its billing card', async () => {
  const listOrder = {
      id: 42,
      order_no: 'FH-42',
      order_type: 'shop',
      order_status: 'Delivered',
      payment_status: 'Paid',
      customer_name: 'Test Customer',
      items: [{ product_name: 'List snapshot', quantity: 1, price: 1250 }],
      total_amount: 1250,
      paid_amount: 1250,
      created_at: '2026-01-01',
  };
  const apiOrder = {
    ...listOrder,
    items: [{ product_name: 'Silk Dress', quantity: 1, price: 1250 }],
  };
  api.get.mockImplementation((path, config) => {
    if (path === '/receipt-settings') {
      return Promise.resolve({
        data: {
          logoUrl: 'data:image/png;base64,TE9HTw==',
          shopName: 'Fashion Hub Test Studio',
          address: '145 Park Road, Erode',
          gstNumber: '33TEST1234',
          phone: '9876543210',
          email: 'shop@example.com',
          footerMessage: 'Thank you from Test Studio',
        },
      });
    }
    return Promise.resolve({
      data: [config?.params?.status === 'all' ? apiOrder : listOrder],
    });
  });
  RNPrint.print.mockResolvedValue(undefined);
  let renderer;

  await act(async () => {
    renderer = ReactTestRenderer.create(<Billing />);
    await Promise.resolve();
  });
  await act(async () => {
    await renderer.root.findByProps({
      accessibilityLabel: 'Print receipt for order #ORD-42',
    }).props.onPress();
  });

  expect(RNPrint.print).toHaveBeenCalledWith(expect.objectContaining({
    jobName: 'Order-FH-42',
    html: expect.stringContaining('Silk Dress'),
  }));
  expect(RNPrint.print.mock.calls[0][0].html).toContain(
    '<img class="brand-logo" src="data:image/png;base64,TE9HTw==" alt="Shop logo">',
  );
  const printedHtml = RNPrint.print.mock.calls[0][0].html;
  expect(printedHtml).toContain('<h1 class="brand-shop-name">Fashion Hub Test Studio</h1>');
  expect(printedHtml).toContain('145 Park Road, Erode');
  expect(printedHtml).toContain('GSTIN: 33TEST1234');
  expect(printedHtml).toContain('Phone: 9876543210');
  expect(printedHtml).toContain('Email: shop@example.com');
  expect(printedHtml).toContain('Thank you from Test Studio');
  expect(api.get).toHaveBeenCalledWith('/orders', { params: { status: 'all' } });
  expect(api.get).toHaveBeenCalledWith('/receipt-settings');
});
