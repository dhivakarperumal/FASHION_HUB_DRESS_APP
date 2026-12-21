import React, { useEffect, useRef, useState } from 'react';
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
import EyeIcon from 'lucide-react-native/icons/eye';
import EyeOffIcon from 'lucide-react-native/icons/eye-off';
import LockKeyholeIcon from 'lucide-react-native/icons/lock-keyhole';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { setTokenCache } from '../api';
import { colors } from '../theme/colors';
import { showToast } from '../Users/Components/Toast';

const REMEMBERED_IDENTIFIER_KEY = 'fashionhub_remembered_identifier';

export default function Login({
  onLogin,
  onContinueAsGuest,
  storageError,
  onRegister,
  notice,
  initialIdentifier = '',
}) {
  const loginRequestInFlight = useRef(false);
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('error');

  useEffect(() => {
    if (notice) {
      setFeedback(notice);
      setFeedbackType('notice');
    }
  }, [notice]);

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(REMEMBERED_IDENTIFIER_KEY)
      .then((savedIdentifier) => {
        if (active && savedIdentifier) {
          if (!initialIdentifier) setIdentifier(savedIdentifier);
          setRememberMe(true);
        }
      })
      .catch((error) => {
        if (active) {
          setFeedback(error?.message || 'Could not load the saved sign-in details.');
          setFeedbackType('error');
        }
      });

    return () => {
      active = false;
    };
  }, [initialIdentifier]);

  const handleForgotPassword = () => {
    const message =
      'Contact Fashion Hub studio support or your administrator to reset your password.';
    setFeedback(message);
    setFeedbackType('notice');
    showToast({ type: 'info', title: 'Password reset', message });
  };

  const handleSubmit = async () => {
    if (loginRequestInFlight.current) return;

    const rawIdentifier = identifier.trim();
    const submittedForm = {
      identifier: rawIdentifier.includes('@') ? rawIdentifier.toLowerCase() : rawIdentifier,
      password,
    };

    if (!submittedForm.identifier || !submittedForm.password) {
      const message = 'Enter your email or mobile number and password to continue.';
      setFeedback(message);
      setFeedbackType('error');
      showToast({ type: 'error', title: 'Sign in required', message });
      return;
    }

    if (!onLogin) {
      const message = 'Sign-in is not connected to the app session.';
      setFeedback(message);
      setFeedbackType('error');
      showToast({ type: 'error', title: 'Sign in failed', message });
      return;
    }

    loginRequestInFlight.current = true;
    setIsSubmitting(true);
    setFeedback('');

    try {
      const { data } = await api.post('/auth/login', submittedForm);
      if (!data?.user || typeof data.token !== 'string' || !data.token) {
        throw new Error('The server returned an invalid sign-in response.');
      }

      await AsyncStorage.setMany({
        userToken: data.token,
        userData: JSON.stringify(data.user),
      });

      if (rememberMe) {
        await AsyncStorage.setItem(REMEMBERED_IDENTIFIER_KEY, submittedForm.identifier);
      } else {
        await AsyncStorage.removeItem(REMEMBERED_IDENTIFIER_KEY);
      }

      setTokenCache(data.token);
      await onLogin(data.user, data.token);
    } catch (error) {
      const message = error?.message || 'Unable to sign in. Please try again.';
      setFeedback(message);
      setFeedbackType('error');
      showToast({ type: 'error', title: 'Login failed', message });
    } finally {
      loginRequestInFlight.current = false;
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
          <View className="flex-1 items-center justify-center px-5 py-8">
            <View className="w-full max-w-[440px]">
              <View className="mb-7 items-center">
                <View className="h-[78px] w-[78px] overflow-hidden rounded-[24px] bg-surface shadow-lg">
                  <Image
                    source={require('../Images/logo.jpeg')}
                    className="h-full w-full"
                    resizeMode="cover"
                    accessible={false}
                  />
                </View>
                <Text className="mt-4 text-2xl font-extrabold text-primary">
                  Fashion Hub
                </Text>
                <Text className="mt-1 text-sm font-medium text-muted">
                  &amp; Dress Studio
                </Text>
              </View>

              <View className="rounded-[26px] border border-border bg-surface px-5 py-6 shadow-lg">
                <Text className="text-[25px] font-extrabold text-text">Welcome back</Text>
                <Text className="mt-1.5 text-sm leading-5 text-muted">
                  Sign in with your Fashion Hub account to continue.
                </Text>

                {storageError ? (
                  <View className="mt-5 rounded-xl border border-danger/20 bg-danger/5 px-3 py-2.5">
                    <Text accessibilityRole="alert" className="text-xs leading-5 text-danger">
                      {storageError}
                    </Text>
                  </View>
                ) : null}
                {feedback ? (
                  <View
                    className={`mt-4 rounded-xl border px-3 py-2.5 ${
                      feedbackType === 'error'
                        ? 'border-danger/20 bg-danger/5'
                        : 'border-secondary/20 bg-secondary/5'
                    }`}
                  >
                    <Text
                      accessibilityRole="alert"
                      className={`text-xs leading-5 ${
                        feedbackType === 'error' ? 'text-danger' : 'text-secondary'
                      }`}
                    >
                      {feedback}
                    </Text>
                  </View>
                ) : null}

                <View className="mt-6">
                  <Text className="mb-2 text-xs font-bold text-text">
                    Email or mobile number
                  </Text>
                  <View className="h-[52px] flex-row items-center rounded-xl border border-border bg-background px-3.5 focus-within:border-primary">
                    <UserRoundIcon color={colors.muted} size={18} strokeWidth={2} />
                    <TextInput
                      accessibilityLabel="Email or mobile number"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="username"
                      keyboardType="email-address"
                      placeholder="you@example.com or 9876543210"
                      placeholderTextColor={colors.muted}
                      returnKeyType="next"
                      value={identifier}
                      onChangeText={setIdentifier}
                      className="ml-3 h-full flex-1 text-sm font-medium text-text"
                    />
                  </View>
                </View>

                <View className="mt-5">
                  <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-xs font-bold text-text">Password</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={handleForgotPassword}
                      className="rounded-md py-1 active:opacity-70"
                    >
                      <Text className="text-xs font-semibold text-primary">
                        Forgot password?
                      </Text>
                    </Pressable>
                  </View>
                  <View className="h-[52px] flex-row items-center rounded-xl border border-border bg-background px-3.5 focus-within:border-primary">
                    <LockKeyholeIcon color={colors.muted} size={18} strokeWidth={2} />
                    <TextInput
                      accessibilityLabel="Password"
                      autoCapitalize="none"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      placeholderTextColor={colors.muted}
                      returnKeyType="done"
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={setPassword}
                      onSubmitEditing={handleSubmit}
                      className="ml-3 h-full flex-1 text-sm font-medium text-text"
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                      onPress={() => setShowPassword((visible) => !visible)}
                      hitSlop={8}
                      className="ml-2 h-9 w-9 items-center justify-center rounded-lg active:opacity-70"
                    >
                      {showPassword ? (
                        <EyeOffIcon color={colors.muted} size={18} strokeWidth={2} />
                      ) : (
                        <EyeIcon color={colors.muted} size={18} strokeWidth={2} />
                      )}
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: rememberMe }}
                  onPress={() => setRememberMe((remembered) => !remembered)}
                  className="mt-4 min-h-10 flex-row items-center self-start active:opacity-70"
                >
                  <View
                    className={`h-4 w-4 items-center justify-center rounded border ${
                      rememberMe ? 'border-primary bg-primary' : 'border-border bg-surface'
                    }`}
                  >
                    {rememberMe ? (
                      <Text className="text-[10px] font-bold leading-3 text-surface">✓</Text>
                    ) : null}
                  </View>
                  <Text className="ml-2.5 text-xs font-medium text-muted">
                    Remember my email or mobile
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sign in"
                  disabled={isSubmitting}
                  onPress={handleSubmit}
                  className={`mt-4 min-h-[50px] flex-row items-center justify-center rounded-xl bg-primary px-4 shadow-md active:opacity-80 ${
                    isSubmitting ? 'opacity-70' : ''
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <ActivityIndicator color={colors.surface} size="small" />
                      <Text className="ml-2 text-sm font-bold text-surface">Signing in...</Text>
                    </>
                  ) : (
                    <>
                      <Text className="text-sm font-bold tracking-wide text-surface">
                        Sign in
                      </Text>
                      <View className="ml-2">
                        <Text className="text-lg leading-5 text-surface">→</Text>
                      </View>
                    </>
                  )}
                </Pressable>
              </View>
              {onRegister ? (
                <View className="mt-5 flex-row items-center justify-center">
                  <Text className="text-xs text-muted">New to Fashion Hub?</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={onRegister}
                    className="ml-1.5 rounded-md py-1"
                  >
                    <Text className="text-xs font-bold text-primary">Create account</Text>
                  </Pressable>
                </View>
              ) : null}
              {onContinueAsGuest ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Continue as guest"
                  onPress={onContinueAsGuest}
                  className="mt-4 min-h-11 items-center justify-center rounded-xl border border-primary/30 bg-surface px-4 active:bg-primary/5"
                >
                  <Text className="text-sm font-bold text-primary">
                    Continue as guest
                  </Text>
                </Pressable>
              ) : null}
              <Text className="mt-5 text-center text-[11px] leading-4 text-muted">
                Secure sign-in for Fashion Hub customers and administrators.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}