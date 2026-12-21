import React, { useEffect, useRef, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import EyeIcon from 'lucide-react-native/icons/eye';
import EyeOffIcon from 'lucide-react-native/icons/eye-off';
import LockKeyholeIcon from 'lucide-react-native/icons/lock-keyhole';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { setTokenCache } from '../api';
import { colors } from '../theme/colors';
import Alert from '../Components/CustomAlert';
import AuthBrandHeader from './AuthBrandHeader';
import useKeyboardBottomPadding from './useKeyboardBottomPadding';

const REMEMBERED_IDENTIFIER_KEY = 'fashionhub_remembered_identifier';

export default function Login({
  onLogin,
  onContinueAsGuest,
  storageError,
  onRegister,
  notice,
  initialIdentifier = '',
}) {
  const keyboardBottomPadding = useKeyboardBottomPadding();
  const loginRequestInFlight = useRef(false);
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (notice) {
      Alert.alert('Account created', notice);
    }
  }, [notice]);

  useEffect(() => {
    if (storageError) {
      Alert.alert('Sign-in issue', storageError);
    }
  }, [storageError]);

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
          Alert.alert(
            'Could not load saved sign-in details',
            error?.message || 'Please try again.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [initialIdentifier]);

  const handleForgotPassword = () => {
    const message =
      'Contact Fashion Hub studio support or your administrator to reset your password.';
    Alert.alert('Password reset', message);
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
      Alert.alert('Sign in required', message);
      return;
    }

    if (!onLogin) {
      const message = 'Sign-in is not connected to the app session.';
      Alert.alert('Sign in failed', message);
      return;
    }

    loginRequestInFlight.current = true;
    setIsSubmitting(true);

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
      Alert.alert('Login failed', message);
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
          contentContainerClassName="px-5 py-6"
          contentContainerStyle={{ paddingBottom: keyboardBottomPadding }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-[440px] self-center">
            <AuthBrandHeader />
            <View className="rounded-[30px] border-2 border-secondary p-1 shadow-lg">
              <View className="rounded-[26px] border border-primary/20 bg-surface px-5 py-6">
                <Text className="text-[25px] font-extrabold text-text">Welcome back</Text>
                <Text className="mt-1.5 text-sm leading-5 text-muted">
                  Sign in with your Fashion Hub account to continue.
                </Text>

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
                  className={`mt-4 min-h-[50px] flex-row items-center justify-center rounded-[26px] border border-secondary bg-primary-dark px-4 shadow-md active:opacity-80 ${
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

                {onContinueAsGuest ? (
                  <>
                    <View className="mt-5 flex-row items-center">
                      <View className="h-px flex-1 bg-border" />
                      <Text className="mx-3 text-[10px] font-bold text-muted">
                        OR CONTINUE WITH
                      </Text>
                      <View className="h-px flex-1 bg-border" />
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Continue as guest"
                      onPress={onContinueAsGuest}
                      className="mt-3 min-h-11 flex-row items-center justify-center rounded-xl border border-primary/30 bg-background px-4 active:bg-primary/5"
                    >
                      <UserRoundIcon color={colors.primary} size={17} />
                      <Text className="ml-2 text-sm font-bold text-primary">
                        Continue as guest
                      </Text>
                    </Pressable>
                  </>
                ) : null}

                {onRegister ? (
                  <View className="mt-5 flex-row items-center justify-center">
                    <Text className="text-xs text-muted">New to Fashion Hub?</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={onRegister}
                      className="ml-1.5 rounded-md py-1"
                    >
                      <Text className="text-xs font-bold text-primary">
                        Create account
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}