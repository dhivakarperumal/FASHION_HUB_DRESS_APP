/**
 * @format
 */

import React, { type ReactNode } from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async () => null,
    setItem: async () => undefined,
    removeItem: async () => undefined,
  },
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => <View>{children}</View>,
    SafeAreaView: ({ children }: { children: ReactNode }) => <View>{children}</View>,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    useSafeAreaFrame: () => ({ x: 0, y: 0, width: 400, height: 800 }),
  };
});
jest.mock('react-native-print', () => ({
  __esModule: true,
  default: { print: jest.fn().mockResolvedValue(undefined) },
}));
import App from '../App';

jest.mock('react-native-razorpay', () => ({
  __esModule: true,
  default: { open: jest.fn() },
}));

jest.mock('react-native-geolocation-service', () => ({
  __esModule: true,
  default: {
    getCurrentPosition: jest.fn(),
    requestAuthorization: jest.fn(),
  },
}));

test('shows the welcome screen on first launch and remembers when it is completed', async () => {
  let renderer: ReturnType<typeof ReactTestRenderer.create> | undefined;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
    await Promise.resolve();
    await Promise.resolve();
  });

  if (!renderer) throw new Error('The app did not render.');
  expect(
    renderer.root.findByProps({ accessibilityLabel: 'Welcome to Fashion Hub' }),
  ).toBeTruthy();

  await ReactTestRenderer.act(async () => {
    await renderer.root.findByProps({ accessibilityLabel: 'Skip welcome slides' }).props.onPress();
  });

  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Welcome to Fashion Hub' }),
  ).toHaveLength(0);
  ReactTestRenderer.act(() => renderer.unmount());
}, 15000);
