import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapPinIcon from 'lucide-react-native/icons/map-pin';
import TruckIcon from 'lucide-react-native/icons/truck';
import ImagePageHeader from '../Commencomponents/ImagePageHeader';
import api from '../../api';
import { getCurrentCoordinates, reverseGeocodeCoordinates } from '../../Users/utils/checkoutLocation';
import { colors } from '../../theme/colors';
import { showToast } from '../../Users/Components/Toast';
import SettingsFormSkeleton from './SettingsFormSkeleton';
import useKeyboardBottomPadding from '../../Auth/useKeyboardBottomPadding';
import useAdminRefresh from '../hooks/useAdminRefresh';

function normalizeSettings(data) {
  const numericFields = [
    'baseCharge',
    'freeDeliveryMinimum',
    'perKmCharge',
    'maxDeliveryDistance',
    'expressCharge',
  ];
  const numericValues = Object.fromEntries(
    numericFields.map(field => [field, Number(data?.[field])]),
  );
  const storeLatitude =
    data?.storeLatitude == null ? '' : String(Number(data.storeLatitude));
  const storeLongitude =
    data?.storeLongitude == null ? '' : String(Number(data.storeLongitude));
  const latitude = storeLatitude === '' ? null : Number(storeLatitude);
  const longitude = storeLongitude === '' ? null : Number(storeLongitude);

  if (
    Object.values(numericValues).some(value => !Number.isFinite(value) || value < 0) ||
    numericValues.maxDeliveryDistance > 20015 ||
    !['Local', 'City', 'Custom radius'].includes(data?.deliveryArea) ||
    typeof data?.expressDelivery !== 'boolean' ||
    typeof data?.estimatedDelivery !== 'string' ||
    !data.estimatedDelivery.trim() ||
    data.estimatedDelivery.length > 100 ||
    (latitude === null) !== (longitude === null) ||
    (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
    (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
  ) {
    throw new Error('The delivery settings response was invalid.');
  }

  return {
    ...numericValues,
    deliveryArea: data.deliveryArea,
    expressDelivery: data.expressDelivery,
    estimatedDelivery: data.estimatedDelivery,
    storeLatitude,
    storeLongitude,
  };
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function DeliverySettings({ onBack }) {
  const insets = useSafeAreaInsets();
  const keyboardBottomPadding = useKeyboardBottomPadding();
  const [settings, setSettings] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locatingShop, setLocatingShop] = useState(false);
  const [storeAddress, setStoreAddress] = useState('');
  const [storeAddressKey, setStoreAddressKey] = useState('');
  const [storeAddressError, setStoreAddressError] = useState('');
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadSettings = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const { data } = await api.get('/delivery-settings');
      const normalized = normalizeSettings(data);
      if (mountedRef.current) {
        setSettings(normalized);
        setSavedSettings(normalized);
        setStoreAddressError('');
        setError('');
      }
    } catch (requestError) {
      if (!mountedRef.current) return;
      console.error('Failed to load delivery settings:', requestError);
      const message = requestError?.message || 'Could not load delivery settings.';
      if (silent) {
        showToast({ type: 'error', title: 'Refresh failed', message });
      } else {
        setError(message);
      }
    } finally {
      if (mountedRef.current && !silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings, retryKey]);

  const refreshControl = useAdminRefresh(() => loadSettings({ silent: true }));

  useEffect(() => {
    const latitude = Number(settings?.storeLatitude);
    const longitude = Number(settings?.storeLongitude);
    const hasCoordinates =
      settings?.storeLatitude !== '' &&
      settings?.storeLongitude !== '' &&
      Number.isFinite(latitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      Number.isFinite(longitude) &&
      longitude >= -180 &&
      longitude <= 180;
    if (!hasCoordinates) return undefined;

    let active = true;
    const coordinatesKey = `${settings.storeLatitude},${settings.storeLongitude}`;
    const timer = setTimeout(() => {
      reverseGeocodeCoordinates({ latitude, longitude })
        .then(address => {
          if (!active) return;
          const formattedAddress = [
            address.street,
            address.city,
            address.state,
            address.pinCode,
            address.country,
          ].filter(Boolean).join(', ');
          if (!formattedAddress) {
            throw new Error('No address details were found for these coordinates.');
          }
          setStoreAddress(formattedAddress);
          setStoreAddressError('');
          setStoreAddressKey(coordinatesKey);
        })
        .catch(lookupError => {
          if (!active) return;
          console.error('Could not look up shop coordinates:', lookupError);
          setStoreAddress('');
          setStoreAddressError(lookupError?.message || 'Could not find an address for these coordinates.');
          setStoreAddressKey(coordinatesKey);
        });
    }, 500);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [settings?.storeLatitude, settings?.storeLongitude]);

  const hasChanges = Boolean(
    settings &&
    savedSettings &&
    (
      Number(settings.baseCharge) !== savedSettings.baseCharge ||
      Number(settings.freeDeliveryMinimum) !== savedSettings.freeDeliveryMinimum ||
      Number(settings.perKmCharge) !== savedSettings.perKmCharge ||
      Number(settings.maxDeliveryDistance) !== savedSettings.maxDeliveryDistance ||
      settings.deliveryArea !== savedSettings.deliveryArea ||
      settings.expressDelivery !== savedSettings.expressDelivery ||
      Number(settings.expressCharge) !== savedSettings.expressCharge ||
      settings.estimatedDelivery !== savedSettings.estimatedDelivery ||
      settings.storeLatitude !== savedSettings.storeLatitude ||
      settings.storeLongitude !== savedSettings.storeLongitude
    ),
  );

  const sampleSubtotal = 5000;
  const sampleDistanceKm = settings?.maxDeliveryDistance > 0
    ? Math.min(5, settings.maxDeliveryDistance)
    : 5;
  const sampleQualifiesForFreeDelivery = Boolean(
    settings?.freeDeliveryMinimum > 0 &&
    sampleSubtotal >= Number(settings.freeDeliveryMinimum),
  );
  const sampleDeliveryCharge = Math.round((
    sampleQualifiesForFreeDelivery
      ? 0
      : Number(settings?.baseCharge || 0) +
        Number(settings?.perKmCharge || 0) * sampleDistanceKm
  ) * 100) / 100;
  const storeCoordinatesKey = `${settings?.storeLatitude},${settings?.storeLongitude}`;
  const hasValidStoreCoordinates = Boolean(
    settings?.storeLatitude !== '' &&
    settings?.storeLongitude !== '' &&
    Number.isFinite(Number(settings?.storeLatitude)) &&
    Number(settings.storeLatitude) >= -90 &&
    Number(settings.storeLatitude) <= 90 &&
    Number.isFinite(Number(settings?.storeLongitude)) &&
    Number(settings.storeLongitude) >= -180 &&
    Number(settings.storeLongitude) <= 180,
  );

  const updateField = (field, value) => {
    setSettings(current => ({ ...current, [field]: value }));
  };

  const useCurrentLocation = async () => {
    setLocatingShop(true);
    try {
      const location = await getCurrentCoordinates();
      setSettings(current => ({
        ...current,
        storeLatitude: location.latitude.toFixed(7),
        storeLongitude: location.longitude.toFixed(7),
      }));
      showToast({
        type: 'success',
        title: 'Location added',
        message: 'Save delivery settings to apply the shop location.',
      });
    } catch (locationError) {
      console.error('Could not get shop location:', locationError);
      showToast({
        type: 'error',
        title: 'Location unavailable',
        message: locationError?.message || 'Could not get the shop location.',
      });
    } finally {
      setLocatingShop(false);
    }
  };

  const saveSettings = async () => {
    if (!settings || saving || !hasChanges) return;
    const requiredNumbers = [
      settings.baseCharge,
      settings.freeDeliveryMinimum,
      settings.perKmCharge,
      settings.maxDeliveryDistance,
      settings.expressCharge,
    ];
    if (requiredNumbers.some(value => String(value).trim() === '')) {
      showToast({
        type: 'error',
        title: 'Required fields',
        message: 'Enter a value for each delivery charge and distance field.',
      });
      return;
    }
    const payload = {
      baseCharge: Number(settings.baseCharge),
      freeDeliveryMinimum: Number(settings.freeDeliveryMinimum),
      perKmCharge: Number(settings.perKmCharge),
      maxDeliveryDistance: Number(settings.maxDeliveryDistance),
      deliveryArea: settings.deliveryArea,
      expressDelivery: settings.expressDelivery,
      expressCharge: Number(settings.expressCharge),
      estimatedDelivery: settings.estimatedDelivery.trim(),
      storeLatitude: settings.storeLatitude === '' ? null : Number(settings.storeLatitude),
      storeLongitude: settings.storeLongitude === '' ? null : Number(settings.storeLongitude),
    };
    if (
      ![payload.baseCharge, payload.freeDeliveryMinimum, payload.perKmCharge, payload.expressCharge]
        .every(value => Number.isFinite(value) && value >= 0)
    ) {
      showToast({ type: 'error', title: 'Invalid charges', message: 'Delivery charges and minimum must be non-negative numbers.' });
      return;
    }
    if (
      !Number.isFinite(payload.maxDeliveryDistance) ||
      payload.maxDeliveryDistance < 0 ||
      payload.maxDeliveryDistance > 20015
    ) {
      showToast({ type: 'error', title: 'Invalid distance', message: 'Maximum delivery distance must be between 0 and 20,015 km.' });
      return;
    }
    if (!payload.estimatedDelivery || payload.estimatedDelivery.length > 100) {
      showToast({ type: 'error', title: 'Invalid estimate', message: 'Estimated delivery must be 1 to 100 characters.' });
      return;
    }
    if (
      (payload.storeLatitude === null) !== (payload.storeLongitude === null) ||
      (
        payload.storeLatitude !== null &&
        (
          !Number.isFinite(payload.storeLatitude) ||
          payload.storeLatitude < -90 ||
          payload.storeLatitude > 90 ||
          !Number.isFinite(payload.storeLongitude) ||
          payload.storeLongitude < -180 ||
          payload.storeLongitude > 180
        )
      )
    ) {
      showToast({ type: 'error', title: 'Invalid coordinates', message: 'Enter valid shop coordinates, or clear both fields.' });
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put('/delivery-settings', payload);
      const saved = normalizeSettings(data);
      setSettings(saved);
      setSavedSettings(saved);
      showToast({ type: 'success', title: 'Settings saved', message: 'Delivery settings saved.' });
    } catch (requestError) {
      console.error('Failed to save delivery settings:', requestError);
      showToast({
        type: 'error',
        title: 'Save failed',
        message: requestError?.message || 'Could not save delivery settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const numberField = (key, label, options = {}) => (
    <View key={key} className={options.wide ? 'w-full' : 'w-full sm:w-[48%]'}>
      <Text className="mb-1.5 text-xs font-bold text-text">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={String(settings?.[key] ?? '')}
        onChangeText={value => updateField(key, value)}
        keyboardType="decimal-pad"
        placeholder="0"
        placeholderTextColor={colors.muted}
        editable={!saving && !loading}
        className="h-12 rounded-xl border border-border bg-background px-4 text-sm text-text"
      />
      {options.help ? <Text className="mt-1 text-[10px] leading-4 text-muted">{options.help}</Text> : null}
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
    >
      <View className="flex-1 bg-background">
      <ImagePageHeader
        title="Delivery Charges"
        subtitle="Configure delivery pricing and service area"
        backLabel="All Settings"
        onBack={onBack}
      />
      <ScrollView
        className="flex-1"
        refreshControl={refreshControl}
        contentContainerClassName="gap-4 px-4"
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom + 112, 128, keyboardBottomPadding),
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <SettingsFormSkeleton variant="delivery" />
        ) : error ? (
          <View className="rounded-2xl border border-danger/20 bg-surface p-4">
            <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRetryKey(current => current + 1)}
              className="mt-3 self-start rounded-lg bg-background px-4 py-2"
            >
              <Text className="text-sm font-bold text-primary">Retry</Text>
            </Pressable>
          </View>
        ) : settings ? (
          <>
            <View className="gap-4 rounded-2xl border border-border bg-surface p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-sm font-bold text-text">Shop location</Text>
                  <Text className="mt-1 text-xs leading-5 text-muted">
                    Used as the starting point for checkout distance and delivery-charge estimates.
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  disabled={locatingShop || saving}
                  onPress={useCurrentLocation}
                  className={`min-h-10 flex-row items-center justify-center rounded-lg bg-primary-dark px-3 ${locatingShop || saving ? 'opacity-60' : ''}`}
                >
                  {locatingShop ? <ActivityIndicator color={colors.surface} size="small" /> : <MapPinIcon color={colors.surface} size={15} />}
                  <Text className="ml-1.5 text-[10px] font-bold text-surface">{locatingShop ? 'Locating…' : 'Use current location'}</Text>
                </Pressable>
              </View>
              <View className="gap-3 sm:flex-row">
                <View className="flex-1">
                  <Text className="mb-1.5 text-xs font-bold text-text">Shop latitude</Text>
                  <TextInput
                    accessibilityLabel="Shop latitude"
                    value={settings.storeLatitude}
                    onChangeText={value => updateField('storeLatitude', value)}
                    keyboardType="decimal-pad"
                    placeholder="e.g. 13.0827"
                    placeholderTextColor={colors.muted}
                    className="h-12 rounded-xl border border-border bg-background px-4 text-sm text-text"
                  />
                </View>
                <View className="flex-1">
                  <Text className="mb-1.5 text-xs font-bold text-text">Shop longitude</Text>
                  <TextInput
                    accessibilityLabel="Shop longitude"
                    value={settings.storeLongitude}
                    onChangeText={value => updateField('storeLongitude', value)}
                    keyboardType="decimal-pad"
                    placeholder="e.g. 80.2707"
                    placeholderTextColor={colors.muted}
                    className="h-12 rounded-xl border border-border bg-background px-4 text-sm text-text"
                  />
                </View>
              </View>
              <Text className="text-[10px] leading-4 text-muted">
                {settings.storeLatitude && settings.storeLongitude
                  ? `Shop coordinates: ${settings.storeLatitude}, ${settings.storeLongitude}. Save to update checkout.`
                  : 'Set both coordinates to enable distance-based checkout pricing.'}
              </Text>
              {hasValidStoreCoordinates ? (
                <View className="rounded-lg bg-background p-3">
                  <Text className="text-xs font-semibold text-text">Address for these coordinates</Text>
                  {storeAddressKey === storeCoordinatesKey ? (
                    <Text accessibilityRole="alert" className={`mt-1 text-xs ${storeAddress ? 'text-muted' : 'text-danger'}`}>
                      {storeAddress || storeAddressError || 'No address details were found for these coordinates.'}
                    </Text>
                  ) : (
                    <Text className="mt-1 text-xs text-muted">Looking up address…</Text>
                  )}
                  <Text className="mt-1 text-[9px] text-muted">Address lookup by OpenStreetMap contributors</Text>
                </View>
              ) : null}

              <View className="flex-row flex-wrap gap-3">
                {numberField('baseCharge', 'Base delivery charge (₹)')}
                {numberField('freeDeliveryMinimum', 'Free delivery minimum (₹)', {
                  help: 'When the subtotal reaches this amount, base, distance, and express charges are waived. Set to 0 to disable.',
                })}
                {numberField('perKmCharge', 'Charge per kilometre (₹)')}
                {numberField('maxDeliveryDistance', 'Maximum delivery distance (km)', {
                  help: 'Set to 0 to disable the distance limit. Maximum: 20,015 km.',
                })}
              </View>

              <View>
                <Text className="mb-2 text-xs font-bold text-text">Delivery service area</Text>
                <View className="flex-row flex-wrap gap-2">
                  {['Local', 'City', 'Custom radius'].map(area => (
                    <Pressable
                      key={area}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: settings.deliveryArea === area }}
                      onPress={() => updateField('deliveryArea', area)}
                      className={`min-h-10 items-center justify-center rounded-lg border px-3 ${settings.deliveryArea === area ? 'border-primary bg-primary' : 'border-border bg-background'}`}
                    >
                      <Text className={`text-xs font-bold ${settings.deliveryArea === area ? 'text-surface' : 'text-muted'}`}>{area}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View className="min-h-14 flex-row items-center justify-between rounded-xl border border-border px-3">
                <Text className="flex-1 text-xs font-bold text-text">Offer express delivery</Text>
                <Switch
                  accessibilityLabel="Offer express delivery"
                  value={settings.expressDelivery}
                  onValueChange={expressDelivery => updateField('expressDelivery', expressDelivery)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.surface}
                />
              </View>
              <View>
                <Text className="mb-1.5 text-xs font-bold text-text">Express delivery charge (₹)</Text>
                <TextInput
                  accessibilityLabel="Express delivery charge"
                  value={String(settings.expressCharge)}
                  onChangeText={value => updateField('expressCharge', value)}
                  keyboardType="decimal-pad"
                  editable={settings.expressDelivery && !saving}
                  placeholder="0"
                  placeholderTextColor={colors.muted}
                  className={`h-12 rounded-xl border border-border bg-background px-4 text-sm text-text ${settings.expressDelivery ? '' : 'opacity-50'}`}
                />
              </View>
              <View>
                <Text className="mb-1.5 text-xs font-bold text-text">Estimated delivery</Text>
                <TextInput
                  accessibilityLabel="Estimated delivery"
                  value={settings.estimatedDelivery}
                  onChangeText={value => updateField('estimatedDelivery', value)}
                  maxLength={100}
                  placeholder="e.g. 3-7 business days"
                  placeholderTextColor={colors.muted}
                  className="h-12 rounded-xl border border-border bg-background px-4 text-sm text-text"
                />
              </View>
            </View>

            <View className="gap-2 rounded-2xl border border-border bg-surface p-4">
              <View className="flex-row items-center gap-2">
                <TruckIcon color={colors.primary} size={16} />
                <Text className="text-sm font-bold text-text">Example estimate</Text>
              </View>
              <Text className="text-xs leading-5 text-muted">
                For a {formatCurrency(sampleSubtotal)} order {sampleDistanceKm} km away, delivery is {formatCurrency(sampleDeliveryCharge)}.
                {sampleQualifiesForFreeDelivery ? ' All delivery charges are waived at this order subtotal.' : ''}
              </Text>
              <Text className="text-[10px] leading-4 text-muted">
                Service area: {settings.deliveryArea}. {settings.perKmCharge > 0
                  ? `Distance charges are ${formatCurrency(settings.perKmCharge)} per km, up to ${settings.maxDeliveryDistance} km.`
                  : 'Distance-based charges are disabled.'}
                {settings.expressDelivery
                  ? ` Express delivery adds ${formatCurrency(settings.expressCharge)}.`
                  : ' Express delivery is disabled.'}
              </Text>
              <Text className="text-[10px] text-muted">Estimated arrival: {settings.estimatedDelivery || 'Not set'}</Text>
            </View>
            <Text className="rounded-xl bg-background p-3 text-[10px] leading-4 text-muted">
              Checkout uses the approximate straight-line distance from this shop location to the customer’s current location. Orders that meet the free-delivery minimum pay no base, distance, or express charges. The maximum-distance service limit still applies.
            </Text>

            <View className="flex-row justify-end gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Discard delivery settings"
                disabled={!hasChanges || saving}
                onPress={() => setSettings(savedSettings)}
                className={`min-h-11 justify-center rounded-xl border border-border px-4 ${!hasChanges || saving ? 'opacity-50' : ''}`}
              >
                <Text className="text-sm font-bold text-text">Discard</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Save delivery settings"
                disabled={!hasChanges || saving}
                onPress={saveSettings}
                className={`min-h-11 flex-row items-center justify-center rounded-xl bg-primary-dark px-4 ${!hasChanges || saving ? 'opacity-50' : ''}`}
              >
                {saving ? <ActivityIndicator color={colors.surface} size="small" /> : null}
                <Text className="ml-2 text-sm font-bold text-surface">{saving ? 'Saving…' : 'Save Delivery Settings'}</Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
