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

  const imageSources = screen.root
    .findAllByType(ImageBackground)
    .map(node => node.props.source);

  expect(imageSources.slice(0, 3)).toEqual([
    { uri: 'https://fashionhub.example/women-mobile.png' },
    { uri: 'https://fashionhub.example/men-mobile.png' },
    { uri: 'https://fashionhub.example/kids.png' },
  ]);
});
