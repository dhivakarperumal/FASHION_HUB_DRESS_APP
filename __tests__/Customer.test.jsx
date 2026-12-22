import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { Text } from 'react-native';
import api from '../src/api';
import Customer from '../src/Admin/Customers/Customer';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/Components/CustomAlert', () => ({
  __esModule: true,
  default: { alert: jest.fn() },
}));
jest.mock('../src/Admin/Components/GlobalSearchFilter/GlobalSearchFilter', () => () => null);
jest.mock('../src/Admin/Commencomponents/ImagePageHeader', () => ({ children }) => children);
jest.mock('../src/Admin/hooks/useAdminRefresh', () => () => null);
jest.mock('../src/Components/Skeleton', () => ({ SkeletonList: () => null }));
jest.mock('lucide-react-native/icons/eye', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/file-text', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/grid-2x2', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/list', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/square-pen', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/plus', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/refresh-cw', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/shopping-bag', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/trash-2', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/users-round', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/x', () => ({ __esModule: true, default: () => null }));

test('loads all orders from the supported endpoint and displays their customer names', async () => {
  api.get.mockImplementation((path) => Promise.resolve({
    data: path === '/orders'
      ? [{
          id: 42,
          customer_name: 'Test Buyer',
          customer_phone: '9876543210',
          total_amount: 1250,
        }]
      : [],
  }));
  let renderer;

  await act(async () => {
    renderer = ReactTestRenderer.create(<Customer />);
    await Promise.resolve();
  });

  expect(api.get).toHaveBeenCalledWith('/orders', { params: { status: 'all' } });
  expect(renderer.root.findAllByType(Text).some((node) => node.props.children === 'Test Buyer')).toBe(true);
});
