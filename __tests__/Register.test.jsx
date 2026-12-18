import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';
import { beforeEach, expect, jest, test } from '@jest/globals';
import Register from '../src/Auth/Register';
import api from '../src/api';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { post: jest.fn() },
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
jest.mock('lucide-react-native/icons/lock-keyhole', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/mail', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/phone', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/user-round', () => ({
  __esModule: true,
  default: () => null,
}));

function fillField(screen, label, value) {
  const input = screen.root.find(
    node => node.type === TextInput && node.props.accessibilityLabel === label,
  );
  act(() => input.props.onChangeText(value));
}

function fillValidForm(screen, confirmPassword = 'Fashion123') {
  fillField(screen, 'Full name', 'Fashion Customer');
  fillField(screen, 'Email address', 'CUSTOMER@example.com');
  fillField(screen, 'Mobile number', '9876543210');
  fillField(screen, 'Password', 'Fashion123');
  fillField(screen, 'Confirm password', confirmPassword);
}

beforeEach(() => {
  api.post.mockReset();
});

test('registers a customer and returns to sign-in with the email identifier', async () => {
  api.post.mockResolvedValue({ data: { message: 'Registration successful' } });
  const onRegistered = jest.fn();
  let screen;
  await act(() => {
    screen = ReactTestRenderer.create(<Register onRegistered={onRegistered} />);
  });
  fillValidForm(screen);

  await act(async () => {
    const submit = screen.root.find(
      node => node.props.accessibilityLabel === 'Create account',
    );
    await submit.props.onPress();
  });

  expect(api.post).toHaveBeenCalledWith('/auth/register', {
    username: 'Fashion Customer',
    email: 'customer@example.com',
    phone: '9876543210',
    status: 'Active',
    password: 'Fashion123',
  });
  expect(onRegistered).toHaveBeenCalledWith('customer@example.com');
});

test('does not send registration when passwords do not match', async () => {
  let screen;
  await act(() => {
    screen = ReactTestRenderer.create(<Register />);
  });
  fillValidForm(screen, 'Different123');

  await act(async () => {
    const submit = screen.root.find(
      node => node.props.accessibilityLabel === 'Create account',
    );
    await submit.props.onPress();
  });

  expect(api.post).not.toHaveBeenCalled();
  const alert = screen.root.find(node => node.props.accessibilityRole === 'alert');
  expect(alert.props.accessibilityLabel).toBe('Passwords do not match.');
});
