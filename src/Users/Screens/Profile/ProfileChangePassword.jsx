import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import CheckIcon from 'lucide-react-native/icons/check';
import EyeIcon from 'lucide-react-native/icons/eye';
import EyeOffIcon from 'lucide-react-native/icons/eye-off';
import api from '../../../api';
import { colors } from '../../../theme/colors';
import { showToast } from '../../Components/Toast';

const PASSWORD_FIELDS = [
  ['current', 'Current password', 'current-password'],
  ['next', 'New password', 'new-password'],
  ['confirm', 'Confirm new password', 'new-password'],
];

export default function ProfileChangePassword() {
  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [visibleFields, setVisibleFields] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const updatePassword = async () => {
    if (!passwords.current) {
      const text = 'Enter your current password.';
      setFeedback({ type: 'error', text });
      showToast({ type: 'error', title: 'Check password', message: text });
      return;
    }
    if (passwords.next.length < 8) {
      const text = 'Your new password must be at least 8 characters.';
      setFeedback({ type: 'error', text });
      showToast({ type: 'error', title: 'Check password', message: text });
      return;
    }
    if (passwords.next !== passwords.confirm) {
      const text = 'The new passwords do not match.';
      setFeedback({ type: 'error', text });
      showToast({ type: 'error', title: 'Check password', message: text });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await api.put('/auth/me/password', {
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
      setPasswords({ current: '', next: '', confirm: '' });
      setVisibleFields({});
      const text = 'Password updated successfully.';
      setFeedback({ type: 'success', text });
      showToast({ type: 'success', title: 'Password changed', message: text });
    } catch (error) {
      const text = error?.message || 'Unable to update your password.';
      setFeedback({ type: 'error', text });
      showToast({ type: 'error', title: 'Password update failed', message: text });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="p-4">
      <View className="mt-5 gap-4">
        {PASSWORD_FIELDS.map(([field, label, autoComplete]) => {
          const visible = Boolean(visibleFields[field]);
          return (
            <View key={field}>
              <Text className="text-xs font-bold text-primary-dark">{label}</Text>
              <View className="mt-1 min-h-11 flex-row items-center rounded-xl border border-border bg-surface pr-2">
                <TextInput
                  accessibilityLabel={label}
                  value={passwords[field]}
                  onChangeText={value => {
                    setPasswords(current => ({ ...current, [field]: value }));
                    setFeedback(null);
                  }}
                  placeholder={label}
                  placeholderTextColor={colors.muted}
                  autoComplete={autoComplete}
                  secureTextEntry={!visible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  className="min-w-0 flex-1 px-3 text-sm text-text"
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
                  onPress={() =>
                    setVisibleFields(current => ({
                      ...current,
                      [field]: !current[field],
                    }))
                  }
                  className="h-9 w-9 items-center justify-center rounded-full"
                >
                  {visible ? (
                    <EyeOffIcon color={colors.muted} size={17} />
                  ) : (
                    <EyeIcon color={colors.muted} size={17} />
                  )}
                </Pressable>
              </View>
            </View>
          );
        })}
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
        onPress={updatePassword}
        className="mt-5 min-h-12 flex-row items-center justify-center rounded-xl bg-primary px-4"
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <CheckIcon color="#FFFFFF" size={17} />
        )}
        <Text className="ml-2 text-sm font-bold text-surface">
          {saving ? 'Updating...' : 'Update password'}
        </Text>
      </Pressable>
    </View>
  );
}
