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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ImagePageHeader from '../Commencomponents/ImagePageHeader';
import api from '../../api';
import { colors } from '../../theme/colors';
import { showToast } from '../../Users/Components/Toast';
import SettingsFormSkeleton from './SettingsFormSkeleton';
import useKeyboardBottomPadding from '../../Auth/useKeyboardBottomPadding';
import useAdminRefresh from '../hooks/useAdminRefresh';

function normalizeSections(sections) {
  if (!Array.isArray(sections)) {
    throw new TypeError('The home section response must be a list.');
  }
  return [...sections]
    .sort((first, second) => Number(first.position) - Number(second.position))
    .map((section, index) => ({
      ...section,
      position: index + 1,
      visible: Boolean(section.visible),
    }));
}

function buildOrderDrafts(sections) {
  return sections.reduce((drafts, section) => {
    drafts[section.id] = String(section.position);
    return drafts;
  }, {});
}

function reorderByDrafts(sections, orderDrafts) {
  return [...sections]
    .map(section => {
      const targetPosition = Number(orderDrafts[section.id]);
      const originalPosition = section.position;
      const changed = targetPosition !== originalPosition;
      const tieBreaker = !changed ? 0 : targetPosition > originalPosition ? 1 : -1;
      return { section, targetPosition, tieBreaker, originalPosition };
    })
    .sort((first, second) => {
      if (first.targetPosition !== second.targetPosition) {
        return first.targetPosition - second.targetPosition;
      }
      if (first.tieBreaker !== second.tieBreaker) {
        return first.tieBreaker - second.tieBreaker;
      }
      return first.originalPosition - second.originalPosition;
    })
    .map(({ section }, index) => ({
      ...section,
      position: index + 1,
    }));
}

export default function HomeSectionSettings({ onBack }) {
  const insets = useSafeAreaInsets();
  const keyboardBottomPadding = useKeyboardBottomPadding();
  const [sections, setSections] = useState([]);
  const [savedSections, setSavedSections] = useState([]);
  const [orderDrafts, setOrderDrafts] = useState({});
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

  const loadSections = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const { data } = await api.get('/home-section-settings');
      const normalized = normalizeSections(data);
      if (mountedRef.current) {
        setSections(normalized);
        setSavedSections(normalized);
        setOrderDrafts(buildOrderDrafts(normalized));
        setError('');
      }
    } catch (requestError) {
      if (!mountedRef.current) return;
      console.error('Failed to load home section settings:', requestError);
      const message = requestError?.message || 'Could not load home section settings.';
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
    loadSections();
  }, [loadSections, retryKey]);

  const refreshControl = useAdminRefresh(() => loadSections({ silent: true }));

  const hasOrderChanges = sections.some(
    section => String(orderDrafts[section.id] ?? section.position) !== String(section.position),
  );
  const hasVisibilityChanges =
    JSON.stringify(sections.map(({ id, visible }) => ({ id, visible }))) !==
    JSON.stringify(savedSections.map(({ id, visible }) => ({ id, visible })));
  const hasChanges = hasOrderChanges || hasVisibilityChanges;

  const setSectionOrderDraft = (id, value) => {
    const digitsOnly = value.replace(/[^0-9]/g, '');
    setOrderDrafts(current => ({
      ...current,
      [id]: digitsOnly,
    }));
  };

  const toggleVisibility = id => {
    setSections(current =>
      current.map(section =>
        section.id === id ? { ...section, visible: !section.visible } : section,
      ),
    );
  };

  const saveSettings = useCallback(async () => {
    if (!hasChanges || saving) return;

    const invalidSection = sections.find(section => {
      const rawValue = String(orderDrafts[section.id] ?? '').trim();
      const targetPosition = Number(rawValue);
      return (
        !rawValue ||
        !Number.isSafeInteger(targetPosition) ||
        targetPosition < 1 ||
        targetPosition > sections.length
      );
    });
    if (invalidSection) {
      showToast({
        type: 'error',
        title: 'Invalid order',
        message: `Enter an order between 1 and ${sections.length} for ${invalidSection.label || 'each section'}.`,
      });
      return;
    }

    setSaving(true);
    try {
      const payload = reorderByDrafts(sections, orderDrafts);
      const { data } = await api.put('/home-section-settings', { sections: payload });
      const normalized = normalizeSections(data);
      setSections(normalized);
      setSavedSections(normalized);
      setOrderDrafts(buildOrderDrafts(normalized));
      showToast({ type: 'success', title: 'Settings saved', message: 'Home page section settings updated.' });
    } catch (requestError) {
      console.error('Failed to save home section settings:', requestError);
      showToast({
        type: 'error',
        title: 'Save failed',
        message: requestError?.message || 'Could not save home section settings.',
      });
    } finally {
      setSaving(false);
    }
  }, [hasChanges, orderDrafts, saving, sections]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
    >
      <View className="flex-1 bg-background">
      <ImagePageHeader
        title="Home Page Sections"
        subtitle="Set section order and homepage visibility"
        backLabel="All Settings"
        onBack={onBack}
      />
      <ScrollView
        className="flex-1"
        refreshControl={refreshControl}
        contentContainerClassName="gap-3 px-4"
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom + 112, 128, keyboardBottomPadding),
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="rounded-2xl border border-border bg-surface p-4">
          <Text className="text-xs leading-5 text-muted">
            Change each section’s numeric order and choose whether it appears on the homepage.
          </Text>
          {loading ? (
            <SettingsFormSkeleton variant="home" />
          ) : error ? (
            <View className="mt-4 rounded-xl border border-danger/20 bg-danger/5 p-4">
              <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setRetryKey(current => current + 1)}
                className="mt-3 self-start rounded-lg bg-surface px-4 py-2"
              >
                <Text className="text-sm font-bold text-primary">Retry</Text>
              </Pressable>
            </View>
          ) : sections.length ? (
            <View className="mt-4 gap-3">
              <View className="flex-row items-center px-2">
                <Text className="flex-1 text-[10px] font-bold uppercase text-muted">Section</Text>
                <Text className="w-14 text-center text-[10px] font-bold uppercase text-muted">Order</Text>
                <Text className="w-20 text-center text-[10px] font-bold uppercase text-muted">Visible</Text>
              </View>
              {sections.map((section, index) => (
                <View
                  key={section.id}
                  className={`min-h-[74px] flex-row items-center rounded-xl border p-3 ${
                    section.visible ? 'border-border bg-surface' : 'border-border bg-background opacity-80'
                  }`}
                >
                  <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-primary">
                    <Text className="text-xs font-extrabold text-surface">{index + 1}</Text>
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} className="text-sm font-bold text-text">
                      {section.label || 'Homepage section'}
                    </Text>
                    <Text className="mt-1 text-[10px] text-muted">
                      {section.visible ? 'Shown on homepage' : 'Hidden from homepage'}
                    </Text>
                  </View>
                  <TextInput
                    accessibilityLabel={`Order for ${section.label}`}
                    value={String(orderDrafts[section.id] ?? section.position)}
                    onChangeText={value => setSectionOrderDraft(section.id, value)}
                    keyboardType="number-pad"
                    selectTextOnFocus
                    className="h-10 w-12 rounded-lg border border-border bg-background text-center text-sm font-bold text-primary"
                  />
                  <Pressable
                    accessibilityRole="switch"
                    accessibilityLabel={`${section.visible ? 'Hide' : 'Show'} ${section.label} on homepage`}
                    accessibilityState={{ checked: section.visible }}
                    onPress={() => toggleVisibility(section.id)}
                    className="ml-2 h-10 w-[68px] items-center justify-center rounded-lg"
                  >
                    <View className={`h-6 w-11 justify-center rounded-full px-0.5 ${section.visible ? 'bg-primary' : 'bg-border'}`}>
                      <View className={`h-5 w-5 rounded-full bg-surface ${section.visible ? 'self-end' : 'self-start'}`} />
                    </View>
                    <Text className="mt-0.5 text-[9px] font-bold text-muted">{section.visible ? 'Yes' : 'No'}</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <Text className="py-8 text-center text-sm text-muted">No homepage sections are configured.</Text>
          )}
          {!loading && !error ? (
            <View className="mt-5 flex-row justify-end border-t border-border pt-4">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Save home section settings"
                accessibilityState={{ disabled: !hasChanges || saving }}
                disabled={!hasChanges || saving}
                onPress={saveSettings}
                className={`min-h-11 flex-row items-center justify-center rounded-xl bg-primary px-5 ${!hasChanges || saving ? 'opacity-50' : 'active:opacity-80'}`}
              >
                {saving ? <ActivityIndicator color={colors.surface} size="small" /> : null}
                <Text className="ml-2 text-sm font-bold text-surface">
                  {saving ? 'Saving…' : 'Save Changes'}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
