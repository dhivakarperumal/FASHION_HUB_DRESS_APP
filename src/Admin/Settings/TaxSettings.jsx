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
import ImagePageHeader from '../Commencomponents/ImagePageHeader';
import api from '../../api';
import { colors } from '../../theme/colors';
import { showToast } from '../../Users/Components/Toast';
import SettingsFormSkeleton from './SettingsFormSkeleton';
import useAdminRefresh from '../hooks/useAdminRefresh';

function normalizeSettings(data) {
  const rate = Number(data?.rate);
  if (
    typeof data?.enabled !== 'boolean' ||
    !Number.isFinite(rate) ||
    rate < 0 ||
    rate > 100 ||
    !['Tax Exclusive', 'Tax Inclusive'].includes(data?.mode)
  ) {
    throw new Error('The tax settings response was invalid.');
  }
  return { enabled: data.enabled, rate, mode: data.mode };
}

export default function TaxSettings({ onBack }) {
  const insets = useSafeAreaInsets();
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
      const { data } = await api.get('/tax-settings');
      const normalized = normalizeSettings(data);
      if (mountedRef.current) {
        setSettings(normalized);
        setSavedSettings(normalized);
        setError('');
      }
    } catch (requestError) {
      if (!mountedRef.current) return;
      console.error('Failed to load tax settings:', requestError);
      const message = requestError?.message || 'Could not load tax settings.';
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

  const hasChanges = Boolean(
    settings &&
    savedSettings &&
    (
      settings.enabled !== savedSettings.enabled ||
      Number(settings.rate) !== savedSettings.rate ||
      settings.mode !== savedSettings.mode
    ),
  );

  const saveSettings = async () => {
    if (!settings || saving || !hasChanges) return;
    const rate = Number(settings.rate);
    if (
      String(settings.rate).trim() === '' ||
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > 100
    ) {
      showToast({ type: 'error', title: 'Invalid GST rate', message: 'GST rate must be between 0 and 100.' });
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/tax-settings', { ...settings, rate });
      const saved = normalizeSettings(data);
      setSettings(saved);
      setSavedSettings(saved);
      showToast({ type: 'success', title: 'Settings saved', message: 'Tax settings saved.' });
    } catch (requestError) {
      console.error('Failed to save tax settings:', requestError);
      showToast({
        type: 'error',
        title: 'Save failed',
        message: requestError?.message || 'Could not save tax settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1"
    >
      <View className="flex-1 bg-background">
      <ImagePageHeader
        title="Tax Settings"
        subtitle="Configure GST for checkout"
        backLabel="All Settings"
        onBack={onBack}
      />
      <ScrollView
        className="flex-1"
        refreshControl={refreshControl}
        contentContainerClassName="px-4"
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 112, 128) }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-5 rounded-2xl border border-border bg-surface p-4">
          <Text className="text-xs leading-5 text-muted">
            Choose whether GST is applied and how it is shown in checkout totals.
          </Text>
          {loading ? (
            <SettingsFormSkeleton variant="tax" />
          ) : error ? (
            <View className="rounded-xl border border-danger/20 bg-danger/5 p-4">
              <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setRetryKey(current => current + 1)}
                className="mt-3 self-start rounded-lg bg-surface px-4 py-2"
              >
                <Text className="text-sm font-bold text-primary">Retry</Text>
              </Pressable>
            </View>
          ) : settings ? (
            <>
              <View className="min-h-16 flex-row items-center justify-between rounded-xl border border-border px-4 py-3">
                <View className="mr-3 flex-1">
                  <Text className="text-sm font-bold text-text">Enable GST</Text>
                  <Text className="mt-1 text-xs leading-4 text-muted">
                    When disabled, no GST is added to the checkout estimate.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Enable GST"
                  value={settings.enabled}
                  onValueChange={enabled => setSettings(current => ({ ...current, enabled }))}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.surface}
                />
              </View>
              <View>
                <Text className="mb-2 text-xs font-bold text-text">GST rate (%)</Text>
                <TextInput
                  accessibilityLabel="GST rate"
                  value={String(settings.rate)}
                  onChangeText={rate => setSettings(current => ({ ...current, rate }))}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={colors.muted}
                  className="h-12 rounded-xl border border-border bg-background px-4 text-sm text-text"
                />
              </View>
              <View>
                <Text className="mb-2 text-xs font-bold text-text">Tax calculation mode</Text>
                <View className="gap-2">
                  {[
                    ['Tax Exclusive', 'Add GST to subtotal'],
                    ['Tax Inclusive', 'GST is included in subtotal'],
                  ].map(([mode, description]) => (
                    <Pressable
                      key={mode}
                      accessibilityRole="radio"
                      accessibilityLabel={mode}
                      accessibilityState={{ selected: settings.mode === mode }}
                      onPress={() => setSettings(current => ({ ...current, mode }))}
                      className={`min-h-14 flex-row items-center rounded-xl border px-3 ${
                        settings.mode === mode ? 'border-primary bg-primary/5' : 'border-border bg-surface'
                      }`}
                    >
                      <View className={`mr-3 h-5 w-5 items-center justify-center rounded-full border ${settings.mode === mode ? 'border-primary' : 'border-border'}`}>
                        {settings.mode === mode ? <View className="h-2.5 w-2.5 rounded-full bg-primary" /> : null}
                      </View>
                      <View>
                        <Text className="text-sm font-bold text-text">{mode}</Text>
                        <Text className="mt-0.5 text-xs text-muted">{description}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View className="flex-row justify-end gap-2 border-t border-border pt-4">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Discard tax settings"
                  disabled={!hasChanges || saving}
                  onPress={() => setSettings(savedSettings)}
                  className={`min-h-11 justify-center rounded-xl border border-border px-4 ${!hasChanges || saving ? 'opacity-50' : ''}`}
                >
                  <Text className="text-sm font-bold text-text">Discard</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save tax settings"
                  disabled={!hasChanges || saving}
                  onPress={saveSettings}
                  className={`min-h-11 flex-row items-center justify-center rounded-xl bg-primary px-4 ${!hasChanges || saving ? 'opacity-50' : ''}`}
                >
                  {saving ? <ActivityIndicator color={colors.surface} size="small" /> : null}
                  <Text className="ml-2 text-sm font-bold text-surface">
                    {saving ? 'Saving…' : 'Save Tax Settings'}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
