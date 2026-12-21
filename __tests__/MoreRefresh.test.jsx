import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { RefreshControl, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import api from '../src/api';
import About from '../src/Users/Screens/About';
import Contact from '../src/Users/Screens/Contact';
import More from '../src/Users/Screens/More';
import PrivacyPolicy from '../src/Users/Screens/PrivacyPolicy';
import ProfileAddresses from '../src/Users/Screens/Profile/ProfileAddresses';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

test('removes duplicate destinations and refreshes the account profile', async () => {
  api.get.mockResolvedValue({
    data: { user: { id: 3, name: 'Updated name' } },
  });
  const onUserUpdate = jest.fn();
  let renderer;

  await act(() => {
    renderer = ReactTestRenderer.create(
      <More
        user={{ id: 3, name: 'Customer' }}
        onNavigate={jest.fn()}
        onLogout={jest.fn()}
        onUserUpdate={onUserUpdate}
      />,
    );
  });

  const labels = renderer.root
    .findAllByType(Text)
    .map(node => node.props.children);
  expect(labels).not.toContain('More');
  expect(labels).not.toContain('Your account and app options.');
  expect(labels).not.toContain('My Orders');
  expect(labels).not.toContain('My Wishlist');
  expect(labels).not.toContain('Shop');

  await act(async () => {
    await renderer.root.findByType(RefreshControl).props.onRefresh();
  });

  expect(api.get).toHaveBeenCalledWith('/auth/me');
  expect(onUserUpdate).toHaveBeenCalledWith({ id: 3, name: 'Updated name' });
});

test('content-only pages expose local pull-to-refresh controls', async () => {
  for (const Screen of [About, Contact, PrivacyPolicy]) {
    let renderer;
    await act(() => {
      renderer = ReactTestRenderer.create(<Screen onNavigate={jest.fn()} />);
    });

    await act(async () => {
      await renderer.root.findByType(RefreshControl).props.onRefresh();
    });

    await act(() => renderer.unmount());
  }
});

test('refreshing the Addresses tab reloads saved addresses', async () => {
  api.get.mockReset();
  api.get.mockResolvedValue({ data: { addresses: [] } });
  const onRefreshComplete = jest.fn();
  let renderer;

  await act(async () => {
    renderer = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <ProfileAddresses
          profile={{ name: 'Customer' }}
          refreshToken={0}
          onRefreshComplete={onRefreshComplete}
        />
      </SafeAreaProvider>,
    );
  });

  await act(async () => {
    renderer.update(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <ProfileAddresses
          profile={{ name: 'Customer' }}
          refreshToken={1}
          onRefreshComplete={onRefreshComplete}
        />
      </SafeAreaProvider>,
    );
  });

  expect(api.get).toHaveBeenCalledTimes(2);
  expect(api.get).toHaveBeenLastCalledWith('/auth/me/addresses');
  expect(onRefreshComplete).toHaveBeenCalledWith(1, 'addresses');

  await act(() => {
    renderer.root
      .findByProps({ accessibilityLabel: 'Add your first address' })
      .props.onPress();
  });
  act(() => {
    renderer.root
      .findByProps({ accessibilityLabel: 'Select state' })
      .props.onPress();
  });
  act(() => {
    renderer.root
      .findByProps({ accessibilityLabel: 'State option: Tamil Nadu' })
      .props.onPress();
  });

  expect(
    renderer.root
      .findAllByType(Text)
      .some(text => text.props.children === 'Tamil Nadu'),
  ).toBe(true);
});
