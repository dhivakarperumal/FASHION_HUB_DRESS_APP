import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { Image } from 'react-native';
import api from '../src/api';
import BannerSection from '../src/Users/Home/BannerSection';
import { clearScreenCache } from '../src/Users/utils/screenCache';

beforeEach(() => {
  clearScreenCache();
});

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

  const measuredBanners = screen.root.findAll(
    node => node.props.style?.width === 360 && node.props.style?.height === 210,
  );
  expect(measuredBanners.length).toBeGreaterThanOrEqual(3);

  const imageSources = screen.root
    .findAllByType(Image)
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

  act(() => {
    screen.unmount();
  });
});

test('uses HTTPS for backend banner URLs returned with HTTP', async () => {
  api.get.mockResolvedValue({
    data: [
      {
        id: 1,
        active: true,
        type: 'hero',
        image: 'http://fashionhub.example/uploads/banners/hero.png',
      },
    ],
  });

  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(<BannerSection onNavigate={jest.fn()} />);
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(screen.root.findByType(Image).props.source).toEqual({
    uri: 'https://fashionhub.example/uploads/banners/hero.png',
  });

  act(() => {
    screen.unmount();
  });
});

test('does not render a static hero when the backend has no active banners', async () => {
  api.get.mockResolvedValue({ data: [] });

  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(<BannerSection onNavigate={jest.fn()} />);
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(screen.root.findAllByType(Image)).toHaveLength(0);
  expect(
    screen.root.findAll(
      node => node.props.children === 'Grace, Glamour & Elegance',
    ),
  ).toHaveLength(0);
});

test('auto-swipes every 12 seconds and loops forward from slide 1 without reversing', async () => {
  jest.useFakeTimers();
  try {
    api.get.mockResolvedValue({
      data: [
        { id: 1, active: true, type: 'hero', title: 'Slide 1', image: '/1.png' },
        { id: 2, active: true, type: 'hero', title: 'Slide 2', image: '/2.png' },
        { id: 3, active: true, type: 'hero', title: 'Slide 3', image: '/3.png' },
      ],
    });

    let screen;
    await act(async () => {
      screen = ReactTestRenderer.create(
        <BannerSection onNavigate={jest.fn()} />,
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const carouselContainer = screen.root.find(node => node.props.onLayout);
    act(() => {
      carouselContainer.props.onLayout({
        nativeEvent: { layout: { width: 360 } },
      });
    });

    const scrollView = screen.root.find(node => node.props.horizontal === true);
    const scrollTo = jest.spyOn(scrollView.instance, 'scrollTo');
    scrollTo.mockClear();

    act(() => {
      jest.advanceTimersByTime(12000);
    });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 360, animated: true });

    act(() => {
      jest.advanceTimersByTime(12000);
    });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 720, animated: true });

    act(() => {
      jest.advanceTimersByTime(12000);
    });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 1080, animated: true });

    act(() => {
      jest.advanceTimersByTime(550);
    });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: false });

    act(() => {
      jest.advanceTimersByTime(11450);
    });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 360, animated: true });

    act(() => {
      screen.unmount();
    });
  } finally {
    jest.useRealTimers();
  }
});
