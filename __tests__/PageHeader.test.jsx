import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, test } from '@jest/globals';
import { Image } from 'react-native';
import PageHeader from '../src/Users/Components/PageHeader';

test('renders full-width header with explicit image dimensions matching 2048x768', () => {
  let screen;

  act(() => {
    screen = ReactTestRenderer.create(
      <PageHeader
        eyebrow="Collection"
        title="Shop"
        subtitle="Discover your style"
      />,
    );
  });

  expect(
    screen.root.find(node => node.props.children === 'Collection'),
  ).toBeTruthy();
  expect(screen.root.find(node => node.props.children === 'Shop')).toBeTruthy();
  expect(
    screen.root.find(node => node.props.children === 'Discover your style'),
  ).toBeTruthy();

  const container = screen.root.find(
    node => node.props.accessibilityRole === 'header',
  );
  act(() => {
    container.props.onLayout({ nativeEvent: { layout: { width: 360 } } });
  });

  const phoneImage = screen.root.findAllByType(Image)[0];
  // Exact 2048x768 ratio at 360px => 360 x 135 (smaller than hero banner 210px)
  expect(phoneImage.props.style[1]).toEqual({ width: 360, height: 135 });
  expect(phoneImage.props.style[1].height).toBeLessThan(210);

  act(() => {
    container.props.onLayout({ nativeEvent: { layout: { width: 800 } } });
  });

  const tabletImage = screen.root.findAllByType(Image)[0];
  // Exact 2048x768 ratio at 800px => 800 x 300 (smaller than hero banner 430px)
  expect(tabletImage.props.style[1]).toEqual({ width: 800, height: 300 });
  expect(tabletImage.props.style[1].height).toBeLessThan(430);

  act(() => {
    screen.unmount();
  });
});
