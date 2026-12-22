import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { ScrollView, TextInput } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { expect, jest, test, beforeEach } from '@jest/globals';
import api from '../src/api';
import AdminSettings from '../src/Admin/Settings/AdminSettings';
import HomeSectionSettings from '../src/Admin/Settings/HomeSectionSettings';
import TaxSettings from '../src/Admin/Settings/TaxSettings';
import ReceiptSettings from '../src/Admin/Settings/ReceiptSettings';
import DeliverySettings from '../src/Admin/Settings/DeliverySettings';
import CodeSettings from '../src/Admin/Settings/CodeSettings';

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
jest.mock('lucide-react-native/icons/hash', () => ({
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
    ['Code Generation', 'CodeSettings'],
  ]) {
    act(() => {
      screen.root.find(node => node.props.accessibilityLabel === label).props.onPress();
    });
    expect(onNavigate).toHaveBeenLastCalledWith(route);
  }
});

test('all five settings pages show a form skeleton while loading', () => {
  api.get.mockImplementation(() => new Promise(() => {}));
  const settingsPages = [
    <HomeSectionSettings onBack={jest.fn()} />,
    <TaxSettings onBack={jest.fn()} />,
    <ReceiptSettings onBack={jest.fn()} />,
    <DeliverySettings onBack={jest.fn()} />,
    <CodeSettings onBack={jest.fn()} />,
  ];

  settingsPages.forEach(page => {
    let screen;
    act(() => {
      screen = renderScreen(page);
    });
    expect(
      screen.root.findAll(node => node.props.accessibilityLabel === 'Loading settings form').length,
    ).toBeGreaterThan(0);
    act(() => {
      screen.unmount();
    });
  });
});

test('code settings preview and save reflect the configured code format', async () => {
  const initialSettings = {
    shopPrefix: 'FH',
    separator: '-',
    codes: {
      product: { prefix: 'DR', digits: 3 },
      tackOrder: { prefix: 'OR', digits: 4 },
      billing: { prefix: 'BL', digits: 4 },
      customer: { prefix: 'CU', digits: 4 },
      category: { prefix: 'CT', digits: 3 },
      fabric: { prefix: 'FB', digits: 3 },
    },
  };
  const savedSettings = {
    ...initialSettings,
    shopPrefix: 'ST',
    separator: '/',
    codes: {
      ...initialSettings.codes,
      product: { prefix: 'PR', digits: 5 },
    },
  };
  api.get.mockResolvedValue({ data: initialSettings });
  api.put.mockResolvedValue({ data: savedSettings });
  let codeScreen;
  await act(async () => {
    codeScreen = renderScreen(<CodeSettings onBack={jest.fn()} />);
  });

  act(() => {
    codeScreen.root.find(node => node.props.accessibilityLabel === 'Shop prefix')
      .props.onChangeText('st');
  });
  act(() => {
    codeScreen.root.find(node => node.props.accessibilityLabel === 'Slash (/)')
      .props.onPress();
  });
  act(() => {
    codeScreen.root.find(node => node.props.accessibilityLabel === 'Dress / Product type code')
      .props.onChangeText('pr');
  });
  act(() => {
    codeScreen.root.find(node => node.props.accessibilityLabel === 'Dress / Product number length')
      .props.onChangeText('5');
  });
  expect(codeScreen.root.find(node => node.props.accessibilityLabel === 'Dress / Product code example').props.children)
    .toBe('ST/PR/00001');

  await act(async () => {
    await codeScreen.root.find(node => node.props.accessibilityLabel === 'Save code settings')
      .props.onPress();
  });
  expect(api.put).toHaveBeenCalledWith('/code-settings', savedSettings);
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
  const inputsBeforeSave = screen.root.findAll(
    node =>
      node.type === TextInput &&
      typeof node.props.accessibilityLabel === 'string' &&
      node.props.accessibilityLabel.startsWith('Order for '),
  );
  expect(inputsBeforeSave.map(input => input.props.accessibilityLabel)).toEqual([
    'Order for New Arrivals',
    'Order for Featured',
  ]);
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
  const inputsAfterSave = screen.root.findAll(
    node =>
      node.type === TextInput &&
      typeof node.props.accessibilityLabel === 'string' &&
      node.props.accessibilityLabel.startsWith('Order for '),
  );
  expect(inputsAfterSave.map(input => input.props.accessibilityLabel)).toEqual([
    'Order for Featured',
    'Order for New Arrivals',
  ]);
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

test('all five settings pages support pull-to-refresh', async () => {
  const cases = [
    [
      <HomeSectionSettings onBack={jest.fn()} />,
      '/home-section-settings',
      [{ id: 1, label: 'New Arrivals', position: 1, visible: true }],
    ],
    [
      <TaxSettings onBack={jest.fn()} />,
      '/tax-settings',
      { enabled: false, rate: 0, mode: 'Tax Exclusive' },
    ],
    [
      <ReceiptSettings onBack={jest.fn()} />,
      '/receipt-settings',
      {
        shopName: 'Studio',
        logoUrl: '',
        address: '',
        gstNumber: '',
        phone: '',
        email: '',
        footerMessage: '',
      },
    ],
    [
      <DeliverySettings onBack={jest.fn()} />,
      '/delivery-settings',
      {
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
      },
    ],
    [
      <CodeSettings onBack={jest.fn()} />,
      '/code-settings',
      {
        shopPrefix: 'FH',
        separator: '-',
        codes: {
          product: { prefix: 'DR', digits: 3 },
          tackOrder: { prefix: 'OR', digits: 4 },
          billing: { prefix: 'BL', digits: 4 },
          customer: { prefix: 'CU', digits: 4 },
          category: { prefix: 'CT', digits: 3 },
          fabric: { prefix: 'FB', digits: 3 },
        },
      },
    ],
  ];

  for (const [page, endpoint, responseData] of cases) {
    api.get.mockReset();
    api.get.mockResolvedValue({ data: responseData });
    let screen;
    await act(async () => {
      screen = renderScreen(page);
    });
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenLastCalledWith(endpoint);

    const scrollView = screen.root.findByType(ScrollView);
    expect(scrollView.props.refreshControl).toBeTruthy();

    await act(async () => {
      await scrollView.props.refreshControl.props.onRefresh();
    });
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(api.get).toHaveBeenLastCalledWith(endpoint);

    act(() => screen.unmount());
  }
});
