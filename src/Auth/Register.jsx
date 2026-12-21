import React, { useRef, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import ArrowRightIcon from 'lucide-react-native/icons/arrow-right';
import EyeIcon from 'lucide-react-native/icons/eye';
import EyeOffIcon from 'lucide-react-native/icons/eye-off';
import LockKeyholeIcon from 'lucide-react-native/icons/lock-keyhole';
import MailIcon from 'lucide-react-native/icons/mail';
import PhoneIcon from 'lucide-react-native/icons/phone';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import api from '../api';
import { colors } from '../theme/colors';
import { showToast } from '../Users/Components/Toast';

const INPUT_CLASS = 'ml-3 h-full min-w-0 flex-1 text-sm font-medium text-text';

export default function Register({ onBackToLogin, onRegistered }) {
  const requestInFlight = useRef(false);
  const [form, setForm] = useState({
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const updateField = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
    setFeedback('');
  };

  const validateForm = () => {
    const username = form.username.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (username.length < 2 || username.length > 100) {
      return 'Enter your name using 2 to 100 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return 'Enter a valid email address.';
    }
    if (phone.length < 6 || phone.length > 32) {
      return 'Enter a valid phone number.';
    }
    if (form.password.length < 8 || form.password.length > 72) {
      return 'Password must be between 8 and 72 characters.';
    }
    if (form.password !== form.confirmPassword) {
      return 'Passwords do not match.';
    }
    return '';
  };

  const submitRegistration = async () => {
    if (requestInFlight.current) return;
    const validationError = validateForm();
    if (validationError) {
      setFeedback(validationError);
      showToast({ type: 'error', title: 'Check details', message: validationError });
      return;
    }

    requestInFlight.current = true;
    setIsSubmitting(true);
    setFeedback('');
    const identifier = form.email.trim().toLowerCase();
    try {
      const { data } = await api.post('/auth/register', {
        username: form.username.trim(),
        email: identifier,
        phone: form.phone.trim(),
        status: 'Active',
        password: form.password,
      });
      if (typeof data?.message !== 'string' || !data.message.trim()) {
        throw new TypeError('The registration response was invalid.');
      }
      onRegistered?.(identifier);
    } catch (error) {
      const message = error?.message || 'Registration failed. Please try again.';
      setFeedback(message);
      showToast({ type: 'error', title: 'Registration failed', message });
    } finally {
      requestInFlight.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="flex-grow"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-1 items-center justify-center px-5 py-7">
            <View className="w-full max-w-[440px]">
              <View className="mb-6 items-center">
                <View className="h-[72px] w-[72px] overflow-hidden rounded-[22px] bg-surface shadow-lg">
                  <Image
                    source={require('../Images/logo.jpeg')}
                    className="h-full w-full"
                    resizeMode="cover"
                    accessible={false}
                  />
                </View>
                <Text className="mt-3 text-2xl font-extrabold text-primary">
                  Fashion Hub
                </Text>
                <Text className="mt-1 text-sm font-medium text-muted">
                  &amp; Dress Studio
                </Text>
              </View>

              <View className="rounded-[26px] border border-border bg-surface px-5 py-6 shadow-lg">
                <Text className="text-[25px] font-extrabold text-text">
                  Create your account
                </Text>
                <Text className="mt-1.5 text-sm leading-5 text-muted">
                  Join Fashion Hub for curated styles and seamless orders.
                </Text>

                {feedback ? (
                  <View className="mt-4 rounded-xl border border-danger/20 bg-danger/5 px-3 py-2.5">
                    <Text
                      accessibilityRole="alert"
                      accessibilityLabel={feedback}
                      className="text-xs leading-5 text-danger"
                    >
                      {feedback}
                    </Text>
                  </View>
                ) : null}

                <View className="mt-5 gap-4">
                  <RegisterField
                    label="Full name"
                    value={form.username}
                    onChangeText={value => updateField('username', value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    icon={UserRoundIcon}
                    maxLength={100}
                  />
                  <RegisterField
                    label="Email address"
                    value={form.email}
                    onChangeText={value => updateField('email', value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    icon={MailIcon}
                    maxLength={254}
                  />
                  <RegisterField
                    label="Mobile number"
                    value={form.phone}
                    onChangeText={value => updateField('phone', value)}
                    placeholder="Enter your phone number"
                    autoComplete="tel"
                    keyboardType="phone-pad"
                    icon={PhoneIcon}
                    maxLength={32}
                  />
                  <PasswordField
                    label="Password"
                    value={form.password}
                    onChangeText={value => updateField('password', value)}
                    visible={showPassword}
                    onToggle={() => setShowPassword(value => !value)}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  />
                  <PasswordField
                    label="Confirm password"
                    value={form.confirmPassword}
                    onChangeText={value => updateField('confirmPassword', value)}
                    visible={showConfirmPassword}
                    onToggle={() => setShowConfirmPassword(value => !value)}
                    accessibilityLabel={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                  />
                </View>

                <Text className="mt-3 text-[10px] leading-4 text-muted">
                  Use at least 8 characters. Your password is stored securely.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Create account"
                  accessibilityState={{ disabled: isSubmitting }}
                  disabled={isSubmitting}
                  onPress={submitRegistration}
                  className={`mt-5 min-h-[50px] flex-row items-center justify-center rounded-xl bg-primary px-4 shadow-md ${
                    isSubmitting ? 'opacity-70' : ''
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <ActivityIndicator color={colors.surface} size="small" />
                      <Text className="ml-2 text-sm font-bold text-surface">
                        Creating account...
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text className="text-sm font-bold tracking-wide text-surface">
                        Create account
                      </Text>
                      <View className="ml-2">
                        <ArrowRightIcon color={colors.surface} size={17} />
                      </View>
                    </>
                  )}
                </Pressable>
              </View>

              <View className="mt-5 flex-row items-center justify-center">
                <Text className="text-xs text-muted">
                  Already have an account?
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={onBackToLogin}
                  className="ml-1.5 rounded-md py-1"
                >
                  <Text className="text-xs font-bold text-primary">Sign in</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RegisterField({
  label,
  value,
  onChangeText,
  placeholder,
  autoComplete,
  keyboardType = 'default',
  autoCapitalize = 'words',
  icon: Icon,
  maxLength,
}) {
  return (
    <View>
      <Text className="mb-2 text-xs font-bold text-text">{label}</Text>
      <View className="h-[52px] flex-row items-center rounded-xl border border-border bg-background px-3.5 focus-within:border-primary">
        <Icon color={colors.muted} size={17} strokeWidth={2} />
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          keyboardType={keyboardType}
          maxLength={maxLength}
          className={INPUT_CLASS}
        />
      </View>
    </View>
  );
}

function PasswordField({
  label,
  value,
  onChangeText,
  visible,
  onToggle,
  accessibilityLabel,
}) {
  return (
    <View>
      <Text className="mb-2 text-xs font-bold text-text">{label}</Text>
      <View className="h-[52px] flex-row items-center rounded-xl border border-border bg-background px-3.5 focus-within:border-primary">
        <LockKeyholeIcon color={colors.muted} size={17} strokeWidth={2} />
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={label}
          placeholderTextColor={colors.muted}
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!visible}
          maxLength={72}
          className={INPUT_CLASS}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          onPress={onToggle}
          hitSlop={8}
          className="ml-1 h-9 w-9 items-center justify-center rounded-lg"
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
}