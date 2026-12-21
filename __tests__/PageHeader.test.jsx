import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, test } from '@jest/globals';
import { Image } from 'react-native';
import PageHeader from '../src/Users/Components/PageHeader';

test('renders full-width header using exact image ratio with zero cropping', () => {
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

  const images = screen.root.findAllByType(Image);
  expect(images).toHaveLength(1);
  expect(images[0].props.resizeMode).toBe('contain');

  const container = screen.root.find(
    node => node.props.accessibilityRole === 'header',
  );
  act(() => {
    container.props.onLayout({ nativeEvent: { layout: { width: 360 } } });
  });

  const phoneCard = screen.root.find(
    node => typeof node.props.style?.[1]?.height === 'number',
  );
  // Exact 2048x768 ratio at 360px => 135px (smaller than hero banner 210px)
  expect(phoneCard.props.style[1].height).toBe(135);
  expect(phoneCard.props.style[1].height).toBeLessThan(210);

  act(() => {
    container.props.onLayout({ nativeEvent: { layout: { width: 800 } } });
  });

  const tabletCard = screen.root.find(
    node => typeof node.props.style?.[1]?.height === 'number',
  );
  // Exact 2048x768 ratio at 800px => 300px (smaller than hero banner 430px)
  expect(tabletCard.props.style[1].height).toBe(300);
  expect(tabletCard.props.style[1].height).toBeLessThan(430);

  act(() => {
    screen.unmount();
  });
});
