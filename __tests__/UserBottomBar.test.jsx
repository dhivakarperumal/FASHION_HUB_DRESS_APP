import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import UserBottomBar from '../src/Users/Navigation/UserBottomBar';

test('shows five navigation actions and routes through the raised cart button', async () => {
  const onNavigate = jest.fn();
  let screen;

  await act(async () => {
    screen = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 0, right: 0, bottom: 24, left: 0 },
        }}
      >
        <UserBottomBar
          activeRoute="Account"
          cartCount={2}
          wishlistCount={1}
          onNavigate={onNavigate}
        />
      </SafeAreaProvider>,
    );
  });

  for (const label of ['Home', 'Shop', 'Cart', 'Wishlist', 'More']) {
    expect(
      screen.root.find(node => node.props.accessibilityLabel === label),
    ).toBeTruthy();
  }
  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'More')
      .props.accessibilityState.selected,
  ).toBe(true);

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Cart')
      .props.onPress();
  });
  expect(onNavigate).toHaveBeenCalledWith('Cart');
});
