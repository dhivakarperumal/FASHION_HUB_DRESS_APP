import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { RefreshControl } from 'react-native';
import api from '../src/api';
import Account from '../src/Users/Screens/Account';
import ProfileOrders from '../src/Users/Screens/Profile/ProfileOrders';
import { clearScreenCache } from '../src/Users/utils/screenCache';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

jest.mock('../src/Users/Screens/Profile/ProfileOrders', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));
jest.mock('../src/Users/Screens/Profile/ProfileInformation', () => () => null);
jest.mock('../src/Users/Screens/Profile/ProfileAddresses', () => () => null);
jest.mock('../src/Users/Screens/Profile/ProfileChangePassword', () => () => null);
jest.mock('../src/Users/Screens/Profile/ProfileTrackOrder', () => () => null);

jest.mock('lucide-react-native/icons/key-round', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/log-out', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/map-pin', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/package-search', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/shopping-bag', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/user-round', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/chevron-right', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/mail', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/pencil', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/phone', () => ({
  __esModule: true,
  default: () => null,
}));

beforeEach(() => {
  clearScreenCache();
  api.get.mockImplementation(path =>
    Promise.resolve(
      path === '/auth/me'
        ? { data: { user: { id: 8, name: 'Customer' } } }
        : { data: [{ id: 42, order_no: 'FH-42', items: [] }] },
    ),
  );
  ProfileOrders.mockClear();
});

test('opens the first order detail when entering the Orders section', async () => {
  await act(async () => {
    ReactTestRenderer.create(
      <Account
        user={{ id: 8, name: 'Customer' }}
        initialSection="orders"
      />,
    );
    await Promise.resolve();
    await Promise.resolve();
  });

  const calls = ProfileOrders.mock.calls;
  const latestProps = calls[calls.length - 1][0];
  expect(latestProps.orders).toHaveLength(1);
  expect(latestProps.selectedOrderId).toBe('42');
  expect(latestProps.loading).toBe(false);
});

test('refreshes profile and orders when pulling on the Orders tab', async () => {
  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <Account
        user={{ id: 8, name: 'Customer' }}
        initialSection="orders"
      />,
    );
    await Promise.resolve();
    await Promise.resolve();
  });

  const initialProfileRequests = api.get.mock.calls.filter(
    ([path]) => path === '/auth/me',
  ).length;
  const initialOrderRequests = api.get.mock.calls.filter(
    ([path]) => path === '/orders/my',
  ).length;

  await act(async () => {
    await renderer.root.findByType(RefreshControl).props.onRefresh();
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(
    api.get.mock.calls.filter(([path]) => path === '/auth/me'),
  ).toHaveLength(initialProfileRequests + 1);
  expect(
    api.get.mock.calls.filter(([path]) => path === '/orders/my'),
  ).toHaveLength(initialOrderRequests + 1);
});

test('highlights the active account tab and swaps password and track-order positions', async () => {
  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <Account
        user={{ id: 8, name: 'Customer' }}
        initialSection="profile"
      />,
    );
    await Promise.resolve();
  });

  const tabs = renderer.root.findAll(
    node => node.props.accessibilityRole === 'tab',
  );
  const quickLinkTabs = tabs
    .filter(tab => typeof tab.props.onPress === 'function')
    .slice(0, 4);
  expect(quickLinkTabs[0].props.accessibilityState.selected).toBe(true);
  expect(quickLinkTabs[0].props.className).toContain('bg-primary/10');
  expect(quickLinkTabs[0].props.className).toContain('border-primary');
  expect(quickLinkTabs[1].props.className).toContain('border-secondary-light');
  expect(quickLinkTabs[2].props.className).toContain('border-secondary-light');
  expect(quickLinkTabs[3].props.className).toContain('border-secondary-light');

  const trackOrderTab = renderer.root.findByProps({
    accessibilityLabel: 'Track order',
  });
  expect(trackOrderTab.props.accessibilityState.selected).toBe(false);
  expect(trackOrderTab.props.className).toContain('border-secondary-light');

  act(() => renderer.unmount());
});
