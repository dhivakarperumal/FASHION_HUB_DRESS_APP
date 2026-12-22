import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import {
  Keyboard,
  RefreshControl,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { expect, jest, test } from '@jest/globals';
import api from '../src/api';
import Login from '../src/Auth/Login';
import { CustomAlertProvider } from '../src/Components/CustomAlert';
import { signInWithGoogle } from '../src/services/googleAuth';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { post: jest.fn() },
  setTokenCache: jest.fn(),
}));

jest.mock('../src/services/googleAuth', () => ({
  __esModule: true,
  googleAuthError: jest.fn(error => error?.message || 'Google sign-in failed.'),
  signInWithGoogle: jest.fn(),
}));

const serializeRenderer = screen =>
  JSON.stringify(screen.toJSON(), (key, value) =>
    key === '_owner' ? undefined : value,
  );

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
jest.mock('lucide-react-native/icons/user-round', () => ({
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
  expect(serializeRenderer(screen)).toContain(
    'Enter your email or mobile number and password to continue.',
  );
  expect(api.post).not.toHaveBeenCalled();

  act(() => screen.unmount());
});

test('pull-to-refresh resets the sign-in form', async () => {
  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <CustomAlertProvider>
        <Login onLogin={jest.fn()} />
      </CustomAlertProvider>,
    );
  });

  act(() => {
    screen.root.find(
      node => node.props.accessibilityLabel === 'Password',
    ).props.onChangeText('secret');
  });

  const refreshControl = screen.root.findByType(RefreshControl);
  await act(async () => {
    await refreshControl.props.onRefresh();
  });

  expect(
    screen.root.find(
      node => node.props.accessibilityLabel === 'Password',
    ).props.value,
  ).toBe('');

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
    node => node.props.color === '#5A135E' && node.props.size === 19,
  );
  expect(fieldIcons).toHaveLength(2);

  const signInButton = screen.root.find(
    node => node.props.accessibilityLabel === 'Sign in',
  );
  expect(StyleSheet.flatten(signInButton.props.style)).toEqual(
    expect.objectContaining({
      width: '100%',
      height: 50,
      borderRadius: 25,
      backgroundColor: '#560542',
    }),
  );
  const rendered = serializeRenderer(screen);
  expect(rendered).not.toContain('Forgot Password?');
  expect(rendered).not.toContain('Welcome Back');
  expect(rendered).not.toContain('Sign in with your Fashion Hub account to continue.');

  act(() => screen.unmount());
});

test('renders only Google in the social row and a separate Continue as Guest button', async () => {
  const onContinueAsGuest = jest.fn();
  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <CustomAlertProvider>
        <Login onLogin={jest.fn()} onContinueAsGuest={onContinueAsGuest} />
      </CustomAlertProvider>,
    );
  });

  const socialButtons = screen.root.findAll(
    node =>
      node.props.accessibilityRole === 'button' &&
      typeof node.props.onPress === 'function' &&
      ['Continue with Google', 'Continue with Apple'].includes(
        node.props.accessibilityLabel,
      ),
  );
  expect(socialButtons.map(node => node.props.accessibilityLabel)).toEqual([
    'Continue with Google',
  ]);
  expect(StyleSheet.flatten(socialButtons[0].props.style)).toEqual(
    expect.objectContaining({
      width: '100%',
      height: 50,
      borderRadius: 25,
    }),
  );
  expect(serializeRenderer(screen)).toContain('Continue with Google');

  const guestButton = screen.root.find(
    node =>
      node.props.accessibilityRole === 'button' &&
      typeof node.props.onPress === 'function' &&
      node.props.accessibilityLabel === 'Continue as guest',
  );
  act(() => guestButton.props.onPress());
  expect(onContinueAsGuest).toHaveBeenCalledTimes(1);

  act(() => screen.unmount());
});

test('completes Google sign-in through the app session', async () => {
  const onLogin = jest.fn();
  const user = { id: 'google-user', name: 'Google User', role: 'user' };
  const token = 'google-token';
  signInWithGoogle.mockResolvedValue({ idToken: 'google-id-token' });
  api.post.mockResolvedValue({ data: { user, token } });

  let screen;
  await act(async () => {
    screen = ReactTestRenderer.create(
      <CustomAlertProvider>
        <Login onLogin={onLogin} />
      </CustomAlertProvider>,
    );
  });

  const googleButton = screen.root.find(
    node => node.props.accessibilityLabel === 'Continue with Google',
  );
  await act(async () => {
    await googleButton.props.onPress();
  });

  expect(signInWithGoogle).toHaveBeenCalledTimes(1);
  expect(api.post).toHaveBeenCalledWith('/auth/google-login', {
    credential: 'google-id-token',
  });
  expect(onLogin).toHaveBeenCalledWith(user, token);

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
  const showEvent = listeners.keyboardDidShow ? 'keyboardDidShow' : 'keyboardWillShow';
  const hideEvent = listeners.keyboardDidHide ? 'keyboardDidHide' : 'keyboardWillHide';
  expect(StyleSheet.flatten(scrollView.props.contentContainerStyle).paddingBottom).toBe(32);
  act(() => listeners[showEvent]({ endCoordinates: { height: 310 } }));
  expect(StyleSheet.flatten(scrollView.props.contentContainerStyle).paddingBottom).toBe(342);
  act(() => listeners[hideEvent]());
  expect(StyleSheet.flatten(scrollView.props.contentContainerStyle).paddingBottom).toBe(32);
  act(() => listeners[showEvent]());
  expect(StyleSheet.flatten(scrollView.props.contentContainerStyle).paddingBottom).toBe(320);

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

  const logo = screen.root.find(
    node => node.props.accessibilityLabel === 'Fashion Hub logo',
  );
  expect(logo.props.style).toEqual(
    expect.objectContaining({ width: 118, height: 116 }),
  );
  expect(serializeRenderer(screen)).toContain('FASHION');
  expect(serializeRenderer(screen)).toContain('HUB');

  act(() => screen.unmount());
});
