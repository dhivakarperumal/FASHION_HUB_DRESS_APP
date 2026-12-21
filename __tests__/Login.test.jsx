import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Image, Keyboard, ScrollView } from 'react-native';
import { expect, jest, test } from '@jest/globals';
import api from '../src/api';
import Login from '../src/Auth/Login';
import { CustomAlertProvider } from '../src/Components/CustomAlert';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { post: jest.fn() },
  setTokenCache: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn().mockResolvedValue(null),
    removeItem: jest.fn().mockResolvedValue(undefined),
    setItem: jest.fn().mockResolvedValue(undefined),
    setMany: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('lucide-react-native/icons/arrow-right', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/eye', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/eye-off', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/info', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/lock-keyhole', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/mail', () => ({
  __esModule: true,
  default: () => null,
}));

test('login validation uses the branded custom alert dialog', async () => {
  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <CustomAlertProvider>
        <Login onLogin={jest.fn()} />
      </CustomAlertProvider>,
    );
  });

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Sign in')
      .props.onPress();
  });

  const alert = screen.root.find(node => node.props.accessibilityRole === 'alertdialog');
  expect(alert.props.accessibilityLabel).toBe('Sign in required');
  expect(JSON.stringify(screen.toJSON())).toContain(
    'Enter your email or mobile number and password to continue.',
  );
  expect(api.post).not.toHaveBeenCalled();

  act(() => screen.unmount());
});

test('renders the correct field icons and full-width sign-in button', async () => {
  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <CustomAlertProvider>
        <Login onLogin={jest.fn()} />
      </CustomAlertProvider>,
    );
  });

  const fieldIcons = screen.root.findAll(
    node => node.props.color === '#5A135E' && node.props.size === 20,
  );
  expect(fieldIcons).toHaveLength(2);

  const signInButton = screen.root.find(
    node => node.props.accessibilityLabel === 'Sign in',
  );
  const signInStyles = signInButton.props.style({ pressed: false });
  expect(signInStyles).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        width: '100%',
        height: 54,
        backgroundColor: '#4A1730',
        borderWidth: 2,
        borderColor: '#C9A45C',
      }),
    ]),
  );

  act(() => screen.unmount());
});

test('increases scroll padding when the keyboard opens', async () => {
  const listeners = {};
  const addListenerSpy = jest.spyOn(Keyboard, 'addListener')
    .mockImplementation((eventName, handler) => {
      listeners[eventName] = handler;
      return { remove: jest.fn() };
    });
  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <CustomAlertProvider>
        <Login onLogin={jest.fn()} />
      </CustomAlertProvider>,
    );
  });

  const scrollView = screen.root.findByType(ScrollView);
  expect(scrollView.props.contentContainerStyle.paddingBottom).toBe(32);
  act(() => listeners.keyboardDidShow());
  expect(scrollView.props.contentContainerStyle.paddingBottom).toBe(132);
  act(() => listeners.keyboardDidHide());
  expect(scrollView.props.contentContainerStyle.paddingBottom).toBe(32);

  act(() => screen.unmount());
  addListenerSpy.mockRestore();
});

test('keeps the Fashion Hub logo at a compact explicit size', async () => {
  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <CustomAlertProvider>
        <Login onLogin={jest.fn()} />
      </CustomAlertProvider>,
    );
  });

  const logo = screen.root.findByType(Image);
  expect(logo.props.style).toEqual(
    expect.objectContaining({ width: 108, height: 108 }),
  );

  act(() => screen.unmount());
});
