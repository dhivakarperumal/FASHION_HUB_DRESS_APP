import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { ImageBackground } from 'react-native';
import api from '../src/api';
import BannerSection from '../src/Users/Home/BannerSection';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
  API_BASE_URL: 'https://fashionhub.example/api',
}));

test('uses each active banner mobile image for the hero slides', async () => {
  api.get.mockResolvedValue({
    data: [
      {
        id: 1,
        active: true,
        type: 'hero',
        title: 'Women',
        image: '/women-desktop.png',
        mobile_image: '/women-mobile.png',
        subtitle: 'Desktop subtitle',
        mobile_subtitle: 'Mobile collection',
        mobile_title: 'Fresh styles',
        description: 'A new season collection',
        mobile_description: 'Discover the latest looks.',
      },
      {
        id: 2,
        active: true,
        type: 'hero',
        title: 'Men',
        image: '/men-mobile.png',
      },
      {
        id: 3,
        active: true,
        type: 'hero',
        title: 'Kids',
        image: '/kids.png',
      },
    ],
  });

  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(<BannerSection onNavigate={jest.fn()} />);
    await Promise.resolve();
    await Promise.resolve();
  });

  const carouselContainer = screen.root.find(node => node.props.onLayout);
  act(() => {
    carouselContainer.props.onLayout({
      nativeEvent: { layout: { width: 360 } },
    });
  });

  expect(
    screen.root.findAll(
      node => node.props.className?.includes('overflow-hidden') &&
        node.props.style?.width === 360 &&
        node.props.style?.height === 210,
    ),
  ).toHaveLength(3);

  const imageSources = screen.root
    .findAllByType(ImageBackground)
    .map(node => node.props.source);

  expect(imageSources.slice(0, 3)).toEqual([
    { uri: 'https://fashionhub.example/women-mobile.png' },
    { uri: 'https://fashionhub.example/men-mobile.png' },
    { uri: 'https://fashionhub.example/kids.png' },
  ]);

  const textContent = screen.root.findAll(
    node => [
      'Mobile collection',
      'Fresh styles',
      'Discover the latest looks.',
      'Desktop subtitle',
    ].includes(node.props.children),
  ).map(node => node.props.children);
  expect(textContent).toContain('Mobile collection');
  expect(textContent).toContain('Fresh styles');
  expect(textContent).not.toContain('Discover the latest looks.');
  expect(textContent).not.toContain('Desktop subtitle');
});

test('does not render a static hero when the backend has no active banners', async () => {
  api.get.mockResolvedValue({ data: [] });

  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(<BannerSection onNavigate={jest.fn()} />);
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(screen.root.findAllByType(ImageBackground)).toHaveLength(0);
  expect(
    screen.root.findAll(
      node => node.props.children === 'Grace, Glamour & Elegance',
    ),
  ).toHaveLength(0);
});
