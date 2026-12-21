import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import api from '../src/api';
import UserHeader from '../src/Users/Navigation/UserHeader';
import { clearScreenCache } from '../src/Users/utils/screenCache';

jest.mock('../src/api', () => ({
  __esModule: true,
  API_BASE_URL: 'https://example.com/api',
  default: { get: jest.fn() },
}));

jest.mock('lucide-react-native/icons/chevron-right', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/clipboard-list', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/log-out', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/mail', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/package-search', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/search', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/shield-check', () => ({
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

const sampleProducts = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  name: `Silk Saree ${index + 1}`,
  category: 'Sarees',
  subcategory: 'Bridal',
  image: `https://example.com/saree-${index + 1}.jpg`,
}));

function renderHeader(props) {
  return ReactTestRenderer.create(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 400, height: 800 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      <UserHeader {...props} />
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  clearScreenCache();
  api.get.mockResolvedValue({ data: { products: sampleProducts } });
});

test('filters up to 6 live search results, opens a product, and submits full search to Shop', async () => {
  const onNavigate = jest.fn();
  const onOpenProduct = jest.fn();
  let screen;

  await act(async () => {
    screen = renderHeader({
      user: { name: 'Thenuga' },
      onNavigate,
      onOpenProduct,
    });
  });

  await act(async () => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search products')
      .props.onPress();
  });

  expect(api.get).toHaveBeenCalledWith('/products/public');

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search dresses, categories')
      .props.onChangeText('Bridal');
  });

  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Silk Saree 1'),
  ).toBeTruthy();
  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Silk Saree 6'),
  ).toBeTruthy();
  expect(
    screen.root.findAll(node => node.props.accessibilityLabel === 'Silk Saree 7'),
  ).toHaveLength(0);

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Silk Saree 2')
      .props.onPress();
  });
  expect(onOpenProduct).toHaveBeenCalledWith(sampleProducts[1]);

  await act(async () => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search products')
      .props.onPress();
  });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search dresses, categories')
      .props.onChangeText('  Saree  ');
  });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Search')
      .props.onPress();
  });
  expect(onNavigate).toHaveBeenCalledWith('Shop', { search: 'Saree' });

  act(() => {
    screen.unmount();
  });
});

test('account dropdown hides Admin Panel for non-admin users and confirms logout', async () => {
  const onNavigate = jest.fn();
  const onLogout = jest.fn();
  let screen;

  await act(async () => {
    screen = renderHeader({
      user: { name: 'Thenuga', email: 'thenuga@example.com', role: 'user' },
      onNavigate,
      onLogout,
    });
  });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'My account, Thenuga')
      .props.onPress();
  });

  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'My Profile'),
  ).toBeTruthy();
  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Track Order'),
  ).toBeTruthy();
  expect(
    screen.root.findAll(node => node.props.accessibilityLabel === 'Admin Panel'),
  ).toHaveLength(0);
  expect(
    screen.root.findAll(
      node => node.props.accessibilityLabel === 'Super Admin Panel',
    ),
  ).toHaveLength(0);

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Track Order')
      .props.onPress();
  });
  expect(onNavigate).toHaveBeenCalledWith('Account', { section: 'track' });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'My account, Thenuga')
      .props.onPress();
  });
  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Logout')
      .props.onPress();
  });
  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Log Out')
      .props.onPress();
  });
  expect(onLogout).toHaveBeenCalledTimes(1);

  act(() => {
    screen.unmount();
  });
});

test('guest account action requests the protected account page instead of logging out', async () => {
  const onNavigate = jest.fn();
  const onLogout = jest.fn();
  let screen;

  await act(async () => {
    screen = renderHeader({
      user: null,
      onNavigate,
      onLogout,
    });
  });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'My account')
      .props.onPress();
  });

  expect(onNavigate).toHaveBeenCalledWith('Account');
  expect(onLogout).not.toHaveBeenCalled();

  act(() => {
    screen.unmount();
  });
});

test('account dropdown shows Admin Panel only for admin/superadmin roles', async () => {
  const onOpenAdmin = jest.fn();
  let screen;

  await act(async () => {
    screen = renderHeader({
      user: { name: 'Admin', email: 'admin@gmail.com', role: 'admin' },
      onNavigate: jest.fn(),
      onOpenAdmin,
    });
  });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'My account, Admin')
      .props.onPress();
  });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Admin Panel')
      .props.onPress();
  });
  expect(onOpenAdmin).toHaveBeenCalledTimes(1);

  act(() => {
    screen.unmount();
  });
});
