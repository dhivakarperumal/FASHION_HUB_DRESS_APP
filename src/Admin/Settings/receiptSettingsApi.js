import api from '../../api';

export const DEFAULT_RECEIPT_SETTINGS = {
  shopName: 'Fashion Hub & Dress Studio',
  logoUrl: '/Images/logo.png',
  address: '145, Park Road, Erode - 638003, Tamil Nadu, India',
  gstNumber: '',
  phone: '',
  email: '',
  footerMessage:
    'Thank you for shopping with Fashion Hub & Dress Studio. We look forward to styling you again!',
};

function isSettingsObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

export async function getReceiptSettings() {
  try {
    const { data } = await api.get('/receipt-settings');
    if (!isSettingsObject(data)) {
      throw new TypeError('The receipt settings response was invalid.');
    }
    return { ...DEFAULT_RECEIPT_SETTINGS, ...data };
  } catch (error) {
    if (error?.status === 404 || error?.response?.status === 404) {
      return { ...DEFAULT_RECEIPT_SETTINGS };
    }
    throw error;
  }
}

export async function saveReceiptSettings(settings) {
  const { data } = await api.put('/receipt-settings', settings);
  if (!isSettingsObject(data)) {
    throw new TypeError('The server returned invalid receipt settings.');
  }
  return { ...DEFAULT_RECEIPT_SETTINGS, ...data };
}
