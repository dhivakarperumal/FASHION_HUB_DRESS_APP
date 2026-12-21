import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { BackHandler } from 'react-native';
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import api from '../src/api';
import UserApp from '../src/Users/UserApp';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

jest.mock('lucide-react-native/icons/log-out', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/shopping-cart', () => ({
  __esModule: true,
  default: () => null,
}));

let mockNavigate;
let mockOpenProduct;
let mockCartCheckout;
let mockHeaderCart;
let mockCheckoutLock;

jest.mock('../src/Users/Home/Home', () => props => {
  mockNavigate = props.onNavigate;
  mockOpenProduct = props.onOpenProduct;
  return 'HomeScreen';
});
jest.mock('../src/Users/Screens/Shop', () => props => {
  mockOpenProduct = props.onOpenProduct;
  return 'ShopScreen';
});
jest.mock('../src/Users/Screens/Cart', () => props => {
  mockCartCheckout = props.onContinueToCheckout;
  return 'CartScreen';
});
jest.mock('../src/Users/Screens/Checkout', () => props => {
  mockCheckoutLock = props.onNavigationLockChange;
  return 'CheckoutScreen';
});
jest.mock('../src/Users/Screens/ProductDetails', () => () => 'ProductDetailsScreen');
jest.mock('../src/Users/Screens/Wishlist', () => () => 'WishlistScreen');
jest.mock('../src/Users/Screens/Account', () => () => 'AccountScreen');
jest.mock('../src/Users/Screens/More', () => () => 'MoreScreen');
jest.mock('../src/Users/Screens/About', () => () => 'AboutScreen');
jest.mock('../src/Users/Screens/Contact', () => () => 'ContactScreen');
jest.mock('../src/Users/Screens/PrivacyPolicy', () => () => 'PrivacyScreen');
jest.mock('../src/Users/Navigation/UserHeader', () => props => {
  mockNavigate = props.onNavigate;
  return null;
});
jest.mock('../src/Users/Navigation/InnerHeader', () => ({
  __esModule: true,
  default: props => props.rightAction || null,
  InnerHeaderAction: props => {
    mockHeaderCart = props.onPress;
    return props.children || null;
  },
}));
jest.mock('../src/Users/Navigation/UserBottomBar', () => props => {
  mockNavigate = props.onNavigate;
  return null;
});

let backPressHandler = null;
let addEventListenerSpy;
let exitAppSpy;

beforeEach(() => {
  backPressHandler = null;
  api.get.mockResolvedValue({ data: [] });
  addEventListenerSpy = jest
    .spyOn(BackHandler, 'addEventListener')
    .mockImplementation((eventName, handler) => {
      if (eventName === 'hardwareBackPress') {
        backPressHandler = handler;
      }
      return {
        remove: jest.fn(() => {
          if (backPressHandler === handler) {
            backPressHandler = null;
          }
        }),
      };
    });
  exitAppSpy = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => {});
});

afterEach(() => {
  addEventListenerSpy.mockRestore();
  exitAppSpy.mockRestore();
});

function renderUserApp(user = { id: 1, name: 'Test User' }, onRequireLogin) {
  return ReactTestRenderer.create(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 400, height: 800 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      <UserApp
        user={user}
        onLogout={jest.fn()}
        onRequireLogin={onRequireLogin}
      />
    </SafeAreaProvider>,
  );
}

function getScreenText(screen) {
  return JSON.stringify(screen.toJSON());
}

test('steps back through navigation history and asks for exit confirmation on Home', async () => {
  let screen;
  await act(async () => {
    screen = renderUserApp();
  });

  expect(getScreenText(screen)).toContain('HomeScreen');

  // Home -> Shop -> ProductDetails -> Cart -> Checkout
  act(() => {
    mockNavigate('Shop');
  });
  expect(getScreenText(screen)).toContain('ShopScreen');

  act(() => {
    mockOpenProduct({ id: 10, name: 'Silk Saree' });
  });
  expect(getScreenText(screen)).toContain('ProductDetailsScreen');

  act(() => {
    mockHeaderCart();
  });
  expect(getScreenText(screen)).toContain('CartScreen');

  act(() => {
    mockCartCheckout();
  });
  expect(getScreenText(screen)).toContain('CheckoutScreen');

  // Locked checkout should block hardware back
  act(() => {
    mockCheckoutLock(true);
  });
  act(() => {
    expect(backPressHandler()).toBe(true);
  });
  expect(getScreenText(screen)).toContain('CheckoutScreen');
  expect(exitAppSpy).not.toHaveBeenCalled();

  // Unlock checkout and step back one screen at a time
  act(() => {
    mockCheckoutLock(false);
  });

  act(() => {
    expect(backPressHandler()).toBe(true);
  });
  expect(getScreenText(screen)).toContain('CartScreen');

  act(() => {
    expect(backPressHandler()).toBe(true);
  });
  expect(getScreenText(screen)).toContain('ProductDetailsScreen');

  act(() => {
    expect(backPressHandler()).toBe(true);
  });
  expect(getScreenText(screen)).toContain('ShopScreen');

  act(() => {
    expect(backPressHandler()).toBe(true);
  });
  expect(getScreenText(screen)).toContain('HomeScreen');
  expect(exitAppSpy).not.toHaveBeenCalled();

  // On Home, back opens the custom exit confirmation modal
  act(() => {
    expect(backPressHandler()).toBe(true);
  });
  expect(exitAppSpy).not.toHaveBeenCalled();
  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Exit app confirmation'),
  ).toBeTruthy();

  // Pressing Stay closes the popup without exiting
  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Stay in app')
      .props.onPress();
  });
  expect(exitAppSpy).not.toHaveBeenCalled();

  // Pressing back on Home again and confirming Exit App calls BackHandler.exitApp
  act(() => {
    expect(backPressHandler()).toBe(true);
  });
  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Exit app')
      .props.onPress();
  });
  expect(exitAppSpy).toHaveBeenCalledTimes(1);

  act(() => {
    screen.unmount();
  });
});

test('guests can browse but must choose login before opening protected pages', async () => {
  const onRequireLogin = jest.fn();
  let screen;

  await act(async () => {
    screen = renderUserApp(null, onRequireLogin);
  });

  expect(getScreenText(screen)).toContain('HomeScreen');
  act(() => {
    mockNavigate('Wishlist');
  });

  expect(
    screen.root.find(node => node.props.accessibilityLabel === 'Login required')
      .props.accessibilityRole,
  ).toBe('alertdialog');
  expect(getScreenText(screen)).toContain('Please log in to continue');

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Cancel').props.onPress();
  });
  expect(getScreenText(screen)).toContain('HomeScreen');

  act(() => {
    mockNavigate('Cart');
  });
  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Log in').props.onPress();
  });
  expect(onRequireLogin).toHaveBeenCalledTimes(1);

  act(() => {
    screen.unmount();
  });
});
