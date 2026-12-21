import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import InnerHeader, {
  InnerHeaderAction,
} from '../src/Users/Navigation/InnerHeader';

const mockArrowLeft = jest.fn(() => null);
jest.mock('lucide-react-native/icons/arrow-left', () => ({
  __esModule: true,
  default: props => mockArrowLeft(props),
}));

function renderWithSafeArea(element) {
  return ReactTestRenderer.create(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 400, height: 800 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      {element}
    </SafeAreaProvider>,
  );
}

test('renders title, subtitle, and handles back press', () => {
  const onBack = jest.fn();
  let screen;

  act(() => {
    screen = renderWithSafeArea(
      <InnerHeader
        title="About Us"
        subtitle="Our story & craft"
        onBack={onBack}
      />,
    );
  });

  expect(
    screen.root.find(node => node.props.children === 'About Us'),
  ).toBeTruthy();
  expect(
    screen.root.find(node => node.props.children === 'Our story & craft'),
  ).toBeTruthy();
  expect(mockArrowLeft).toHaveBeenCalledWith(
    expect.objectContaining({ color: '#FFD86B' }),
  );

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Go back')
      .props.onPress();
  });

  expect(onBack).toHaveBeenCalledTimes(1);

  act(() => {
    screen.unmount();
  });
});

test('disables back button when backDisabled is true and renders right action badge', () => {
  const onBack = jest.fn();
  const onCartPress = jest.fn();
  let screen;

  act(() => {
    screen = renderWithSafeArea(
      <InnerHeader
        title="Secure Checkout"
        onBack={onBack}
        backDisabled
        rightAction={
          <InnerHeaderAction
            label="Cart"
            count={3}
            idPrefix="test_cart"
            onPress={onCartPress}
          >
            {null}
          </InnerHeaderAction>
        }
      />,
    );
  });

  const backButton = screen.root.find(
    node => node.props.accessibilityLabel === 'Go back',
  );
  expect(backButton.props.disabled).toBe(true);
  expect(backButton.props.accessibilityState.disabled).toBe(true);

  const cartButton = screen.root.find(
    node => node.props.accessibilityLabel === 'Cart, 3 items',
  );
  expect(cartButton).toBeTruthy();

  act(() => {
    cartButton.props.onPress();
  });
  expect(onCartPress).toHaveBeenCalledTimes(1);

  act(() => {
    screen.unmount();
  });
});
