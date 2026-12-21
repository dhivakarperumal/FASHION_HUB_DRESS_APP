import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, test } from '@jest/globals';
import { Image } from 'react-native';
import PageHeader from '../src/Users/Components/PageHeader';

test('renders eyebrow, title, subtitle, and background image with compact height', () => {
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
  expect(screen.root.findAllByType(Image)).toHaveLength(1);

  const container = screen.root.find(
    node => node.props.accessibilityRole === 'header',
  );
  act(() => {
    container.props.onLayout({ nativeEvent: { layout: { width: 360 } } });
  });

  const phoneCard = screen.root.find(
    node => typeof node.props.style?.[1]?.height === 'number',
  );
  // Hero banner is max(210, width * 0.58) => 210px at 360px
  expect(phoneCard.props.style[1].height).toBeGreaterThanOrEqual(124);
  expect(phoneCard.props.style[1].height).toBeLessThan(210);

  act(() => {
    container.props.onLayout({ nativeEvent: { layout: { width: 800 } } });
  });

  const tabletCard = screen.root.find(
    node => typeof node.props.style?.[1]?.height === 'number',
  );
  // Hero banner is min(430, width * 0.58) => 430px at 800px
  expect(tabletCard.props.style[1].height).toBe(180);
  expect(tabletCard.props.style[1].height).toBeLessThan(430);

  act(() => {
    screen.unmount();
  });
});
