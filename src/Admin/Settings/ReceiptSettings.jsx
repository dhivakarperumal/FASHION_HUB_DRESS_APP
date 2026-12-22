import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import ImageIcon from 'lucide-react-native/icons/image';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import UploadIcon from 'lucide-react-native/icons/upload-cloud';
import XIcon from 'lucide-react-native/icons/x';
import ImagePageHeader from '../Commencomponents/ImagePageHeader';
import { colors } from '../../theme/colors';
import { showToast } from '../../Users/Components/Toast';
import { API_BASE_URL } from '../../api';
import {
  DEFAULT_RECEIPT_SETTINGS,
  getReceiptSettings,
  saveReceiptSettings,
} from './receiptSettingsApi';
import SettingsFormSkeleton from './SettingsFormSkeleton';
import useKeyboardBottomPadding from '../../Auth/useKeyboardBottomPadding';
import useAdminRefresh from '../hooks/useAdminRefresh';

const RECEIPT_FIELDS = [
  { key: 'shopName', label: 'Studio Name', placeholder: 'Fashion Hub & Dress Studio', required: true },
  { key: 'address', label: 'Shop Address', placeholder: 'Address printed on receipts', multiline: true },
  { key: 'gstNumber', label: 'GST Number', placeholder: 'Enter GSTIN' },
  { key: 'phone', label: 'Contact Phone', placeholder: 'Enter shop phone number', keyboardType: 'phone-pad' },
  { key: 'email', label: 'Contact Email', placeholder: 'Enter shop email', keyboardType: 'email-address' },
  { key: 'footerMessage', label: 'Receipt Footer Message', placeholder: 'Thank you for shopping with us', multiline: true },
];

function resolveLogoUri(value) {
  if (!value || typeof value !== 'string') return '';
  if (/^(https?:|data:)/i.test(value)) return value;
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}${value.startsWith('/') ? value : `/${value}`}`;
}

export default function ReceiptSettings({ onBack }) {
  const insets = useSafeAreaInsets();
  const keyboardBottomPadding = useKeyboardBottomPadding();
  const [settings, setSettings] = useState({ ...DEFAULT_RECEIPT_SETTINGS });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);
  const previewDate = useMemo(() => new Date().toLocaleDateString('en-IN'), []);
  const previewInvoiceNumber = useMemo(
    () => `BILL-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    [],
  );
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
      const data = await getReceiptSettings();
      if (mountedRef.current) {
        setSettings(data);
        setLogoLoadFailed(false);
        setError('');
      }
    } catch (requestError) {
      if (!mountedRef.current) return;
      console.error('Failed to load receipt settings:', requestError);
      const message = requestError?.message || 'Could not load receipt settings.';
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

  const logoUri = resolveLogoUri(settings.logoUrl);

  const updateField = (key, value) => {
    setSettings(current => ({ ...current, [key]: value }));
  };

  const chooseLogo = async () => {
    setUploading(true);
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        includeBase64: true,
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.8,
      });
      if (result.didCancel) return;
      if (result.errorCode) {
        throw new Error(result.errorMessage || 'Could not open photos. Please try again.');
      }

      const asset = result.assets?.[0];
      if (!asset?.base64) {
        throw new Error('Could not read the selected logo image.');
      }
      const type = String(asset.type || '').toLowerCase();
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(type)) {
        throw new Error('Choose a PNG, JPG, or WebP logo image.');
      }
      const approximateSize = asset.fileSize ?? Math.ceil(asset.base64.length * 0.75);
      if (approximateSize > 1024 * 1024) {
        throw new Error('Logo image must be 1 MB or smaller.');
      }

      updateField('logoUrl', `data:${type};base64,${asset.base64}`);
      setLogoLoadFailed(false);
      showToast({ type: 'success', title: 'Logo selected', message: 'Save receipt settings to apply it.' });
    } catch (pickerError) {
      showToast({
        type: 'error',
        title: 'Could not select logo',
        message: pickerError?.message || 'Please try again.',
      });
    } finally {
      setUploading(false);
    }
  };

  const saveSettings = async () => {
    if (saving || loading) return;
    const shopName = String(settings.shopName || '').trim();
    if (!shopName) {
      showToast({ type: 'error', title: 'Required field', message: 'Studio name is required.' });
      return;
    }
    setSaving(true);
    try {
      const saved = await saveReceiptSettings({
        ...settings,
        shopName,
        logoUrl: String(settings.logoUrl || '').trim(),
        address: String(settings.address || '').trim(),
        gstNumber: String(settings.gstNumber || '').trim(),
        phone: String(settings.phone || '').trim(),
        email: String(settings.email || '').trim(),
        footerMessage: String(settings.footerMessage || '').trim(),
      });
      setSettings(saved);
      showToast({ type: 'success', title: 'Settings saved', message: 'Receipt settings saved.' });
    } catch (requestError) {
      console.error('Failed to save receipt settings:', requestError);
      showToast({
        type: 'error',
        title: 'Save failed',
        message: requestError?.message || 'Could not save receipt settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const resetSettings = async () => {
    if (saving || loading) return;
    setSaving(true);
    try {
      const saved = await saveReceiptSettings({ ...DEFAULT_RECEIPT_SETTINGS });
      setSettings(saved);
      setLogoLoadFailed(false);
      showToast({ type: 'success', title: 'Defaults restored', message: 'Default receipt settings restored.' });
    } catch (requestError) {
      console.error('Failed to restore receipt settings:', requestError);
      showToast({
        type: 'error',
        title: 'Reset failed',
        message: requestError?.message || 'Could not restore receipt settings.',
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
        title="Receipt Settings"
        subtitle="Configure details shown on printed bills"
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
          <SettingsFormSkeleton variant="receipt" />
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
        ) : (
          <>
            <View className="gap-4 rounded-2xl border border-border bg-surface p-4">
              <View>
                <Text className="mb-2 text-xs font-bold text-text">Shop Logo</Text>
                <View className="flex-row flex-wrap items-center gap-3 rounded-xl border border-dashed border-border p-3">
                  <View className="h-20 w-24 items-center justify-center overflow-hidden rounded-lg bg-background">
                    {logoUri && !logoLoadFailed ? (
                      <Image
                        source={{ uri: logoUri }}
                        onError={() => setLogoLoadFailed(true)}
                        resizeMode="contain"
                        className="h-full w-full"
                        accessible
                        accessibilityLabel="Receipt logo preview"
                      />
                    ) : (
                      <ImageIcon color={colors.muted} size={28} />
                    )}
                  </View>
                  <View className="flex-1 flex-row flex-wrap gap-2">
                    <Pressable
                      accessibilityRole="button"
                      disabled={saving || uploading}
                      onPress={chooseLogo}
                      className="min-h-10 flex-row items-center justify-center rounded-lg bg-primary-dark px-3"
                    >
                      {uploading ? <ActivityIndicator color={colors.surface} size="small" /> : <UploadIcon color={colors.surface} size={15} />}
                      <Text className="ml-2 text-xs font-bold text-surface">{uploading ? 'Opening…' : 'Upload Logo'}</Text>
                    </Pressable>
                    {settings.logoUrl ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Remove receipt logo"
                        disabled={saving}
                        onPress={() => {
                          updateField('logoUrl', '');
                          setLogoLoadFailed(false);
                        }}
                        className="min-h-10 flex-row items-center justify-center rounded-lg border border-danger px-3"
                      >
                        <XIcon color={colors.danger} size={15} />
                        <Text className="ml-1.5 text-xs font-semibold text-danger">Remove</Text>
                      </Pressable>
                    ) : null}
                    <Text className="basis-full text-[10px] leading-4 text-muted">
                      PNG, JPG, or WebP · maximum 1 MB.
                    </Text>
                  </View>
                </View>
              </View>
              {RECEIPT_FIELDS.map(field => (
                <View key={field.key}>
                  <Text className="mb-1.5 text-xs font-bold text-text">
                    {field.label}{field.required ? ' *' : ''}
                  </Text>
                  <TextInput
                    accessibilityLabel={field.label}
                    value={String(settings[field.key] || '')}
                    onChangeText={value => updateField(field.key, value)}
                    placeholder={field.placeholder}
                    placeholderTextColor={colors.muted}
                    keyboardType={field.keyboardType || 'default'}
                    autoCapitalize={field.key === 'email' ? 'none' : 'sentences'}
                    multiline={Boolean(field.multiline)}
                    textAlignVertical={field.multiline ? 'top' : 'center'}
                    maxLength={field.key === 'shopName' ? 120 : 500}
                    editable={!saving}
                    className={`rounded-xl border border-border bg-background px-4 text-sm text-text ${
                      field.multiline ? 'min-h-20 py-3' : 'h-12'
                    }`}
                  />
                </View>
              ))}
              <View className="flex-row justify-end gap-2 border-t border-border pt-4">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Restore receipt defaults"
                  disabled={saving}
                  onPress={resetSettings}
                  className={`min-h-11 flex-row items-center justify-center rounded-xl border border-border px-3 ${saving ? 'opacity-50' : ''}`}
                >
                  <RefreshIcon color={colors.text} size={15} />
                  <Text className="ml-1.5 text-xs font-bold text-text">Restore Defaults</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save receipt settings"
                  disabled={saving}
                  onPress={saveSettings}
                  className={`min-h-11 flex-row items-center justify-center rounded-xl bg-primary-dark px-4 ${saving ? 'opacity-50' : ''}`}
                >
                  {saving ? <ActivityIndicator color={colors.surface} size="small" /> : null}
                  <Text className="ml-1.5 text-xs font-bold text-surface">{saving ? 'Saving…' : 'Save Settings'}</Text>
                </Pressable>
              </View>
            </View>

            <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
              <View>
                <Text className="text-base font-extrabold text-text">Receipt Preview</Text>
                <Text className="mt-1 text-xs leading-5 text-muted">
                  Preview updates as you edit. Example customer and amounts are for illustration.
                </Text>
              </View>
              <View className="items-center border-b border-border pb-4">
                {logoUri && !logoLoadFailed ? (
                  <Image source={{ uri: logoUri }} onError={() => setLogoLoadFailed(true)} resizeMode="contain" className="mb-2 h-16 w-20" />
                ) : null}
                <Text className="text-center text-lg font-extrabold text-primary-dark">{settings.shopName || 'Shop Name'}</Text>
                {settings.address ? <Text className="mt-1 text-center text-xs leading-4 text-text">{settings.address}</Text> : null}
                {settings.gstNumber ? <Text className="mt-1 text-xs text-text">GSTIN: {settings.gstNumber}</Text> : null}
                <Text className="mt-1 text-center text-[10px] text-muted">
                  {[settings.phone && `Phone: ${settings.phone}`, settings.email && `Email: ${settings.email}`].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <View className="flex-row justify-between border-b border-border py-3">
                <Text className="text-[10px] text-muted">Invoice No: {previewInvoiceNumber}</Text>
                <Text className="text-[10px] text-muted">{previewDate}</Text>
              </View>
              <View className="flex-row justify-between py-1">
                <Text className="text-xs text-text">Sample purchase</Text>
                <Text className="text-xs font-bold text-text">₹5,000.00</Text>
              </View>
              <View className="flex-row justify-between border-t border-border pt-2">
                <Text className="text-sm font-extrabold text-text">Total</Text>
                <Text className="text-sm font-extrabold text-primary">₹5,000.00</Text>
              </View>
              {settings.footerMessage ? (
                <Text className="border-t border-border pt-3 text-center text-xs font-semibold leading-5 text-text">
                  {settings.footerMessage}
                </Text>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
