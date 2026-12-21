import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { expect, jest, test } from '@jest/globals';
import { Modal, ScrollView } from 'react-native';
import api from '../src/api';
import Profile from '../src/Admin/Profiles/Profile';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 24, left: 0, right: 0 }),
}));
jest.mock('../src/Admin/hooks/useAdminRefresh', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/arrow-left', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/log-out', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/mail', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/map-pin', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/phone', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/refresh-cw', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/save', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/shield-check', () => ({ __esModule: true, default: () => null }));
jest.mock('lucide-react-native/icons/user-round', () => ({ __esModule: true, default: () => null }));

test('confirms logout in a custom popup and supports cancel', async () => {
  api.get.mockResolvedValue({
    data: { user: { name: 'Admin', email: 'admin@example.com', role: 'admin' } },
  });
  const onLogout = jest.fn();
  let renderer;

  await act(async () => {
    renderer = ReactTestRenderer.create(<Profile user={{ name: 'Admin' }} onLogout={onLogout} />);
    await Promise.resolve();
  });

  expect(renderer.root.findByType(ScrollView).props.contentContainerStyle.paddingBottom).toBe(120);

  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Open logout confirmation' }).props.onPress();
  });
  expect(renderer.root.findAllByType(Modal).some((modal) => modal.props.visible)).toBe(true);

  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Cancel logout' }).props.onPress();
  });
  expect(renderer.root.findAllByType(Modal).some((modal) => modal.props.visible)).toBe(false);
  expect(onLogout).not.toHaveBeenCalled();

  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Open logout confirmation' }).props.onPress();
  });
  act(() => {
    renderer.root.findByProps({ accessibilityLabel: 'Confirm logout' }).props.onPress();
  });
  expect(onLogout).toHaveBeenCalledTimes(1);
});
