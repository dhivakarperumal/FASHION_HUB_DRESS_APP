import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

const CLOSED_BOTTOM_PADDING = 32;
const DEFAULT_OPEN_BOTTOM_PADDING = 320;
const KEYBOARD_CLEARANCE = 32;

export default function useKeyboardBottomPadding() {
  const [bottomPadding, setBottomPadding] = useState(CLOSED_BOTTOM_PADDING);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSubscription = Keyboard.addListener(showEvent, (event) => {
      const keyboardHeight = event?.endCoordinates?.height;
      const nextPadding =
        typeof keyboardHeight === 'number' && keyboardHeight > 0
          ? Math.max(Math.round(keyboardHeight) + KEYBOARD_CLEARANCE, DEFAULT_OPEN_BOTTOM_PADDING)
          : DEFAULT_OPEN_BOTTOM_PADDING;
      setBottomPadding(nextPadding);
    });

    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setBottomPadding(CLOSED_BOTTOM_PADDING);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return bottomPadding;
}
