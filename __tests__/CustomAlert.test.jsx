import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Pressable, Text } from 'react-native';
import { expect, jest, test } from '@jest/globals';
import Alert, { CustomAlertProvider } from '../src/Components/CustomAlert';

jest.mock('lucide-react-native/icons/info', () => ({
  __esModule: true,
  default: () => null,
}));

function AlertTrigger({ onOpened }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open confirmation"
      onPress={() => {
        Alert.alert('Delete record?', 'This action cannot be undone.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: onOpened },
        ]);
      }}
    >
      <Text>Open</Text>
    </Pressable>
  );
}

test('custom alert displays branded dialog and runs the selected action', () => {
  const onDelete = jest.fn();
  let screen;
  act(() => {
    screen = ReactTestRenderer.create(
      <CustomAlertProvider>
        <AlertTrigger onOpened={onDelete} />
      </CustomAlertProvider>,
    );
  });

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Open confirmation')
      .props.onPress();
  });

  expect(screen.root.find(node => node.props.accessibilityLabel === 'Delete record?'))
    .toBeTruthy();
  expect(screen.root.find(node => node.props.accessibilityLabel === 'Cancel')).toBeTruthy();
  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Delete')
      .props.onPress();
  });
  expect(onDelete).toHaveBeenCalledTimes(1);
  expect(
    screen.root.findAll(node => node.props.accessibilityLabel === 'Delete record?'),
  ).toHaveLength(0);

  act(() => {
    screen.unmount();
  });
});
