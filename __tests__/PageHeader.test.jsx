import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, test } from '@jest/globals';
import { Image } from 'react-native';
import PageHeader from '../src/Users/Components/PageHeader';

test('renders light-themed heading only with compact full-width explicit dimensions', () => {
  let screen;

  act(() => {
    screen = ReactTestRenderer.create(<PageHeader title="Shop" />);
  });

  const heading = screen.root.find(node => node.props.children === 'Shop');
  expect(heading).toBeTruthy();
  expect(heading.props.style).toEqual({ color: '#4A0034' });

  const container = screen.root.find(
    node => node.props.accessibilityRole === 'header',
  );
  act(() => {
    container.props.onLayout({ nativeEvent: { layout: { width: 360 } } });
  });

  const phoneImage = screen.root.findAllByType(Image)[0];
  // 0.335 ratio at 360px => 360 x 121 (between 108px and 135px, shorter than hero 210px)
  expect(phoneImage.props.style[1]).toEqual({ width: 360, height: 121 });
  expect(phoneImage.props.style[1].height).toBeLessThan(210);

  act(() => {
    container.props.onLayout({ nativeEvent: { layout: { width: 800 } } });
  });

  const tabletImage = screen.root.findAllByType(Image)[0];
  // Capped at 170px on tablets
  expect(tabletImage.props.style[1]).toEqual({ width: 800, height: 170 });
  expect(tabletImage.props.style[1].height).toBeLessThan(430);

  act(() => {
    screen.unmount();
  });
});
