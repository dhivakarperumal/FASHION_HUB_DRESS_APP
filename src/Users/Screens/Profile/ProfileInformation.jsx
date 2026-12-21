import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import CheckIcon from 'lucide-react-native/icons/check';
import { colors } from '../../../theme/colors';
import api from '../../../api';
import { showToast } from '../../Components/Toast';

const FIELD_CLASS =
  'mt-1 min-h-11 rounded-xl border border-secondary bg-[#FFF9F0] px-3 text-sm text-text';

export default function ProfileInformation({ profile, onProfileChange }) {
  const [form, setForm] = useState({
    name: profile.name || '',
    email: profile.email || '',
    phone: profile.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setForm({
      name: profile.name || '',
      email: profile.email || '',
      phone: profile.phone || '',
    });
  }, [profile.email, profile.name, profile.phone]);

  const updateField = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
    setFeedback(null);
  };

  const saveProfile = async () => {
    if (form.name.trim().length < 2) {
      const text = 'Enter your full name.';
      setFeedback({ type: 'error', text });
      showToast({ type: 'error', title: 'Check profile', message: text });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      const text = 'Enter a valid email address.';
      setFeedback({ type: 'error', text });
      showToast({ type: 'error', title: 'Check profile', message: text });
      return;
    }
    if (
      form.phone.trim() &&
      (form.phone.trim().length < 6 || form.phone.trim().length > 32)
    ) {
      const text = 'Enter a valid phone number.';
      setFeedback({ type: 'error', text });
      showToast({ type: 'error', title: 'Check profile', message: text });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const { data } = await api.put('/auth/me', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: profile.address || '',
      });
      if (!data?.user || typeof data.user !== 'object') {
        throw new TypeError('The profile response was invalid.');
      }
      setForm({
        name: data.user.name || '',
        email: data.user.email || '',
        phone: data.user.phone || '',
      });
      await onProfileChange?.(data.user);
      const text = 'Profile information saved.';
      setFeedback({ type: 'success', text });
      showToast({ type: 'success', title: 'Profile updated', message: text });
    } catch (error) {
      const text =
        error?.message ||
        'Profile was updated, but this device could not save the latest account details.';
      setFeedback({ type: 'error', text });
      showToast({ type: 'error', title: 'Profile update failed', message: text });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="bg-[#FFFCF5] p-4">
      <View className="mt-5 gap-4">
        <ProfileField
          label="Full name"
          value={form.name}
          onChangeText={value => updateField('name', value)}
          placeholder="Your full name"
          autoComplete="name"
          autoCapitalize="words"
        />
        <ProfileField
          label="Email address"
          value={form.email}
          onChangeText={value => updateField('email', value)}
          placeholder="you@example.com"
          autoComplete="email"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <ProfileField
          label="Phone number"
          value={form.phone}
          onChangeText={value => updateField('phone', value)}
          placeholder="Your phone number"
          autoComplete="tel"
          keyboardType="phone-pad"
        />
        <View>
          <Text className="text-xs font-bold text-primary-dark">Username</Text>
          <View className={`${FIELD_CLASS} justify-center`}>
            <Text className="text-sm text-muted">
              {profile.username || 'Not set'}
            </Text>
          </View>
          <Text className="mt-1 text-[10px] text-muted">
            Your username cannot be changed here.
          </Text>
        </View>
      </View>

      {feedback ? (
        <Text
          accessibilityRole={feedback.type === 'error' ? 'alert' : 'text'}
          className={`mt-4 rounded-lg px-3 py-2 text-xs ${
            feedback.type === 'error'
              ? 'bg-danger/5 text-danger'
              : 'bg-success/5 text-success'
          }`}
        >
          {feedback.text}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: saving }}
        disabled={saving}
        onPress={saveProfile}
        className="mt-5 min-h-12 flex-row items-center justify-center rounded-xl border border-secondary bg-primary-dark px-4 shadow-sm"
      >
        {saving ? (
          <>
            <ActivityIndicator color="#FFFFFF" size="small" />
            <Text className="ml-2 text-sm font-bold text-surface">
              Saving...
            </Text>
          </>
        ) : (
          <>
            <CheckIcon color="#FFFFFF" size={17} />
            <Text className="ml-2 text-sm font-bold text-surface">
              Save changes
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

function ProfileField({
  label,
  value,
  onChangeText,
  placeholder,
  autoComplete,
  autoCapitalize = 'sentences',
  keyboardType = 'default',
}) {
  return (
    <View>
      <Text className="text-xs font-bold text-primary-dark">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        className={FIELD_CLASS}
      />
    </View>
  );
}
