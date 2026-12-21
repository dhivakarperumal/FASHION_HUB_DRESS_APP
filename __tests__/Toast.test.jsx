import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider, showToast } from '../src/Users/Components/Toast';

jest.mock('lucide-react-native/icons/circle-check', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/circle-x', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/info', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/triangle-alert', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/x', () => ({
  __esModule: true,
  default: () => null,
}));

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

function renderToastTree() {
  return ReactTestRenderer.create(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 400, height: 800 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      <ToastProvider>
        <React.Fragment />
      </ToastProvider>
    </SafeAreaProvider>,
  );
}

test('shows success and error toasts, supports manual dismiss, and auto-dismisses', () => {
  // Calling showToast without a mounted provider should safely no-op
  expect(() => showToast({ type: 'info', message: 'No provider' })).not.toThrow();

  let screen;
  act(() => {
    screen = renderToastTree();
  });

  act(() => {
    showToast({
      type: 'success',
      title: 'Added to cart',
      message: 'Silk Saree added to your bag.',
    });
  });

  expect(
    screen.root.find(node => node.props.children === 'Added to cart'),
  ).toBeTruthy();
  expect(
    screen.root.find(
      node => node.props.children === 'Silk Saree added to your bag.',
    ),
  ).toBeTruthy();

  // Manual dismiss
  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Dismiss notification')
      .props.onPress();
    jest.advanceTimersByTime(250);
  });

  expect(
    screen.root.findAll(node => node.props.children === 'Added to cart'),
  ).toHaveLength(0);

  // Error toast auto-dismisses after default error duration
  act(() => {
    showToast({
      type: 'error',
      title: 'Order failed',
      message: 'Could not place your order.',
    });
  });
  expect(
    screen.root.find(node => node.props.children === 'Order failed'),
  ).toBeTruthy();

  act(() => {
    jest.advanceTimersByTime(4000);
  });
  expect(
    screen.root.findAll(node => node.props.children === 'Order failed'),
  ).toHaveLength(0);

  act(() => {
    screen.unmount();
  });
});
