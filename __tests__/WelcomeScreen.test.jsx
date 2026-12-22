import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Dimensions, ScrollView, StyleSheet } from 'react-native';
import { expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import WelcomeScreen from '../src/WelcomeScreen/WelcomeScreen';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }) => <View>{children}</View>,
    SafeAreaView: ({ children }) => <View>{children}</View>,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('lucide-react-native/icons/arrow-right', () => ({
  __esModule: true,
  default: () => null,
}));

function getPaginationTabs(renderer) {
  return renderer.root.findAll(
    node =>
      node.type === 'View' &&
      node.props.accessibilityRole === 'tab' &&
      node.props.accessibilityLabel?.startsWith('Welcome slide '),
  );
}

test('renders three swipeable fashion slides with matching pagination and navigation', async () => {
  Dimensions.set({
    window: { width: 390, height: 844, scale: 1, fontScale: 1 },
    screen: { width: 390, height: 844, scale: 1, fontScale: 1 },
  });

  const onGetStarted = jest.fn();
  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <SafeAreaProvider>
        <WelcomeScreen onGetStarted={onGetStarted} />
      </SafeAreaProvider>,
    );
  });

  const slides = renderer.root.findAll(
    node => node.type === 'Image' && node.props.accessible,
  );
  expect(slides.map(slide => slide.props.accessibilityLabel)).toEqual([
    'Men’s collection',
    'Women’s collection',
    'Kids’ collection',
  ]);

  let pagination = getPaginationTabs(renderer);
  expect(pagination).toHaveLength(3);
  expect(pagination[0].props.accessibilityState.selected).toBe(true);
  expect(
    renderer.root.findByProps({ accessibilityLabel: 'Welcome to Fashion Hub' }),
  ).toBeTruthy();

  const carousel = renderer.root.findByType(ScrollView);
  expect(StyleSheet.flatten(carousel.props.style)).toEqual(
    expect.objectContaining({
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      width: 390,
      height: 844,
    }),
  );
  expect(StyleSheet.flatten(carousel.props.contentContainerStyle)).toEqual(
    expect.objectContaining({
      width: 1170,
      height: 844,
    }),
  );
  slides.forEach(slide => {
    const slideStyle = StyleSheet.flatten(slide.props.style);
    expect(slideStyle.width).toBe(390);
    expect(slideStyle.height).toBeGreaterThan(300);
  });
  act(() => {
    carousel.props.onMomentumScrollEnd({
      nativeEvent: { contentOffset: { x: 780 } },
    });
  });

  pagination = getPaginationTabs(renderer);
  expect(pagination[2].props.accessibilityState.selected).toBe(true);

  const getStarted = renderer.root.findByProps({ accessibilityLabel: 'Get started' });
  act(() => getStarted.props.onPress());
  expect(onGetStarted).toHaveBeenCalledTimes(1);

  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Continue as guest' }),
  ).toHaveLength(0);

  act(() => renderer.unmount());
});

test('shows Get Started only on the last slide, omits Next and guest actions, supports dot taps, and clamps offsets', async () => {
  Dimensions.set({
    window: { width: 390, height: 844, scale: 1, fontScale: 1 },
    screen: { width: 390, height: 844, scale: 1, fontScale: 1 },
  });

  const onGetStarted = jest.fn();
  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <SafeAreaProvider>
        <WelcomeScreen onGetStarted={onGetStarted} onContinueAsGuest={jest.fn()} />
      </SafeAreaProvider>,
    );
  });

  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Next welcome slide' }),
  ).toHaveLength(0);
  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Get started' }),
  ).toHaveLength(0);
  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Continue as guest' }),
  ).toHaveLength(0);

  const tab2 = renderer.root.findByProps({
    accessibilityLabel: 'Welcome slide 2 of 3',
  });
  act(() => tab2.props.onPress());
  expect(getPaginationTabs(renderer)[1].props.accessibilityState.selected).toBe(true);
  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Next welcome slide' }),
  ).toHaveLength(0);
  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Get started' }),
  ).toHaveLength(0);
  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Continue as guest' }),
  ).toHaveLength(0);

  const carousel = renderer.root.findByType(ScrollView);
  act(() => {
    carousel.props.onMomentumScrollEnd({
      nativeEvent: { contentOffset: { x: -500 } },
    });
  });
  expect(getPaginationTabs(renderer)[0].props.accessibilityState.selected).toBe(true);

  act(() => {
    carousel.props.onMomentumScrollEnd({
      nativeEvent: { contentOffset: { x: 9999 } },
    });
  });
  expect(getPaginationTabs(renderer)[2].props.accessibilityState.selected).toBe(true);
  expect(
    renderer.root.findByProps({ accessibilityLabel: 'Get started' }),
  ).toBeTruthy();
  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Continue as guest' }),
  ).toHaveLength(0);

  const tab1 = renderer.root.findByProps({
    accessibilityLabel: 'Welcome slide 1 of 3',
  });
  act(() => tab1.props.onPress());
  expect(getPaginationTabs(renderer)[0].props.accessibilityState.selected).toBe(true);
  expect(
    renderer.root.findAllByProps({ accessibilityLabel: 'Get started' }),
  ).toHaveLength(0);

  const skipButton = renderer.root.findByProps({ accessibilityLabel: 'Skip welcome slides' });
  act(() => skipButton.props.onPress());
  expect(onGetStarted).toHaveBeenCalledTimes(1);

  act(() => renderer.unmount());
});
