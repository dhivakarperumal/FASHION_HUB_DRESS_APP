import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { ScrollView } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { expect, jest, test, beforeEach } from '@jest/globals';
import api from '../src/api';
import AdminSettings from '../src/Admin/Settings/AdminSettings';
import HomeSectionSettings from '../src/Admin/Settings/HomeSectionSettings';
import TaxSettings from '../src/Admin/Settings/TaxSettings';
import ReceiptSettings from '../src/Admin/Settings/ReceiptSettings';
import DeliverySettings from '../src/Admin/Settings/DeliverySettings';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn() },
  API_BASE_URL: 'https://example.test/api',
}));

jest.mock('../src/Users/Components/Toast', () => ({
  showToast: jest.fn(),
}));

jest.mock('../src/Users/utils/checkoutLocation', () => ({
  getCurrentCoordinates: jest.fn(),
  reverseGeocodeCoordinates: jest.fn(),
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));

jest.mock('lucide-react-native/icons/image', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/refresh-cw', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/upload-cloud', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('lucide-react-native/icons/x', () => ({
  __esModule: true,
  default: () => null,
}));

function renderScreen(element) {
  return ReactTestRenderer.create(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 400, height: 800 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      {element}
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  api.get.mockReset();
  api.put.mockReset();
});

test('settings hub opens each requested separate settings page', () => {
  const onNavigate = jest.fn();
  let screen;
  act(() => {
    screen = renderScreen(
      <AdminSettings onNavigate={onNavigate} onBack={jest.fn()} />,
    );
  });

  for (const [label, route] of [
    ['Home Page Sections', 'HomeSectionSettings'],
    ['Tax Settings', 'TaxSettings'],
    ['Receipt Settings', 'ReceiptSettings'],
    ['Delivery Charges', 'DeliverySettings'],
    ['Coupon Management', 'Coupons'],
  ]) {
    act(() => {
      screen.root.find(node => node.props.accessibilityLabel === label).props.onPress();
    });
    expect(onNavigate).toHaveBeenLastCalledWith(route);
  }
});

test('home section order changes save through the web settings endpoint', async () => {
  const initialSections = [
    { id: 1, label: 'New Arrivals', position: 1, visible: true },
    { id: 2, label: 'Featured', position: 2, visible: false },
  ];
  api.get.mockResolvedValue({ data: initialSections });
  api.put.mockResolvedValue({
    data: [
      { id: 2, label: 'Featured', position: 1, visible: false },
      { id: 1, label: 'New Arrivals', position: 2, visible: true },
    ],
  });
  let screen;
  await act(async () => {
    screen = renderScreen(<HomeSectionSettings onBack={jest.fn()} />);
  });

  act(() => {
    screen.root
      .find(node => node.props.accessibilityLabel === 'Order for New Arrivals')
      .props.onChangeText('2');
  });
  await act(async () => {
    await screen.root
      .find(node => node.props.accessibilityLabel === 'Save home section settings')
      .props.onPress();
  });

  expect(api.put).toHaveBeenCalledWith('/home-section-settings', {
    sections: [
      { id: 2, label: 'Featured', position: 1, visible: false },
      { id: 1, label: 'New Arrivals', position: 2, visible: true },
    ],
  });
});

test('tax settings save GST values through the web settings endpoint', async () => {
  api.get.mockResolvedValue({
    data: { enabled: false, rate: 0, mode: 'Tax Exclusive' },
  });
  api.put.mockResolvedValue({
    data: { enabled: true, rate: 5, mode: 'Tax Inclusive' },
  });
  let screen;
  await act(async () => {
    screen = renderScreen(<TaxSettings onBack={jest.fn()} />);
  });

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Enable GST')
      .props.onValueChange(true);
  });
  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'GST rate')
      .props.onChangeText('5');
  });
  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Tax Inclusive')
      .props.onPress();
  });
  expect(screen.root.find(node => node.props.accessibilityLabel === 'Enable GST').props.value).toBe(true);
  expect(screen.root.find(node => node.props.accessibilityLabel === 'GST rate').props.value).toBe('5');
  expect(screen.root.find(node => node.props.accessibilityLabel === 'Tax Inclusive').props.accessibilityState.selected).toBe(true);
  await act(async () => {
    await screen.root.find(node => node.props.accessibilityLabel === 'Save tax settings')
      .props.onPress();
  });

  expect(api.put).toHaveBeenCalledWith('/tax-settings', {
    enabled: true,
    rate: 5,
    mode: 'Tax Inclusive',
  });
});

test('receipt settings save receipt details through the web settings endpoint', async () => {
  api.get.mockResolvedValue({
    data: {
      shopName: 'Old Studio',
      logoUrl: '',
      address: '',
      gstNumber: '',
      phone: '',
      email: '',
      footerMessage: '',
    },
  });
  api.put.mockResolvedValue({
    data: {
      shopName: 'New Studio',
      logoUrl: '',
      address: '',
      gstNumber: '',
      phone: '',
      email: '',
      footerMessage: '',
    },
  });
  let screen;
  await act(async () => {
    screen = renderScreen(<ReceiptSettings onBack={jest.fn()} />);
  });
  expect(
    screen.root.find(node => node.type === ScrollView).props.contentContainerStyle.paddingBottom,
  ).toBeGreaterThan(100);

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Studio Name')
      .props.onChangeText('New Studio');
  });
  await act(async () => {
    await screen.root.find(node => node.props.accessibilityLabel === 'Save receipt settings')
      .props.onPress();
  });

  expect(api.put).toHaveBeenCalledWith('/receipt-settings', {
    shopName: 'New Studio',
    logoUrl: '',
    address: '',
    gstNumber: '',
    phone: '',
    email: '',
    footerMessage: '',
  });
});

test('delivery settings save delivery charges through the web settings endpoint', async () => {
  const initialSettings = {
    baseCharge: 0,
    freeDeliveryMinimum: 0,
    perKmCharge: 0,
    maxDeliveryDistance: 15,
    deliveryArea: 'Local',
    expressDelivery: false,
    expressCharge: 0,
    estimatedDelivery: '3-7 business days',
    storeLatitude: null,
    storeLongitude: null,
  };
  api.get.mockResolvedValue({ data: initialSettings });
  api.put.mockResolvedValue({ data: { ...initialSettings, baseCharge: 40 } });
  let screen;
  await act(async () => {
    screen = renderScreen(<DeliverySettings onBack={jest.fn()} />);
  });
  expect(
    screen.root.find(node => node.type === ScrollView).props.contentContainerStyle.paddingBottom,
  ).toBeGreaterThan(100);

  act(() => {
    screen.root.find(node => node.props.accessibilityLabel === 'Base delivery charge (₹)')
      .props.onChangeText('40');
  });
  expect(screen.root.find(node => node.props.accessibilityLabel === 'Base delivery charge (₹)').props.value).toBe('40');
  await act(async () => {
    await screen.root.find(node => node.props.accessibilityLabel === 'Save delivery settings')
      .props.onPress();
  });

  expect(api.put).toHaveBeenCalledWith('/delivery-settings', {
    ...initialSettings,
    baseCharge: 40,
  });
});
