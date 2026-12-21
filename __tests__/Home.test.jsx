import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { expect, jest, test } from '@jest/globals';
import api from '../src/api';
import Home from '../src/Admin/Screens/Home';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
  API_BASE_URL: 'https://example.test/api',
}));

test('loads dashboard data and routes quick actions', async () => {
  api.get.mockResolvedValue({
    data: {
      stats: [{ id: 'total_customers', label: 'Total Customers', value: 12 }],
      totalOrdersCount: 1,
      orderStatusCounts: { Pending: 1 },
      revenueTrends: [{ label: 'Today', revenue: 1200 }],
      recentOrders: [{ id: 'ORD-1', customer: 'Customer', amount: 1200, status: 'Pending' }],
      topProducts: [],
    },
  });
  const onNavigate = jest.fn();
  let renderer;

  try {
    await act(async () => {
      renderer = ReactTestRenderer.create(<Home onNavigate={onNavigate} />);
    });

    expect(api.get).toHaveBeenCalledWith('/dashboard', {
      params: { datePreset: 'all', startDate: '', endDate: '' },
    });
    expect(
      renderer.root.findAllByType(Text).some((node) => node.props.children === '12'),
    ).toBe(true);

    const addDressAction = renderer.root.findByProps({
      accessibilityLabel: 'Add Dress: Create a product listing',
    });
    await act(async () => {
      addDressAction.props.onPress();
    });
    expect(onNavigate).toHaveBeenCalledWith('AddProduct');
  } finally {
    if (renderer) {
      await act(async () => renderer.unmount());
    }
  }
});
