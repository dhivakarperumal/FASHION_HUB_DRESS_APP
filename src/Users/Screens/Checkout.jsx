import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import CreditCardIcon from 'lucide-react-native/icons/credit-card';
import LocateFixedIcon from 'lucide-react-native/icons/locate-fixed';
import MapPinIcon from 'lucide-react-native/icons/map-pin';
import MinusIcon from 'lucide-react-native/icons/minus';
import PackageCheckIcon from 'lucide-react-native/icons/package-check';
import PlusIcon from 'lucide-react-native/icons/plus';
import TagIcon from 'lucide-react-native/icons/tag';
import api from '../../api';
import { colors } from '../../theme/colors';
import RazorpayCheckout from 'react-native-razorpay';
import {
  calculateCheckoutAmounts,
  calculateDeliveryEstimate,
  formatCheckoutCurrency,
} from '../utils/checkoutPricing';
import {
  geocodeAddress,
  getCurrentCoordinates,
  reverseGeocodeCoordinates,
} from '../utils/checkoutLocation';
import {
  formatPrice,
  getProductId,
  getProductImageUri,
  getProductPrice,
} from '../utils/catalog';
import ConfirmDialog from '../Components/ConfirmDialog';
import PageContainer from '../Components/PageContainer';
import { showToast } from '../Components/Toast';
import { ItemListSkeleton, SkeletonBlock } from '../Components/Skeleton';
import {
  CACHE_KEYS,
  addressesCacheKey,
  getCachedData,
  hasCachedData,
  setCachedData,
} from '../utils/screenCache';

const INITIAL_PRICING = {
  tax: null,
  delivery: null,
};

const ADDRESS_FIELDS = [
  {
    key: 'name',
    label: 'Full name *',
    placeholder: 'Enter your full name',
    autoComplete: 'name',
  },
  {
    key: 'email',
    label: 'Email address *',
    placeholder: 'Enter your email address',
    autoComplete: 'email',
    keyboardType: 'email-address',
  },
  {
    key: 'phone',
    label: 'Phone number *',
    placeholder: 'Enter your phone number',
    autoComplete: 'tel',
    keyboardType: 'phone-pad',
  },
  {
    key: 'street',
    label: 'Street address *',
    placeholder: 'House number and street name',
    autoComplete: 'street-address',
  },
  {
    key: 'city',
    label: 'City *',
    placeholder: 'Enter your city',
    autoComplete: 'address-level2',
  },
  {
    key: 'state',
    label: 'State *',
    placeholder: 'Enter your state',
    autoComplete: 'address-level1',
  },
  {
    key: 'country',
    label: 'Country *',
    placeholder: 'Enter your country',
    autoComplete: 'country-name',
  },
  {
    key: 'pinCode',
    label: 'PIN code *',
    placeholder: '6-digit PIN code',
    autoComplete: 'postal-code',
    keyboardType: 'number-pad',
    maxLength: 6,
  },
];

function createCheckoutReference() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const random = Math.floor(Math.random() * 16);
    const value = character === 'x' ? random : 8 + (random % 4);
    return value.toString(16);
  });
}

function validatePricingSettings(taxResponse, deliveryResponse) {
  const taxRate = Number(taxResponse?.rate);
  const delivery = deliveryResponse || {};
  const numericFields = [
    ['baseCharge', delivery.baseCharge],
    ['freeDeliveryMinimum', delivery.freeDeliveryMinimum],
    ['perKmCharge', delivery.perKmCharge],
    ['maxDeliveryDistance', delivery.maxDeliveryDistance],
    ['expressCharge', delivery.expressCharge],
  ];
  const latitude =
    delivery.storeLatitude == null ? null : Number(delivery.storeLatitude);
  const longitude =
    delivery.storeLongitude == null ? null : Number(delivery.storeLongitude);

  if (
    typeof taxResponse?.enabled !== 'boolean' ||
    !Number.isFinite(taxRate) ||
    taxRate < 0 ||
    taxRate > 100 ||
    !['Tax Exclusive', 'Tax Inclusive'].includes(taxResponse.mode)
  ) {
    throw new TypeError('The tax settings response was invalid.');
  }
  if (
    numericFields.some(
      ([key, value]) =>
        !Number.isFinite(Number(value)) ||
        Number(value) < 0 ||
        (key === 'maxDeliveryDistance' && Number(value) > 20015),
    ) ||
    !['Local', 'City', 'Custom radius'].includes(delivery.deliveryArea) ||
    typeof delivery.expressDelivery !== 'boolean' ||
    typeof delivery.estimatedDelivery !== 'string' ||
    !delivery.estimatedDelivery.trim() ||
    (latitude === null) !== (longitude === null) ||
    (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
    (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
  ) {
    throw new TypeError('The delivery settings response was invalid.');
  }

  return {
    tax: { enabled: taxResponse.enabled, rate: taxRate, mode: taxResponse.mode },
    delivery: {
      baseCharge: Number(delivery.baseCharge),
      freeDeliveryMinimum: Number(delivery.freeDeliveryMinimum),
      perKmCharge: Number(delivery.perKmCharge),
      maxDeliveryDistance: Number(delivery.maxDeliveryDistance),
      deliveryArea: delivery.deliveryArea,
      expressDelivery: delivery.expressDelivery,
      expressCharge: Number(delivery.expressCharge),
      estimatedDelivery: delivery.estimatedDelivery.trim(),
      storeLatitude: latitude,
      storeLongitude: longitude,
    },
  };
}

function CheckoutSection({ eyebrow, title, children }) {
  return (
    <View className="mt-5 rounded-2xl border border-border bg-surface p-4">
      {eyebrow ? (
        <Text className="text-[10px] font-extrabold uppercase tracking-[1.5px] text-primary">
          {eyebrow}
        </Text>
      ) : null}
      <Text className="mt-1 text-lg font-extrabold text-primary-dark">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function Checkout({
  items,
  isLoading,
  cartError,
  onRetryCart,
  onChangeQuantity,
  onRemoveItem,
  user,
  onNavigationLockChange,
  onOrderComplete,
}) {
  const userId = user?.user_id ?? user?.id;
  const addressesKey = addressesCacheKey(userId);
  const [pricing, setPricing] = useState(
    () => getCachedData(CACHE_KEYS.CHECKOUT_PRICING) || INITIAL_PRICING,
  );
  const [pricingLoading, setPricingLoading] = useState(
    () => !hasCachedData(CACHE_KEYS.CHECKOUT_PRICING),
  );
  const [pricingError, setPricingError] = useState('');
  const [pricingRetryKey, setPricingRetryKey] = useState(0);
  const [savedAddresses, setSavedAddresses] = useState(
    () => getCachedData(addressesKey) || [],
  );
  const [addressesLoading, setAddressesLoading] = useState(
    () => Boolean(userId) && !hasCachedData(addressesKey),
  );
  const [addressesError, setAddressesError] = useState('');
  const [addressesRetryKey, setAddressesRetryKey] = useState(0);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [addressDropdownOpen, setAddressDropdownOpen] = useState(false);
  const [addressSearch, setAddressSearch] = useState('');
  const [address, setAddress] = useState({
    name: user?.name || user?.username || '',
    email: user?.email || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    country: 'India',
    pinCode: '',
  });
  const [customerLocation, setCustomerLocation] = useState(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [addressBusy, setAddressBusy] = useState(false);

  const filteredSavedAddresses = useMemo(() => {
    const query = addressSearch.trim().toLowerCase();
    if (!query) return savedAddresses;
    return savedAddresses.filter(savedAddress =>
      [
        savedAddress.name,
        savedAddress.street,
        savedAddress.city,
        savedAddress.state,
        savedAddress.country,
        savedAddress.pinCode,
        savedAddress.pincode,
      ]
        .filter(Boolean)
        .some(value => String(value).toLowerCase().includes(query)),
    );
  }, [addressSearch, savedAddresses]);
  const [locationError, setLocationError] = useState('');
  const [addressError, setAddressError] = useState('');
  const [expressSelected, setExpressSelected] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Razorpay');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [pendingPayment, setPendingPayment] = useState(null);
  const [paymentResolutionRequired, setPaymentResolutionRequired] =
    useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1);
  const checkoutReference = useRef(createCheckoutReference());
  const checkoutScrollRef = useRef(null);
  const navigationLocked = checkoutBusy || Boolean(pendingPayment);
  const [refreshing, setRefreshing] = useState(false);
  const refreshRequests = useRef({ token: 0, pending: new Set() });

  const finishRefresh = useCallback((token, section) => {
    const request = refreshRequests.current;
    if (request.token !== token || !request.pending.has(section)) return;
    request.pending.delete(section);
    if (request.pending.size === 0) setRefreshing(false);
  }, []);

  const refreshCheckout = () => {
    if (navigationLocked) return;
    const token = refreshRequests.current.token + 1;
    refreshRequests.current = {
      token,
      pending: new Set(['pricing', 'addresses', 'cart']),
    };
    setRefreshing(true);
    setPricingRetryKey(current => current + 1);
    setAddressesRetryKey(current => current + 1);
    Promise.resolve(onRetryCart?.())
      .catch(() => null)
      .finally(() => finishRefresh(token, 'cart'));
  };

  useEffect(() => {
    onNavigationLockChange?.(navigationLocked);
  }, [navigationLocked, onNavigationLockChange]);

  useEffect(
    () => () => onNavigationLockChange?.(false),
    [onNavigationLockChange],
  );

  useEffect(() => {
    const refreshToken = refreshRequests.current.token;
    if (!pricingRetryKey && hasCachedData(CACHE_KEYS.CHECKOUT_PRICING)) {
      setPricing(getCachedData(CACHE_KEYS.CHECKOUT_PRICING));
      setPricingLoading(false);
      if (refreshToken) finishRefresh(refreshToken, 'pricing');
      return undefined;
    }

    let active = true;
    setPricingLoading(true);
    setPricingError('');
    Promise.all([
      api.get('/tax-settings/public'),
      api.get('/delivery-settings/public'),
    ])
      .then(([taxResponse, deliveryResponse]) => {
        const settings = validatePricingSettings(
          taxResponse.data,
          deliveryResponse.data,
        );
        setCachedData(CACHE_KEYS.CHECKOUT_PRICING, settings);
        if (active) setPricing(settings);
      })
      .catch(error => {
        if (!active) return;
        console.error('[Checkout] Could not load pricing settings:', error);
        setPricing(INITIAL_PRICING);
        setPricingError(
          error?.message || 'Could not load current tax and delivery settings.',
        );
      })
      .finally(() => {
        if (active) {
          setPricingLoading(false);
          if (refreshToken) finishRefresh(refreshToken, 'pricing');
        }
      });

    return () => {
      active = false;
    };
  }, [finishRefresh, pricingRetryKey]);

  useEffect(() => {
    const refreshToken = refreshRequests.current.token;
    if (!userId) {
      setSavedAddresses([]);
      setAddressesLoading(false);
      if (refreshToken) finishRefresh(refreshToken, 'addresses');
      return undefined;
    }

    if (!addressesRetryKey && hasCachedData(addressesKey)) {
      setSavedAddresses(getCachedData(addressesKey));
      setAddressesLoading(false);
      if (refreshToken) finishRefresh(refreshToken, 'addresses');
      return undefined;
    }

    let active = true;
    setAddressesLoading(true);
    setAddressesError('');
    api
      .get('/auth/me/addresses')
      .then(({ data }) => {
        if (!Array.isArray(data?.addresses)) {
          throw new TypeError('The saved addresses response was invalid.');
        }
        setCachedData(addressesKey, data.addresses);
        if (active) setSavedAddresses(data.addresses);
      })
      .catch(error => {
        if (!active) return;
        console.error('[Checkout] Could not load saved addresses:', error);
        setAddressesError(
          error?.message || 'Could not load your saved addresses.',
        );
      })
      .finally(() => {
        if (active) {
          setAddressesLoading(false);
          if (refreshToken) finishRefresh(refreshToken, 'addresses');
        }
      });

    return () => {
      active = false;
    };
  }, [addressesKey, addressesRetryKey, finishRefresh, userId]);

  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) =>
          total + getProductPrice(item.product) * Number(item.quantity || 0),
        0,
      ),
    [items],
  );
  const cartSignature = useMemo(
    () =>
      JSON.stringify(
        items
          .map(item => [
            Number(getProductId(item.product)),
            Number(item.quantity),
            Number(getProductPrice(item.product)),
            String(item.variant?.colorName ?? item.variant?.color ?? ''),
            String(item.size || ''),
          ])
          .sort((left, right) =>
            JSON.stringify(left).localeCompare(JSON.stringify(right)),
          ),
      ),
    [items],
  );
  const activeCoupon =
    appliedCoupon?.cartSignature === cartSignature ? appliedCoupon : null;
  const couponCartChanged = Boolean(appliedCoupon && !activeCoupon);
  const discountAmount = activeCoupon?.discountAmount || 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const deliveryEstimate = calculateDeliveryEstimate(
    pricing.delivery,
    discountedSubtotal,
    customerLocation,
    expressSelected,
  );
  const {
    distanceKm,
    distanceCharge,
    baseCharge,
    expressCharge,
    freeDelivery,
    deliveryCharge,
    outsideDeliveryRange,
    missingStoreLocation,
    missingCustomerLocation,
  } = deliveryEstimate;
  const { taxAmount, orderTotal } = calculateCheckoutAmounts(
    pricing.tax,
    discountedSubtotal,
    deliveryCharge,
  );
  const itemCount = items.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );
  const quantityOutOfStock = items.some(
    item =>
      item.available_stock != null &&
      Number(item.quantity) > Number(item.available_stock),
  );
  const deliveryUnavailableReason = !pricing.delivery
    ? ''
    : outsideDeliveryRange
      ? `Your location is ${distanceKm.toFixed(1)} km from the shop, beyond the ${pricing.delivery.maxDeliveryDistance} km delivery limit.`
      : missingStoreLocation
        ? 'The shop delivery location is not configured. Contact the shop to calculate delivery charges.'
        : missingCustomerLocation
          ? 'Use your current location or calculate delivery from your address.'
          : '';

  const setAddressField = (field, value) => {
    setSelectedAddressId('');
    setAddressDropdownOpen(false);
    if (['street', 'city', 'state', 'country', 'pinCode'].includes(field)) {
      setCustomerLocation(null);
      setAddressError('');
    }
    setAddress(current => ({ ...current, [field]: value }));
  };

  const selectSavedAddress = id => {
    const savedAddress = savedAddresses.find(
      item => String(item.id) === String(id),
    );
    if (!savedAddress) return;
    setSelectedAddressId(String(id));
    setAddressDropdownOpen(false);
    setAddressSearch('');
    setCustomerLocation(null);
    setLocationError('');
    setAddressError('');
    setAddress({
      name: savedAddress.name || '',
      email: savedAddress.email || user?.email || '',
      phone: savedAddress.phone || '',
      street: savedAddress.street || '',
      city: savedAddress.city || '',
      state: savedAddress.state || '',
      country: savedAddress.country || 'India',
      pinCode: String(savedAddress.pinCode ?? savedAddress.pincode ?? ''),
    });
  };

  const useCurrentLocation = async () => {
    setLocationBusy(true);
    setLocationError('');
    setAddressError('');
    setCustomerLocation(null);
    setSelectedAddressId('');
    try {
      const location = await getCurrentCoordinates();
      setCustomerLocation(location);
      try {
        const reverseAddress = await reverseGeocodeCoordinates(location);
        setAddress(current => ({
          ...current,
          street: reverseAddress.street || current.street,
          city: reverseAddress.city || current.city,
          state: reverseAddress.state || current.state,
          country: reverseAddress.country || current.country,
          pinCode: reverseAddress.pinCode || current.pinCode,
        }));
        if (!reverseAddress.street) {
          const message =
            'Location found, but its street address was unavailable. Enter the address manually; distance still uses your current location.';
          setLocationError(message);
          showToast({ type: 'warning', title: 'Location found', message });
        } else {
          showToast({
            type: 'success',
            title: 'Location updated',
            message: 'Delivery address updated from your current location.',
          });
        }
      } catch (error) {
        console.error('[Checkout] Could not resolve the current address:', error);
        const message =
          'Location found, but address lookup failed. Enter the address manually; distance still uses your current location.';
        setLocationError(message);
        showToast({ type: 'warning', title: 'Address lookup failed', message });
      }
    } catch (error) {
      const message = error?.message || 'Could not get your current location.';
      setLocationError(message);
      showToast({ type: 'error', title: 'Location failed', message });
    } finally {
      setLocationBusy(false);
    }
  };

  const calculateAddressLocation = async () => {
    setCustomerLocation(null);
    setLocationError('');
    setAddressError('');
    const required = [
      ['street', 'street address'],
      ['city', 'city'],
      ['state', 'state'],
      ['country', 'country'],
      ['pinCode', 'PIN code'],
    ];
    const missing = required
      .filter(([field]) => !String(address[field] || '').trim())
      .map(([, label]) => label);
    if (missing.length) {
      const message = `Enter your ${missing.join(', ')} before calculating delivery.`;
      setAddressError(message);
      showToast({ type: 'error', title: 'Incomplete address', message });
      return;
    }
    if (!/^\d{6}$/.test(String(address.pinCode).trim())) {
      const message = 'Enter a valid 6-digit PIN code.';
      setAddressError(message);
      showToast({ type: 'error', title: 'Invalid PIN code', message });
      return;
    }

    setAddressBusy(true);
    try {
      const location = await geocodeAddress(address);
      setCustomerLocation(location);
      showToast({
        type: 'success',
        title: 'Delivery calculated',
        message: 'Delivery charges updated for this address.',
      });
    } catch (error) {
      console.error('[Checkout] Could not locate the delivery address:', error);
      const message = error?.message || 'Could not find this address.';
      setAddressError(message);
      showToast({ type: 'error', title: 'Address lookup failed', message });
    } finally {
      setAddressBusy(false);
    }
  };

  const applyCoupon = async () => {
    if (!couponCode.trim() || !items.length) return;
    setCouponBusy(true);
    setCouponError('');
    setAppliedCoupon(null);
    try {
      const { data } = await api.post('/coupons/validate', {
        code: couponCode.trim(),
        items: items.map(item => ({
          productId: Number(getProductId(item.product)),
          quantity: Number(item.quantity),
          unitPrice: getProductPrice(item.product),
        })),
      });
      const discount = Number(data?.discountAmount);
      const quotedSubtotal = Number(data?.subtotal);
      if (
        !Number.isFinite(discount) ||
        discount <= 0 ||
        discount > subtotal ||
        !Number.isFinite(quotedSubtotal) ||
        Math.abs(quotedSubtotal - subtotal) > 0.01 ||
        !data?.coupon?.code
      ) {
        throw new TypeError(
          'The coupon response was invalid. Refresh your cart and try again.',
        );
      }
      setAppliedCoupon({
        ...data.coupon,
        discountAmount: discount,
        cartSignature,
      });
      const code = String(data.coupon.code).toUpperCase();
      setCouponCode(code);
      showToast({
        type: 'success',
        title: 'Coupon applied',
        message: `${code} applied — you saved ${formatCheckoutCurrency(discount)}.`,
      });
    } catch (error) {
      const message =
        error?.message || 'Could not apply this coupon. Please try again.';
      setCouponError(message);
      showToast({ type: 'error', title: 'Coupon failed', message });
    } finally {
      setCouponBusy(false);
    }
  };

  const verifyPayment = async paymentDetails => {
    setCheckoutBusy(true);
    setCheckoutError('');
    try {
      const { data } = await api.post(
        '/orders/checkout/razorpay/verify',
        paymentDetails,
      );
      if (!data?.order?.id && !data?.order?.order_no) {
        throw new Error('Payment was verified, but the order details are missing.');
      }
      setPendingPayment(null);
      showToast({
        type: 'success',
        title: 'Order placed!',
        message: data.order.order_no
          ? `Order ${data.order.order_no} confirmed.`
          : 'Your payment was verified and order is placed.',
      });
      await onOrderComplete(data.order);
    } catch (error) {
      const errorData = error?.data;
      if (errorData?.paymentResolutionRequired) {
        setPaymentResolutionRequired(true);
        setPendingPayment(null);
      } else {
        setPendingPayment(paymentDetails);
      }
      const message =
        [
          errorData?.message || error?.message,
          errorData?.paymentId ? `Payment ID: ${errorData.paymentId}` : '',
        ]
          .filter(Boolean)
          .join(' ') ||
        'Payment confirmation failed. Retry confirmation before paying again.';
      setCheckoutError(message);
      showToast({ type: 'error', title: 'Order failed', message });
    } finally {
      setCheckoutBusy(false);
    }
  };

  const validateCheckout = () => {
    if (!(user?.user_id ?? user?.id)) return 'Sign in before placing your order.';
    if (!items.length) return 'Your cart is empty.';
    if (
      !address.name.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email.trim()) ||
      address.phone.trim().length < 6 ||
      !address.street.trim() ||
      !address.city.trim() ||
      !address.state.trim() ||
      !address.country.trim() ||
      !/^\d{6}$/.test(String(address.pinCode).trim())
    ) {
      return 'Complete all delivery details and enter a valid email and 6-digit PIN code.';
    }
    if (!pricing.tax || !pricing.delivery || pricingLoading) {
      return 'Wait for the current tax and delivery settings to load.';
    }
    if (quantityOutOfStock) {
      return 'A cart quantity exceeds current stock. Update your cart and try again.';
    }
    if (
      deliveryCharge === null ||
      outsideDeliveryRange ||
      missingStoreLocation ||
      missingCustomerLocation
    ) {
      return (
        deliveryUnavailableReason ||
        'Calculate delivery charges before placing your order.'
      );
    }
    if (orderTotal === null || orderTotal <= 0) {
      return 'The order total could not be calculated.';
    }
    return '';
  };

  const validateAddressStep = () => {
    if (
      !address.name.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email.trim()) ||
      address.phone.trim().length < 6 ||
      !address.street.trim() ||
      !address.city.trim() ||
      !address.state.trim() ||
      !address.country.trim() ||
      !/^\d{6}$/.test(String(address.pinCode).trim())
    ) {
      return 'Complete all delivery details and enter a valid email and 6-digit PIN code.';
    }
    if (!customerLocation) {
      return 'Calculate delivery charges before continuing.';
    }
    if (deliveryCharge === null || deliveryUnavailableReason) {
      return deliveryUnavailableReason || 'Calculate delivery charges before continuing.';
    }
    return '';
  };

  const goToCheckoutStep = step => {
    setCheckoutStep(step);
    checkoutScrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const continueToPreview = () => {
    const validationError = validateAddressStep();
    if (validationError) {
      setAddressError(validationError);
      showToast({
        type: 'error',
        title: 'Complete delivery details',
        message: validationError,
      });
      return;
    }
    setAddressError('');
    goToCheckoutStep(2);
  };

  const completeOrder = async order => {
    if (!order?.id && !order?.order_no) {
      throw new Error('The order was placed, but its details could not be loaded.');
    }
    showToast({
      type: 'success',
      title: 'Order placed!',
      message: order.order_no
        ? `Order ${order.order_no} has been placed successfully.`
        : 'Your order has been placed successfully.',
    });
    await onOrderComplete(order);
  };

  const placeOrder = async () => {
    if (checkoutBusy) return;
    setCheckoutError('');
    if (pendingPayment) {
      await verifyPayment(pendingPayment);
      return;
    }
    if (paymentResolutionRequired) return;

    const validationError = validateCheckout();
    if (validationError) {
      setCheckoutError(validationError);
      showToast({ type: 'error', title: 'Cannot place order', message: validationError });
      return;
    }

    const reference = checkoutReference.current;
    const payload = {
      checkout_reference: reference,
      address: {
        ...address,
        pinCode: String(address.pinCode).trim(),
      },
      customer_location: customerLocation,
      express_delivery: expressSelected,
      coupon_code: activeCoupon?.code || '',
    };

    setCheckoutBusy(true);
    try {
      if (paymentMethod === 'Cash on delivery') {
        const { data } = await api.post('/orders/checkout/cod', payload);
        await completeOrder(data?.order);
        return;
      }

      const { data: checkout } = await api.post(
        '/orders/checkout/razorpay/order',
        payload,
      );
      if (checkout?.order?.payment_status === 'Paid') {
        await completeOrder(checkout.order);
        return;
      }
      if (
        !checkout?.keyId ||
        !checkout?.orderId ||
        !Number.isSafeInteger(Number(checkout.amount)) ||
        Number(checkout.amount) < 100
      ) {
        throw new TypeError('The payment provider response was invalid.');
      }

      const payment = await RazorpayCheckout.open({
        key: checkout.keyId,
        amount: String(checkout.amount),
        currency: checkout.currency || 'INR',
        name: 'Fashion Hub Dress Studio',
        description: `Order ${checkout.order?.order_no || ''}`,
        order_id: checkout.orderId,
        prefill: {
          name: address.name,
          email: address.email,
          contact: address.phone,
        },
        config: {
          display: {
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        notes: { checkout_reference: reference },
        theme: { color: colors.primary },
      });
      const paymentDetails = {
        checkout_reference: reference,
        razorpay_order_id: payment.razorpay_order_id,
        razorpay_payment_id: payment.razorpay_payment_id,
        razorpay_signature: payment.razorpay_signature,
      };
      setPendingPayment(paymentDetails);
      await verifyPayment(paymentDetails);
    } catch (error) {
      if (error?.code === 0 || error?.code === '0') {
        const message =
          'Payment was cancelled. No payment was captured; you can try again.';
        setCheckoutError(message);
        showToast({ type: 'warning', title: 'Payment cancelled', message });
      } else {
        const message =
          error?.data?.message ||
          error?.message ||
          'Could not place your order. Please try again.';
        setCheckoutError(message);
        showToast({ type: 'error', title: 'Order failed', message });
      }
    } finally {
      setCheckoutBusy(false);
    }
  };

  const switchPaymentMethod = method => {
    if (paymentMethod === method) return;
    setPaymentMethod(method);
    checkoutReference.current = createCheckoutReference();
  };

  if (isLoading && !items.length) {
    return (
      <PageContainer className="flex-1 pt-5">
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading checkout"
          className="flex-1"
        >
          <SkeletonBlock className="h-7 w-40" />
          <SkeletonBlock className="mt-2 h-4 w-56" />
          <ItemListSkeleton count={2} className="mt-5" />
          <View className="mt-5 rounded-2xl border border-border bg-surface p-4">
            <SkeletonBlock className="h-4 w-32" />
            <SkeletonBlock className="mt-4 h-3 w-full" />
            <SkeletonBlock className="mt-3 h-3 w-3/4" />
            <SkeletonBlock className="mt-5 h-11 w-full rounded-xl" />
          </View>
        </View>
      </PageContainer>
    );
  }

  if (cartError && !items.length) {
    return (
      <PageContainer className="flex-1 justify-center">
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {cartError}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onRetryCart}
          className="mt-3 self-start"
        >
          <Text className="text-sm font-bold text-primary">Retry</Text>
        </Pressable>
      </PageContainer>
    );
  }

  if (!items.length) {
    return (
      <PageContainer className="flex-1 items-center justify-center">
        <Text className="text-lg font-extrabold text-primary-dark">
          Your cart is empty
        </Text>
        <Text className="mt-2 text-center text-sm text-muted">
          Add some styles before heading to checkout.
        </Text>
      </PageContainer>
    );
  }

  const handleConfirmRemove = () => {
    const target = removeTarget;
    setRemoveTarget(null);
    if (!target) return;

    if (target.type === 'item') {
      onRemoveItem(target.item);
      return;
    }

    if (target.type === 'coupon') {
      setAppliedCoupon(null);
      setCouponCode('');
      setCouponError('');
      showToast({
        type: 'info',
        title: 'Coupon removed',
        message: `${target.code} removed from this order.`,
      });
    }
  };

  const isCouponRemoval = removeTarget?.type === 'coupon';
  const removeItemName =
    String(removeTarget?.item?.product?.name || '').trim() || 'this item';

  return (
    <>
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1"
    >
      <ScrollView
        ref={checkoutScrollRef}
        className="flex-1"
        contentContainerClassName="pb-10"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshCheckout}
            enabled={!navigationLocked}
          />
        }
      >
        <PageContainer className="pt-4">
      <View className="mb-1 mt-2 flex-row">
        {[1, 2, 3].map(step => (
          <View key={step} className="flex-1 items-center">
            <View className="relative h-9 w-full items-center">
              {step < 3 ? (
                <View
                  className={`absolute left-1/2 top-4 h-0.5 w-full ${
                    step < checkoutStep ? 'bg-primary' : 'bg-border'
                  }`}
                />
              ) : null}
              <View
                className={`z-10 h-9 w-9 items-center justify-center rounded-full border-2 ${
                  step <= checkoutStep
                    ? 'border-primary bg-primary'
                    : 'border-border bg-surface'
                }`}
              >
                <Text
                  className={`text-sm font-extrabold ${
                    step <= checkoutStep ? 'text-surface' : 'text-muted'
                  }`}
                >
                  {step}
                </Text>
              </View>
            </View>
            <Text
              className={`mt-2 text-center text-[10px] font-bold ${
                step === checkoutStep ? 'text-primary' : 'text-muted'
              }`}
            >
              {step === 1 ? 'Address' : step === 2 ? 'Summary' : 'Preview'}
            </Text>
          </View>
        ))}
      </View>
      {cartError ? (
        <View className="mt-4 rounded-xl border border-danger/20 bg-surface p-3">
          <Text accessibilityRole="alert" className="text-xs text-danger">
            {cartError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onRetryCart}
            className="mt-2 self-start"
          >
            <Text className="text-xs font-bold text-primary">Refresh cart</Text>
          </Pressable>
        </View>
      ) : null}

      {checkoutStep === 1 ? (
        <>
      {savedAddresses.length ? (
        <CheckoutSection eyebrow="Saved addresses" title="Deliver to">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose saved address"
            accessibilityState={{ expanded: addressDropdownOpen }}
            onPress={() => setAddressDropdownOpen(current => !current)}
            className="mt-3 flex-row items-center justify-between rounded-xl border border-border bg-background px-3 py-3"
          >
            <View className="flex-1 pr-3">
              <Text numberOfLines={1} className="text-xs font-bold text-primary-dark">
                {selectedAddressId
                  ? savedAddresses.find(
                    savedAddress =>
                      String(savedAddress.id) === selectedAddressId,
                  )?.name || 'Choose a saved address'
                  : 'Choose a saved address'}
              </Text>
              {selectedAddressId ? (
                <Text numberOfLines={1} className="mt-1 text-[10px] text-muted">
                  {[
                    savedAddresses.find(
                      savedAddress =>
                        String(savedAddress.id) === selectedAddressId,
                    )?.street,
                    savedAddresses.find(
                      savedAddress =>
                        String(savedAddress.id) === selectedAddressId,
                    )?.city,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              ) : null}
            </View>
            <Text className="text-xs font-bold text-primary">
              {addressDropdownOpen ? '▲' : '▼'}
            </Text>
          </Pressable>

          {addressDropdownOpen ? (
            <View className="mt-2 rounded-xl border border-border bg-surface p-2">
              <TextInput
                accessibilityLabel="Search saved addresses"
                value={addressSearch}
                onChangeText={setAddressSearch}
                placeholder="Search name, street, city or PIN code..."
                placeholderTextColor={colors.muted}
                className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-text"
              />
              <View className="mt-2 gap-2">
                {filteredSavedAddresses.map(savedAddress => {
                  const selected =
                    String(savedAddress.id) === selectedAddressId;
                  return (
                    <Pressable
                      key={savedAddress.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => selectSavedAddress(savedAddress.id)}
                      className={`rounded-lg border p-3 ${
                        selected
                          ? 'border-primary bg-primary/5'
                          : 'border-border bg-surface'
                      }`}
                    >
                      <Text
                        numberOfLines={1}
                        className="text-xs font-bold text-primary-dark"
                      >
                        {savedAddress.name}
                      </Text>
                      <Text
                        numberOfLines={2}
                        className="mt-1 text-[10px] leading-4 text-muted"
                      >
                        {[
                          savedAddress.street,
                          savedAddress.city,
                          savedAddress.pinCode ?? savedAddress.pincode,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </Text>
                    </Pressable>
                  );
                })}
                {!filteredSavedAddresses.length ? (
                  <Text className="px-2 py-3 text-center text-xs text-muted">
                    No saved addresses match your search.
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}
        </CheckoutSection>
      ) : null}

      {addressesLoading ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading saved addresses"
          className="mt-3 gap-2"
        >
          <SkeletonBlock className="h-4 w-36" />
          <SkeletonBlock className="h-16 w-full rounded-xl" />
        </View>
      ) : addressesError ? (
        <View className="mt-3">
          <Text accessibilityRole="alert" className="text-xs text-danger">
            {addressesError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAddressesRetryKey(current => current + 1)}
            className="mt-1 self-start"
          >
            <Text className="text-xs font-bold text-primary">Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <CheckoutSection eyebrow="Delivery" title="Delivery address">
        <View className="mt-3 rounded-xl border border-border bg-background p-3">
          <View className="flex-row items-start">
            <View className="flex-1">
              <Text className="text-sm font-bold text-text">
                Calculate delivery from your location
              </Text>
              <Text className="mt-1 text-xs leading-5 text-muted">
                Use GPS or enter an address to estimate delivery distance and
                charges. Location/address lookup uses OpenStreetMap when you
                request it.
              </Text>
            </View>
          </View>
          {distanceKm !== null ? (
            <Text className="mt-2 text-xs font-semibold text-primary-dark">
              Approximate distance: {distanceKm.toFixed(1)} km
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: locationBusy || addressBusy }}
            disabled={locationBusy || addressBusy}
            onPress={useCurrentLocation}
            className="mt-3 min-h-11 flex-row items-center justify-center rounded-lg bg-primary-dark px-3"
          >
            {locationBusy ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <LocateFixedIcon color="#FFFFFF" size={16} />
            )}
            <Text className="ml-2 text-xs font-bold text-surface">
              {locationBusy ? 'Getting location...' : 'Use current location'}
            </Text>
          </Pressable>
          {locationError ? (
            <Text accessibilityRole="alert" className="mt-2 text-xs text-danger">
              {locationError}
            </Text>
          ) : null}
          {customerLocation ? (
            <Text className="mt-2 text-[10px] leading-4 text-muted">
              Your coordinates are used for this estimate and sent with the
              order for delivery calculation; they are not saved as a location.
            </Text>
          ) : null}
          {deliveryUnavailableReason ? (
            <Text
              accessibilityRole={outsideDeliveryRange ? 'alert' : undefined}
              className={`mt-2 text-xs font-semibold ${
                outsideDeliveryRange ? 'text-danger' : 'text-muted'
              }`}
            >
              {deliveryUnavailableReason}
            </Text>
          ) : null}
        </View>

        <View className="mt-3 gap-3">
          {ADDRESS_FIELDS.map(field => (
            <View key={field.key}>
              <Text className="text-xs font-bold text-text">
                {field.label}
              </Text>
              <TextInput
                accessibilityLabel={field.label}
                value={address[field.key]}
                onChangeText={value => setAddressField(field.key, value)}
                placeholder={field.placeholder}
                placeholderTextColor={colors.muted}
                autoComplete={field.autoComplete}
                autoCapitalize={
                  field.key === 'email' ? 'none' : field.key === 'pinCode' ? 'none' : 'words'
                }
                keyboardType={field.keyboardType || 'default'}
                maxLength={field.maxLength}
                className="mt-1 min-h-11 rounded-xl border border-border bg-surface px-3 text-sm text-text"
              />
            </View>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: addressBusy || locationBusy }}
          disabled={addressBusy || locationBusy}
          onPress={calculateAddressLocation}
          className="mt-4 min-h-11 flex-row items-center justify-center self-start rounded-lg bg-primary px-4"
        >
          {addressBusy ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <MapPinIcon color="#FFFFFF" size={16} />
          )}
          <Text className="ml-2 text-xs font-bold text-surface">
            {addressBusy ? 'Calculating...' : 'Calculate delivery charges'}
          </Text>
        </Pressable>
        {addressError ? (
          <Text accessibilityRole="alert" className="mt-2 text-xs text-danger">
            {addressError}
          </Text>
        ) : null}

        {pricing.delivery?.expressDelivery ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: expressSelected }}
            onPress={() => setExpressSelected(value => !value)}
            className="mt-4 flex-row items-center justify-between rounded-xl border border-border px-3 py-3"
          >
            <View className="mr-3 flex-1">
              <Text className="text-sm font-bold text-text">
                Express delivery
              </Text>
              <Text className="mt-1 text-xs text-muted">
                {freeDelivery
                  ? 'Free because this order meets the free-delivery minimum.'
                  : `Add ${formatCheckoutCurrency(pricing.delivery.expressCharge)} to this order.`}
              </Text>
            </View>
            <View
              className={`h-6 w-6 items-center justify-center rounded-md border ${
                expressSelected
                  ? 'border-primary bg-primary'
                  : 'border-border bg-surface'
              }`}
            >
              {expressSelected ? (
                <Text className="text-xs font-extrabold text-surface">✓</Text>
              ) : null}
            </View>
          </Pressable>
        ) : null}
        {pricing.delivery ? (
          <Text className="mt-3 text-[10px] leading-4 text-muted">
            Estimated delivery: {pricing.delivery.estimatedDelivery}. Delivery
            distance and charges are confirmed by the server when your order is
            placed.
          </Text>
        ) : null}
      </CheckoutSection>
        </>
      ) : null}

      {checkoutStep === 2 ? (
        <CheckoutOrderSummary
          items={items}
          itemCount={itemCount}
          onChangeQuantity={onChangeQuantity}
          setRemoveTarget={setRemoveTarget}
          couponCode={couponCode}
          setCouponCode={setCouponCode}
          setAppliedCoupon={setAppliedCoupon}
          setCouponError={setCouponError}
          couponBusy={couponBusy}
          applyCoupon={applyCoupon}
          activeCoupon={activeCoupon}
          couponCartChanged={couponCartChanged}
          couponError={couponError}
          subtotal={subtotal}
          discountAmount={discountAmount}
          discountedSubtotal={discountedSubtotal}
          pricing={pricing}
          taxAmount={taxAmount}
          deliveryCharge={deliveryCharge}
          baseCharge={baseCharge}
          distanceKm={distanceKm}
          distanceCharge={distanceCharge}
          expressCharge={expressCharge}
          orderTotal={orderTotal}
          pricingLoading={pricingLoading}
          pricingError={pricingError}
          setPricingRetryKey={setPricingRetryKey}
        />
      ) : null}

      {checkoutStep === 3 ? (
        <>
      <CheckoutSection eyebrow="Final preview" title="Review everything">
        <CheckoutPreviewDetails
          address={address}
          items={items}
          subtotal={subtotal}
          activeCoupon={activeCoupon}
          discountAmount={discountAmount}
          discountedSubtotal={discountedSubtotal}
          pricing={pricing}
          taxAmount={taxAmount}
          deliveryCharge={deliveryCharge}
          baseCharge={baseCharge}
          distanceKm={distanceKm}
          distanceCharge={distanceCharge}
          expressCharge={expressCharge}
          orderTotal={orderTotal}
          pricingLoading={pricingLoading}
        />
      </CheckoutSection>

      <CheckoutSection eyebrow="Payment method" title="Choose how to pay">
        {['Razorpay', 'Cash on delivery'].map(method => (
          <PaymentMethodOption
            key={method}
            method={method}
            selected={paymentMethod === method}
            onPress={() => switchPaymentMethod(method)}
          />
        ))}
      </CheckoutSection>
        </>
      ) : null}

      {checkoutStep === 3 ? (
        <>
      {checkoutError ? (
        <View className="mt-4 rounded-xl border border-danger/20 bg-danger/5 p-3">
          <Text accessibilityRole="alert" className="text-xs font-semibold text-danger">
            {checkoutError}
          </Text>
        </View>
      ) : null}
      {paymentResolutionRequired ? (
        <Text className="mt-3 text-center text-xs font-semibold text-danger">
          Payment needs manual resolution. Do not submit another payment; contact
          the shop with the payment ID above.
        </Text>
      ) : null}

      <Text className="mt-3 text-center text-[10px] text-muted">
        {paymentMethod === 'Cash on delivery'
          ? 'Stock is confirmed and reduced when the server places your order.'
          : 'Razorpay processes payment securely; order stock is updated only after server verification.'}
      </Text>
        </>
      ) : null}
          </PageContainer>
        </ScrollView>
        <View className="border-t border-border bg-surface px-4 pb-3 pt-3">
          {checkoutStep === 1 ? (
            <Pressable
              accessibilityRole="button"
              onPress={continueToPreview}
              className="min-h-12 items-center justify-center rounded-xl bg-primary px-4"
            >
              <Text className="text-sm font-bold text-surface">
                Next: Order summary
              </Text>
            </Pressable>
          ) : checkoutStep === 2 ? (
            <View className="flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => goToCheckoutStep(1)}
                className="min-h-12 flex-1 items-center justify-center rounded-xl border border-primary px-4"
              >
                <Text className="text-sm font-bold text-primary">Previous</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => goToCheckoutStep(3)}
                className="min-h-12 flex-1 items-center justify-center rounded-xl bg-primary px-4"
              >
                <Text className="text-sm font-bold text-surface">
                  Next: Final preview
                </Text>
              </Pressable>
            </View>
          ) : (
            <View className="flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => goToCheckoutStep(2)}
                className="min-h-12 flex-1 items-center justify-center rounded-xl border border-primary px-4"
              >
                <Text className="text-sm font-bold text-primary">Previous</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{
                  disabled:
                    checkoutBusy ||
                    isLoading ||
                    pricingLoading ||
                    !pricing.tax ||
                    !pricing.delivery ||
                    deliveryCharge === null ||
                    outsideDeliveryRange ||
                    missingStoreLocation ||
                    missingCustomerLocation ||
                    quantityOutOfStock ||
                    paymentResolutionRequired,
                }}
                disabled={
                  checkoutBusy ||
                  isLoading ||
                  pricingLoading ||
                  !pricing.tax ||
                  !pricing.delivery ||
                  deliveryCharge === null ||
                  outsideDeliveryRange ||
                  missingStoreLocation ||
                  missingCustomerLocation ||
                  quantityOutOfStock ||
                  paymentResolutionRequired
                }
                onPress={placeOrder}
                className={`min-h-12 flex-[1.4] flex-row items-center justify-center rounded-xl px-4 ${
                  checkoutBusy ? 'bg-primary-dark' : 'bg-primary'
                }`}
              >
                {checkoutBusy ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <PackageCheckIcon color="#FFFFFF" size={17} />
                )}
                <Text className="ml-2 text-sm font-bold text-surface">
                  {checkoutBusy
                    ? pendingPayment
                      ? 'Verifying...'
                      : 'Processing...'
                    : paymentResolutionRequired
                      ? 'Contact shop'
                      : pendingPayment
                        ? 'Retry confirmation'
                        : paymentMethod === 'Cash on delivery'
                          ? 'Place order'
                          : `Pay${orderTotal ? ` ${formatCheckoutCurrency(orderTotal)}` : ''}`}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
      <ConfirmDialog
        visible={Boolean(removeTarget)}
        title={isCouponRemoval ? 'Remove coupon?' : 'Remove item from checkout?'}
        description={
          isCouponRemoval
            ? `Remove coupon ${removeTarget?.code} from this order?`
            : `Remove "${removeItemName}" from your bag and checkout?`
        }
        cancelLabel={isCouponRemoval ? 'Keep coupon' : 'Keep item'}
        confirmLabel="Remove"
        onCancel={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
      />
    </>
  );
}

function PaymentMethodOption({ method, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`mt-3 flex-row items-center rounded-xl border p-3 ${
        selected
          ? 'border-primary bg-primary/5'
          : 'border-border bg-surface'
      }`}
    >
      <View
        className={`mr-3 h-5 w-5 items-center justify-center rounded-full border ${
          selected ? 'border-primary' : 'border-muted'
        }`}
      >
        {selected ? (
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
        ) : null}
      </View>
      <View className="h-10 w-10 items-center justify-center rounded-lg bg-background">
        <CreditCardIcon color={colors.primary} size={18} />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-sm font-bold text-primary-dark">
          {method === 'Razorpay' ? 'Online payment' : method}
        </Text>
        <Text className="mt-1 text-xs text-muted">
          {method === 'Razorpay'
            ? 'UPI, cards and net banking'
            : 'Pay when your order arrives'}
        </Text>
      </View>
    </Pressable>
  );
}

function CheckoutOrderSummary({
  items,
  itemCount,
  onChangeQuantity,
  setRemoveTarget,
  couponCode,
  setCouponCode,
  setAppliedCoupon,
  setCouponError,
  couponBusy,
  applyCoupon,
  activeCoupon,
  couponCartChanged,
  couponError,
  subtotal,
  discountAmount,
  discountedSubtotal,
  pricing,
  taxAmount,
  deliveryCharge,
  baseCharge,
  distanceKm,
  distanceCharge,
  expressCharge,
  orderTotal,
  pricingLoading,
  pricingError,
  setPricingRetryKey,
}) {
  return (
    <CheckoutSection
      eyebrow="Order summary"
      title={`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
    >
      <View className="mt-2 gap-3">
        {items.map(item => {
          const price = getProductPrice(item.product);
          const selectedOptions = [
            item.variant?.colorName || item.variant?.color,
            item.size,
          ]
            .filter(
              value =>
                value && value !== 'Default' && value !== 'Free Size',
            )
            .join(' · ');
          const maxQuantity = Number(item.available_stock ?? 999);
          const imageUri = getProductImageUri(item.product, item.variant);

          return (
            <View
              key={`${item.id}-${item.variant?.colorName || item.variant?.color}-${item.size}`}
              className="flex-row items-start border-b border-border/70 pb-3 last:border-0"
            >
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  className="h-20 w-16 rounded-lg bg-background"
                  resizeMode="contain"
                  accessible
                  accessibilityLabel={item.product.name || 'Fashion item'}
                />
              ) : (
                <View className="h-20 w-16 items-center justify-center rounded-lg bg-background">
                  <Text className="text-[9px] text-muted">Fashion Hub</Text>
                </View>
              )}
              <View className="ml-3 min-w-0 flex-1">
                <Text
                  numberOfLines={2}
                  className="text-sm font-bold text-primary-dark"
                >
                  {item.product.name}
                </Text>
                {selectedOptions ? (
                  <Text className="mt-1 text-[10px] text-muted">
                    {selectedOptions}
                  </Text>
                ) : null}
                <Text className="mt-1 text-xs text-muted">
                  {formatPrice(price)} each
                </Text>
                <View className="mt-2 flex-row items-center">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Decrease ${item.product.name} quantity`}
                    disabled={item.quantity <= 1}
                    onPress={() => onChangeQuantity(item, -1)}
                    className="h-8 w-8 items-center justify-center rounded-md border border-border"
                  >
                    <MinusIcon color="#4A1730" size={14} />
                  </Pressable>
                  <Text className="mx-3 text-sm font-bold text-text">
                    {item.quantity}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Increase ${item.product.name} quantity`}
                    accessibilityState={{
                      disabled: item.quantity >= maxQuantity,
                    }}
                    disabled={item.quantity >= maxQuantity}
                    onPress={() => onChangeQuantity(item, 1)}
                    className="h-8 w-8 items-center justify-center rounded-md border border-border"
                  >
                    <PlusIcon color="#4A1730" size={14} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.product.name}`}
                    onPress={() => setRemoveTarget({ type: 'item', item })}
                    className="ml-auto px-2 py-2"
                  >
                    <Text className="text-[10px] font-bold text-danger">
                      Remove
                    </Text>
                  </Pressable>
                </View>
              </View>
              <Text className="ml-2 text-xs font-extrabold text-primary">
                {formatCheckoutCurrency(price * item.quantity)}
              </Text>
            </View>
          );
        })}
      </View>

      <View className="mt-3 rounded-xl border border-border bg-background p-3">
        <View className="mb-2 flex-row items-center">
          <TagIcon color={colors.primary} size={14} />
          <Text className="ml-2 text-xs font-bold text-text">Coupon code</Text>
        </View>
        <View className="flex-row gap-2">
          <TextInput
            accessibilityLabel="Coupon code"
            value={couponCode}
            onChangeText={value => {
              setCouponCode(value.toUpperCase());
              setAppliedCoupon(null);
              setCouponError('');
            }}
            placeholder="Enter coupon code"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-sm uppercase text-text"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: couponBusy || !couponCode.trim() }}
            disabled={couponBusy || !couponCode.trim()}
            onPress={applyCoupon}
            className="min-w-20 items-center justify-center rounded-lg bg-primary px-3"
          >
            {couponBusy ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text className="text-xs font-bold text-surface">
                {activeCoupon ? 'Applied' : 'Apply'}
              </Text>
            )}
          </Pressable>
        </View>
        {activeCoupon ? (
          <Text className="mt-2 text-xs font-semibold text-success">
            {activeCoupon.code}
            {activeCoupon.name ? ` — ${activeCoupon.name}` : ''} applied.
            <Text
              onPress={() =>
                setRemoveTarget({ type: 'coupon', code: activeCoupon.code })
              }
              className="font-bold text-primary"
            >
              {' '}Remove
            </Text>
          </Text>
        ) : null}
        {couponCartChanged ? (
          <Text className="mt-2 text-xs text-warning">
            Cart changed; apply the coupon again to refresh the discount.
          </Text>
        ) : null}
        {couponError ? (
          <Text accessibilityRole="alert" className="mt-2 text-xs text-danger">
            {couponError}
          </Text>
        ) : null}
      </View>

      <View className="mt-4 gap-2">
        <PriceRow label="Subtotal" amount={subtotal} />
        {activeCoupon ? (
          <PriceRow
            label={`Coupon (${activeCoupon.code})`}
            amount={-discountAmount}
            discount
          />
        ) : (
          <PriceRow label="Coupon" value="No coupon applied" />
        )}
        <PriceRow
          label={`Subtotal after coupon${pricing.tax?.enabled && pricing.tax.mode === 'Tax Inclusive' ? ' (GST inclusive)' : ''}`}
          amount={discountedSubtotal}
        />
        <PriceRow
          label={
            !pricing.tax
              ? 'GST'
              : pricing.tax.enabled
                ? `GST (${pricing.tax.rate}%, ${pricing.tax.mode === 'Tax Inclusive' ? 'inclusive' : 'exclusive'})`
                : 'GST (disabled)'
          }
          amount={taxAmount}
        />
        {deliveryCharge !== null && pricing.delivery ? (
          <>
            <PriceRow label="Delivery total" amount={deliveryCharge} />
            <View className="ml-3 gap-1">
              <PriceRow label="Base delivery" amount={baseCharge || 0} small />
              <PriceRow
                label={`Distance${distanceKm !== null ? ` (${distanceKm.toFixed(2)} km)` : ''}`}
                amount={distanceCharge || 0}
                small
              />
              <PriceRow
                label="Express delivery"
                amount={expressCharge || 0}
                small
              />
            </View>
          </>
        ) : null}
        {pricingError ? (
          <View className="rounded-lg border border-danger/20 bg-danger/5 p-3">
            <Text accessibilityRole="alert" className="text-xs text-danger">
              Could not load checkout pricing: {pricingError}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPricingRetryKey(current => current + 1)}
              className="mt-2 self-start"
            >
              <Text className="text-xs font-bold text-primary">Retry</Text>
            </Pressable>
          </View>
        ) : null}
        <View className="mt-1 border-t border-border pt-3">
          <PriceRow
            label="Order total"
            amount={orderTotal}
            prominent
            loading={pricingLoading}
          />
        </View>
      </View>
    </CheckoutSection>
  );
}

function CheckoutPreviewDetails({
  address,
  items,
  subtotal,
  activeCoupon,
  discountAmount,
  discountedSubtotal,
  pricing,
  taxAmount,
  deliveryCharge,
  baseCharge,
  distanceKm,
  distanceCharge,
  expressCharge,
  orderTotal,
  pricingLoading,
  showSummary = true,
}) {
  return (
    <>
      <View className="mt-3 rounded-xl border border-border bg-background p-3">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-primary">
          Customer details
        </Text>
        <View className="mt-2 gap-2">
          <PreviewRow label="Name" value={address.name} />
          <PreviewRow label="Email" value={address.email} />
          <PreviewRow label="Phone" value={address.phone} />
        </View>
      </View>

      <View className="mt-3 rounded-xl border border-border bg-background p-3">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-primary">
          Delivery address
        </Text>
        <View className="mt-2 gap-2">
          <PreviewRow label="Street" value={address.street} />
          <PreviewRow label="City" value={address.city} />
          <PreviewRow label="State" value={address.state} />
          <PreviewRow label="Country" value={address.country} />
          <PreviewRow label="PIN code" value={address.pinCode} />
        </View>
      </View>

      <View className="mt-3 rounded-xl border border-border bg-background p-3">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-primary">
          Products
        </Text>
        <View className="mt-3 gap-3">
          {items.map(item => {
            const imageUri = getProductImageUri(item.product, item.variant);
            const selectedOptions = [
              item.variant?.colorName || item.variant?.color,
              item.size,
            ]
              .filter(
                value =>
                  value && value !== 'Default' && value !== 'Free Size',
              )
              .join(' · ');
            return (
              <View
                key={`${item.id}-${item.variant?.colorName || item.variant?.color}-${item.size}`}
                className="flex-row items-start border-b border-border/70 pb-3 last:border-0"
              >
                {imageUri ? (
                  <Image
                    source={{ uri: imageUri }}
                    className="h-20 w-16 rounded-lg bg-surface"
                    resizeMode="contain"
                    accessible
                    accessibilityLabel={item.product.name || 'Fashion item'}
                  />
                ) : (
                  <View className="h-20 w-16 items-center justify-center rounded-lg bg-surface">
                    <Text className="text-[9px] text-muted">Fashion Hub</Text>
                  </View>
                )}
                <View className="ml-3 min-w-0 flex-1">
                  <Text className="text-sm font-bold text-primary-dark">
                    {item.product.name}
                  </Text>
                  {selectedOptions ? (
                    <Text className="mt-1 text-xs text-muted">
                      {selectedOptions}
                    </Text>
                  ) : null}
                  <View className="mt-2 flex-row justify-between">
                    <Text className="text-xs text-muted">
                      Quantity: {item.quantity}
                    </Text>
                    <Text className="text-xs font-bold text-text">
                      {formatCheckoutCurrency(
                        getProductPrice(item.product) * item.quantity,
                      )}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {showSummary ? (
        <View className="mt-3 rounded-xl border border-border bg-background p-3">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-primary">
            Order summary
          </Text>
          <View className="mt-3 gap-2">
            <PriceRow label="Subtotal" amount={subtotal} />
            {activeCoupon ? (
              <PriceRow
                label={`Coupon (${activeCoupon.code})`}
                amount={-discountAmount}
                discount
              />
            ) : (
              <PriceRow label="Coupon" value="No coupon applied" />
            )}
            <PriceRow
              label="Subtotal after coupon"
              amount={discountedSubtotal}
            />
            <PriceRow
              label={
                !pricing.tax
                  ? 'GST'
                  : pricing.tax.enabled
                    ? `GST (${pricing.tax.rate}%, ${pricing.tax.mode === 'Tax Inclusive' ? 'inclusive' : 'exclusive'})`
                    : 'GST (disabled)'
              }
              amount={taxAmount}
            />
            {deliveryCharge !== null && pricing.delivery ? (
              <>
                <PriceRow label="Delivery total" amount={deliveryCharge} />
                <View className="ml-3 gap-1">
                  <PriceRow
                    label="Base delivery"
                    amount={baseCharge || 0}
                    small
                  />
                  <PriceRow
                    label={`Distance${distanceKm !== null ? ` (${distanceKm.toFixed(2)} km)` : ''}`}
                    amount={distanceCharge || 0}
                    small
                  />
                  <PriceRow
                    label="Express delivery"
                    amount={expressCharge || 0}
                    small
                  />
                </View>
              </>
            ) : null}
            <View className="mt-1 border-t border-border pt-3">
              <PriceRow
                label="Order total"
                amount={orderTotal}
                prominent
                loading={pricingLoading}
              />
            </View>
          </View>
        </View>
      ) : null}
    </>
  );
}

function PreviewRow({ label, value }) {
  return (
    <View className="flex-row gap-3">
      <Text className="w-24 text-xs text-muted">{label}</Text>
      <Text className="flex-1 text-xs font-semibold text-text">{value}</Text>
    </View>
  );
}

function PriceRow({
  label,
  amount,
  value,
  loading = false,
  prominent = false,
  discount = false,
  small = false,
}) {
  return (
    <View className="flex-row justify-between gap-3">
      <Text
        className={`flex-1 ${
          prominent
            ? 'text-sm font-extrabold text-primary-dark'
            : small
              ? 'text-[10px] text-muted'
              : 'text-xs text-muted'
        }`}
      >
        {label}
      </Text>
      {loading ? (
        <SkeletonBlock className="h-4 w-16 rounded-full" />
      ) : (
        <Text
          className={`text-right ${
            prominent
              ? 'text-base font-black text-primary-dark'
              : small
                ? 'text-[10px] font-semibold text-text'
                : discount
                  ? 'text-xs font-bold text-success'
                  : 'text-xs font-semibold text-text'
          }`}
        >
          {value ??
            (amount === null || amount === undefined
              ? '—'
              : `${discount ? '−' : ''}${formatCheckoutCurrency(
                  Math.abs(amount),
                )}`)}
        </Text>
      )}
    </View>
  );
}
