import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import HashIcon from 'lucide-react-native/icons/hash';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ImagePageHeader from '../Commencomponents/ImagePageHeader';
import api from '../../api';
import { colors } from '../../theme/colors';
import { showToast } from '../../Users/Components/Toast';
import SettingsFormSkeleton from './SettingsFormSkeleton';
import useKeyboardBottomPadding from '../../Auth/useKeyboardBottomPadding';
import useAdminRefresh from '../hooks/useAdminRefresh';

const CODE_TYPES = [
  { key: 'product', label: 'Dress / Product', defaultPrefix: 'DR', defaultDigits: 3 },
  { key: 'tackOrder', label: 'Order', defaultPrefix: 'OR', defaultDigits: 4 },
  { key: 'billing', label: 'Billing', defaultPrefix: 'BL', defaultDigits: 4 },
  { key: 'customer', label: 'Customer', defaultPrefix: 'CU', defaultDigits: 4 },
  { key: 'category', label: 'Category', defaultPrefix: 'CT', defaultDigits: 3 },
  { key: 'fabric', label: 'Fabric / Material', defaultPrefix: 'FB', defaultDigits: 3 },
];

const SEPARATORS = [
  { value: '-', label: 'Hyphen (-)' },
  { value: '_', label: 'Underscore (_)' },
  { value: '/', label: 'Slash (/)' },
];

function normalizeSettings(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new TypeError('The code settings response was invalid.');
  }
  const shopPrefix = String(data.shopPrefix || '').trim().toUpperCase();
  if (!shopPrefix || shopPrefix.length > 10) {
    throw new TypeError('The shop prefix must contain 1 to 10 characters.');
  }
  if (!SEPARATORS.some(separator => separator.value === data.separator)) {
    throw new TypeError('The code separator was invalid.');
  }

  const incomingCodes = data.codes;
  if (!incomingCodes || typeof incomingCodes !== 'object' || Array.isArray(incomingCodes)) {
    throw new TypeError('The record code settings were invalid.');
  }

  const codes = Object.fromEntries(
    CODE_TYPES.map(({ key }) => {
      const config = incomingCodes[key];
      const prefix = String(config?.prefix || '').trim().toUpperCase();
      const digits = Number(config?.digits);
      if (!prefix || prefix.length > 12 || !Number.isSafeInteger(digits) || digits < 1 || digits > 8) {
        throw new TypeError(`The ${key} code settings were invalid.`);
      }
      return [key, { prefix, digits }];
    }),
  );
  return { shopPrefix, separator: data.separator, codes };
}

function getSettingsPayload(settings) {
  return {
    shopPrefix: String(settings.shopPrefix || '').trim().toUpperCase(),
    separator: settings.separator,
    codes: Object.fromEntries(
      CODE_TYPES.map(({ key }) => [
        key,
        {
          prefix: String(settings.codes[key].prefix || '').trim().toUpperCase(),
          digits: Number(settings.codes[key].digits),
        },
      ]),
    ),
  };
}

function formatCodePreview(settings, config) {
  const shopPrefix = String(settings.shopPrefix || 'FH').trim().toUpperCase();
  const codeSettings = settings.codes[config.key] || {};
  const prefix = String(codeSettings.prefix || '').trim().toUpperCase() || config.defaultPrefix;
  const requestedDigits = Number(codeSettings.digits);
  const digits = Number.isSafeInteger(requestedDigits)
    ? Math.min(Math.max(requestedDigits, 1), 8)
    : config.defaultDigits;
  return [shopPrefix, prefix, String(1).padStart(digits, '0')].join(settings.separator);
}

export default function CodeSettings({ onBack }) {
  const insets = useSafeAreaInsets();
  const keyboardBottomPadding = useKeyboardBottomPadding();
  const [settings, setSettings] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
      const { data } = await api.get('/code-settings');
      const normalized = normalizeSettings(data);
      if (mountedRef.current) {
        setSettings(normalized);
        setSavedSettings(normalized);
        setError('');
      }
    } catch (requestError) {
      if (!mountedRef.current) return;
      console.error('Failed to load code settings:', requestError);
      const message = requestError?.message || 'Could not load code settings.';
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

  const payload = settings ? getSettingsPayload(settings) : null;
  const hasChanges = Boolean(
    payload &&
    savedSettings &&
    JSON.stringify(payload) !== JSON.stringify(getSettingsPayload(savedSettings)),
  );

  const updateSetting = (field, value) => {
    setSettings(current => ({ ...current, [field]: value }));
  };

  const updateCode = (key, field, value) => {
    setSettings(current => ({
      ...current,
      codes: {
        ...current.codes,
        [key]: { ...current.codes[key], [field]: value },
      },
    }));
  };

  const saveSettings = async () => {
    if (!settings || saving || !hasChanges) return;
    const nextPayload = getSettingsPayload(settings);
    if (!nextPayload.shopPrefix || nextPayload.shopPrefix.length > 10) {
      showToast({ type: 'error', title: 'Invalid shop prefix', message: 'Enter a prefix containing 1 to 10 characters.' });
      return;
    }
    for (const { key, label } of CODE_TYPES) {
      const config = nextPayload.codes[key];
      if (!config.prefix || config.prefix.length > 12) {
        showToast({ type: 'error', title: 'Invalid type code', message: `${label} code must contain 1 to 12 characters.` });
        return;
      }
      if (!Number.isSafeInteger(config.digits) || config.digits < 1 || config.digits > 8) {
        showToast({ type: 'error', title: 'Invalid sequence length', message: `${label} number length must be between 1 and 8.` });
        return;
      }
    }

    setSaving(true);
    try {
      const { data } = await api.put('/code-settings', nextPayload);
      const saved = normalizeSettings(data);
      setSettings(saved);
      setSavedSettings(saved);
      showToast({ type: 'success', title: 'Settings saved', message: 'Code settings updated successfully.' });
    } catch (requestError) {
      console.error('Failed to save code settings:', requestError);
      showToast({
        type: 'error',
        title: 'Save failed',
        message: requestError?.message || 'Could not save code settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
    >
      <View className="flex-1 bg-background">
      <ImagePageHeader
        title="Code Generation"
        subtitle="Configure prefixes and record number sequences"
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
          <SettingsFormSkeleton variant="codes" />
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
              <Text className="text-xs leading-5 text-muted">
                Choose the studio prefix, separator, each record type code, and the number of sequence digits. New records use these saved settings.
              </Text>
              <View>
                <Text className="mb-1.5 text-xs font-bold text-text">Shop prefix</Text>
                <TextInput
                  accessibilityLabel="Shop prefix"
                  value={settings.shopPrefix}
                  onChangeText={value => updateSetting('shopPrefix', value.toUpperCase())}
                  autoCapitalize="characters"
                  maxLength={10}
                  placeholder="FH"
                  placeholderTextColor={colors.muted}
                  className="h-12 rounded-xl border border-border bg-background px-4 text-sm uppercase text-text"
                />
                <Text className="mt-1 text-[10px] leading-4 text-muted">
                  Defaults to the first two characters of your shop name.
                </Text>
              </View>

              <View>
                <Text className="mb-2 text-xs font-bold text-text">Separator</Text>
                <View className="flex-row flex-wrap gap-2">
                  {SEPARATORS.map(separator => (
                    <Pressable
                      key={separator.value}
                      accessibilityRole="radio"
                      accessibilityLabel={separator.label}
                      accessibilityState={{ selected: settings.separator === separator.value }}
                      onPress={() => updateSetting('separator', separator.value)}
                      className={`min-h-10 items-center justify-center rounded-lg border px-3 ${
                        settings.separator === separator.value
                          ? 'border-primary bg-primary'
                          : 'border-border bg-background'
                      }`}
                    >
                      <Text className={`text-xs font-bold ${
                        settings.separator === separator.value ? 'text-surface' : 'text-muted'
                      }`}>
                        {separator.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>

            {CODE_TYPES.map(config => (
              <View key={config.key} className="gap-3 rounded-2xl border border-border bg-surface p-4">
                <Text className="text-sm font-extrabold text-text">{config.label}</Text>
                <View className="flex-row gap-3">
                  <View className="flex-1">
                    <Text className="mb-1.5 text-[10px] font-bold text-muted">Type code</Text>
                    <TextInput
                      accessibilityLabel={`${config.label} type code`}
                      value={settings.codes[config.key].prefix}
                      onChangeText={value => updateCode(config.key, 'prefix', value.toUpperCase())}
                      autoCapitalize="characters"
                      maxLength={12}
                      placeholder={config.defaultPrefix}
                      placeholderTextColor={colors.muted}
                      className="h-11 rounded-lg border border-border bg-background px-3 text-sm uppercase text-text"
                    />
                  </View>
                  <View className="w-24">
                    <Text className="mb-1.5 text-[10px] font-bold text-muted">Number length</Text>
                    <TextInput
                      accessibilityLabel={`${config.label} number length`}
                      value={String(settings.codes[config.key].digits)}
                      onChangeText={value => updateCode(config.key, 'digits', value)}
                      keyboardType="number-pad"
                      maxLength={1}
                      selectTextOnFocus
                      className="h-11 rounded-lg border border-border bg-background px-3 text-center text-sm text-text"
                    />
                  </View>
                </View>
                <View className="flex-row items-center rounded-lg bg-primary/10 px-3 py-2.5">
                  <HashIcon color={colors.primary} size={16} />
                  <Text
                    accessibilityLabel={`${config.label} code example`}
                    className="ml-2 font-mono text-sm font-bold text-primary-dark"
                  >
                    {formatCodePreview(settings, config)}
                  </Text>
                </View>
              </View>
            ))}

            <View className="flex-row justify-end gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Discard code settings"
                disabled={!hasChanges || saving}
                onPress={() => setSettings(savedSettings)}
                className={`min-h-11 justify-center rounded-xl border border-border px-4 ${
                  !hasChanges || saving ? 'opacity-50' : ''
                }`}
              >
                <Text className="text-sm font-bold text-text">Discard</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Save code settings"
                disabled={!hasChanges || saving}
                onPress={saveSettings}
                className={`min-h-11 flex-row items-center justify-center rounded-xl bg-primary-dark px-4 ${
                  !hasChanges || saving ? 'opacity-50' : ''
                }`}
              >
                {saving ? <ActivityIndicator color={colors.surface} size="small" /> : null}
                <Text className="ml-2 text-sm font-bold text-surface">
                  {saving ? 'Saving…' : 'Save Code Settings'}
                </Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
