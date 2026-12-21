import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import ArrowRightIcon from 'lucide-react-native/icons/arrow-right';
import EyeIcon from 'lucide-react-native/icons/eye';
import EyeOffIcon from 'lucide-react-native/icons/eye-off';
import LockKeyholeIcon from 'lucide-react-native/icons/lock-keyhole';
import MailIcon from 'lucide-react-native/icons/mail';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { setTokenCache } from '../api';
import Alert from '../Components/CustomAlert';
import AuthBrandHeader from './AuthBrandHeader';
import useKeyboardBottomPadding from './useKeyboardBottomPadding';

const REMEMBERED_IDENTIFIER_KEY = 'fashionhub_remembered_identifier';
const SERIF_FONT = Platform.select({ ios: 'Georgia', android: 'serif' });

function GoogleIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <Path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <Path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </Svg>
  );
}

function AppleIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        fill="#000000"
        d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"
      />
    </Svg>
  );
}

function GuestUserIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="fhGuestIconGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#9C27B0" />
          <Stop offset="100%" stopColor="#6A0DAD" />
        </LinearGradient>
      </Defs>
      <Circle cx="12" cy="7.6" r="4.1" fill="url(#fhGuestIconGrad)" />
      <Path
        fill="url(#fhGuestIconGrad)"
        d="M4.2 19.6c0-3.7 3.4-6.2 7.8-6.2s7.8 2.5 7.8 6.2c0 .8-.6 1.4-1.4 1.4H5.6c-.8 0-1.4-.6-1.4-1.4z"
      />
    </Svg>
  );
}

function CheckMarkIcon() {
  return (
    <Svg width={13} height={13} viewBox="0 0 14 14">
      <Path
        d="M2.5 7.4L5.6 10.4L11.5 3.6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function SocialCircleButton({ accessibilityLabel, onPress, children, gradientId }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.socialButton,
        pressed && styles.buttonPressed,
      ]}
    >
      <Svg
        width={52}
        height={52}
        viewBox="0 0 52 52"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={`${gradientId}Fill`} cx="40%" cy="30%" r="70%">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="75%" stopColor="#FCF8FD" />
            <Stop offset="100%" stopColor="#F3E7F5" />
          </RadialGradient>
          <LinearGradient id={`${gradientId}Rim`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#F7DC94" />
            <Stop offset="30%" stopColor="#C88E38" />
            <Stop offset="58%" stopColor="#FFF1C2" />
            <Stop offset="85%" stopColor="#B87E2B" />
            <Stop offset="100%" stopColor="#F4D380" />
          </LinearGradient>
        </Defs>
        <Circle
          cx="26"
          cy="26"
          r="24.2"
          fill={`url(#${gradientId}Fill)`}
          stroke={`url(#${gradientId}Rim)`}
          strokeWidth="1.6"
        />
      </Svg>
      {children}
    </Pressable>
  );
}

function IconBadge({ children, idSuffix }) {
  return (
    <View style={styles.fieldIconBadge}>
      <Svg
        width={42}
        height={42}
        viewBox="0 0 42 42"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id={`fhBadgeBg${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FAF0FD" stopOpacity="0.96" />
            <Stop offset="55%" stopColor="#F0DCF8" stopOpacity="0.92" />
            <Stop offset="100%" stopColor="#E4C6F0" stopOpacity="0.94" />
          </LinearGradient>
          <LinearGradient id={`fhBadgeRim${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <Stop offset="100%" stopColor="#CFA5DC" stopOpacity="0.65" />
          </LinearGradient>
        </Defs>
        <Rect
          x="0.8"
          y="0.8"
          width="40.4"
          height="40.4"
          rx="12"
          fill={`url(#fhBadgeBg${idSuffix})`}
          stroke={`url(#fhBadgeRim${idSuffix})`}
          strokeWidth="1.2"
        />
      </Svg>
      {children}
    </View>
  );
}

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
  const [focusedField, setFocusedField] = useState(null);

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

  const handleSocialPlaceholder = (provider) => {
    Alert.alert(
      `${provider} sign-in`,
      `${provider} sign-in is not available yet. Please sign in with your email or mobile number.`,
    );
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
    <SafeAreaView style={styles.safeArea}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 860"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="fhScreenBase" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFFBF9" />
            <Stop offset="45%" stopColor="#FDF3F9" />
            <Stop offset="100%" stopColor="#FAF0FA" />
          </LinearGradient>
          <RadialGradient id="fhGlowTopCenter" cx="50%" cy="14%" r="48%">
            <Stop offset="0%" stopColor="#F5DBF5" stopOpacity="0.55" />
            <Stop offset="55%" stopColor="#FCECF2" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="fhGlowLeft" cx="6%" cy="56%" r="52%">
            <Stop offset="0%" stopColor="#F2D7FA" stopOpacity="0.52" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="fhGlowRight" cx="95%" cy="62%" r="46%">
            <Stop offset="0%" stopColor="#FBE0EC" stopOpacity="0.48" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="fhGlowBottom" cx="25%" cy="94%" r="48%">
            <Stop offset="0%" stopColor="#EDD2F7" stopOpacity="0.48" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="860" fill="url(#fhScreenBase)" />
        <Rect x="0" y="0" width="400" height="860" fill="url(#fhGlowTopCenter)" />
        <Rect x="0" y="0" width="400" height="860" fill="url(#fhGlowLeft)" />
        <Rect x="0" y="0" width="400" height="860" fill="url(#fhGlowRight)" />
        <Rect x="0" y="0" width="400" height="860" fill="url(#fhGlowBottom)" />
      </Svg>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 12,
            paddingBottom: keyboardBottomPadding,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <AuthBrandHeader />

            <View style={styles.cardShadow}>
              <View style={styles.card}>
                <Svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 360 560"
                  preserveAspectRatio="none"
                  style={StyleSheet.absoluteFill}
                  pointerEvents="none"
                >
                  <Defs>
                    <LinearGradient id="fhCardFill" x1="0%" y1="0%" x2="100%" y2="100%">
                      <Stop offset="0%" stopColor="#FFFBFD" stopOpacity="0.95" />
                      <Stop offset="34%" stopColor="#F8ECFA" stopOpacity="0.90" />
                      <Stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.92" />
                      <Stop offset="100%" stopColor="#F4E5F9" stopOpacity="0.94" />
                    </LinearGradient>
                    <LinearGradient id="fhCardRay1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
                      <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
                    </LinearGradient>
                    <LinearGradient id="fhCardRay2" x1="100%" y1="0%" x2="0%" y2="100%">
                      <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
                      <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </LinearGradient>
                    <LinearGradient id="fhCardGoldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                      <Stop offset="0%" stopColor="#E6B861" />
                      <Stop offset="26%" stopColor="#FFF4C8" />
                      <Stop offset="52%" stopColor="#C88D38" />
                      <Stop offset="78%" stopColor="#FCE49E" />
                      <Stop offset="100%" stopColor="#B87A24" />
                    </LinearGradient>
                  </Defs>
                  <Rect x="1" y="1" width="358" height="558" rx="34" fill="url(#fhCardFill)" />
                  <Polygon points="210,0 320,0 90,560 0,560" fill="url(#fhCardRay1)" opacity="0.55" />
                  <Polygon points="315,0 360,0 360,120 190,560 135,560" fill="url(#fhCardRay2)" opacity="0.5" />
                  <Polygon points="12,0 95,0 0,210 0,90" fill="url(#fhCardRay1)" opacity="0.35" />
                  <Rect
                    x="1.2"
                    y="1.2"
                    width="357.6"
                    height="557.6"
                    rx="33.5"
                    fill="none"
                    stroke="url(#fhCardGoldBorder)"
                    strokeWidth="2.2"
                  />
                </Svg>

                <View style={styles.cardInner}>
                  <Text style={styles.welcomeTitle}>Welcome Back</Text>
                  <Text style={styles.welcomeSubtitle}>
                    Sign in with your Fashion Hub account to continue.
                  </Text>

                  <View style={styles.fieldGroup}>
                    <View style={styles.labelRow}>
                      <IconBadge idSuffix="Email">
                        <MailIcon color="#5A135E" size={20} strokeWidth={1.9} />
                      </IconBadge>
                      <Text style={styles.fieldLabel}>Email or Mobile Number</Text>
                    </View>
                    <View
                      style={[
                        styles.inputPill,
                        focusedField === 'identifier' && styles.inputPillFocused,
                      ]}
                    >
                      <TextInput
                        accessibilityLabel="Email or mobile number"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="username"
                        keyboardType="email-address"
                        placeholder="you@example.com or 9876543210"
                        placeholderTextColor="#6E6272"
                        returnKeyType="next"
                        value={identifier}
                        onChangeText={setIdentifier}
                        onFocus={() => setFocusedField('identifier')}
                        onBlur={() => setFocusedField(null)}
                        style={styles.textInput}
                      />
                    </View>
                  </View>

                  <View style={styles.fieldGroup}>
                    <View style={styles.labelRowBetween}>
                      <View style={styles.labelRowLeft}>
                        <IconBadge idSuffix="Lock">
                          <LockKeyholeIcon color="#5A135E" size={20} strokeWidth={1.9} />
                        </IconBadge>
                        <Text style={styles.fieldLabel}>Password</Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        onPress={handleForgotPassword}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.forgotButton,
                          pressed && styles.pressedFade,
                        ]}
                      >
                        <Text style={styles.forgotText}>Forgot Password?</Text>
                      </Pressable>
                    </View>
                    <View
                      style={[
                        styles.inputPill,
                        focusedField === 'password' && styles.inputPillFocused,
                      ]}
                    >
                      <TextInput
                        accessibilityLabel="Password"
                        autoCapitalize="none"
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        placeholderTextColor="#6E6272"
                        returnKeyType="done"
                        secureTextEntry={!showPassword}
                        value={password}
                        onChangeText={setPassword}
                        onFocus={() => setFocusedField('password')}
                        onBlur={() => setFocusedField(null)}
                        onSubmitEditing={handleSubmit}
                        style={styles.textInput}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                        onPress={() => setShowPassword((visible) => !visible)}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.eyeButton,
                          pressed && styles.pressedFade,
                        ]}
                      >
                        {showPassword ? (
                          <EyeIcon color="#470A4D" size={20} strokeWidth={2} />
                        ) : (
                          <EyeOffIcon color="#470A4D" size={20} strokeWidth={2} />
                        )}
                      </Pressable>
                    </View>
                  </View>

                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: rememberMe }}
                    onPress={() => setRememberMe((remembered) => !remembered)}
                    style={({ pressed }) => [
                      styles.rememberRow,
                      pressed && styles.pressedFade,
                    ]}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        rememberMe ? styles.checkboxChecked : styles.checkboxUnchecked,
                      ]}
                    >
                      {rememberMe ? <CheckMarkIcon /> : null}
                    </View>
                    <Text style={styles.rememberText}>Remember me</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Sign in"
                    disabled={isSubmitting}
                    onPress={handleSubmit}
                    style={({ pressed }) => [
                      styles.signInOuter,
                      isSubmitting && styles.signInDisabled,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <Svg
                      width="100%"
                      height="100%"
                      viewBox="0 0 320 56"
                      preserveAspectRatio="none"
                      style={StyleSheet.absoluteFill}
                      pointerEvents="none"
                    >
                      <Defs>
                        <LinearGradient id="fhSignInFill" x1="0%" y1="0%" x2="0%" y2="100%">
                          <Stop offset="0%" stopColor="#9E1172" />
                          <Stop offset="26%" stopColor="#770955" />
                          <Stop offset="65%" stopColor="#4F033B" />
                          <Stop offset="100%" stopColor="#32002D" />
                        </LinearGradient>
                        <RadialGradient id="fhSignInGlow" cx="22%" cy="18%" r="48%">
                          <Stop offset="0%" stopColor="#E146AA" stopOpacity="0.48" />
                          <Stop offset="100%" stopColor="#770955" stopOpacity="0" />
                        </RadialGradient>
                        <LinearGradient id="fhSignInGold" x1="0%" y1="0%" x2="100%" y2="100%">
                          <Stop offset="0%" stopColor="#FFF5C4" />
                          <Stop offset="24%" stopColor="#DCA242" />
                          <Stop offset="48%" stopColor="#FFF8D6" />
                          <Stop offset="76%" stopColor="#B67621" />
                          <Stop offset="100%" stopColor="#F5D37E" />
                        </LinearGradient>
                        <LinearGradient id="fhSignInSheen" x1="0%" y1="0%" x2="0%" y2="100%">
                          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
                          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                        </LinearGradient>
                        <RadialGradient id="fhSparkle" cx="50%" cy="50%" r="50%">
                          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                          <Stop offset="40%" stopColor="#FFE08C" stopOpacity="0.6" />
                          <Stop offset="100%" stopColor="#FFE08C" stopOpacity="0" />
                        </RadialGradient>
                      </Defs>
                      <Rect
                        x="2"
                        y="2"
                        width="316"
                        height="52"
                        rx="26"
                        fill="url(#fhSignInFill)"
                      />
                      <Rect
                        x="2"
                        y="2"
                        width="316"
                        height="52"
                        rx="26"
                        fill="url(#fhSignInGlow)"
                      />
                      <Rect
                        x="10"
                        y="4"
                        width="300"
                        height="16"
                        rx="8"
                        fill="url(#fhSignInSheen)"
                      />
                      <Rect
                        x="2"
                        y="2"
                        width="316"
                        height="52"
                        rx="26"
                        fill="none"
                        stroke="url(#fhSignInGold)"
                        strokeWidth="2.4"
                      />
                      <Ellipse cx="64" cy="3" rx="22" ry="3.5" fill="url(#fhSparkle)" />
                      <Ellipse cx="110" cy="53" rx="24" ry="3.5" fill="url(#fhSparkle)" />
                    </Svg>

                    {isSubmitting ? (
                      <View style={styles.signInContent}>
                        <ActivityIndicator color="#FFFFFF" size="small" />
                        <Text style={styles.signInTextLoading}>Signing in...</Text>
                      </View>
                    ) : (
                      <View style={styles.signInContent}>
                        <Text style={styles.signInText}>Sign In</Text>
                        <ArrowRightIcon
                          color="#FFFFFF"
                          size={20}
                          strokeWidth={2.2}
                          style={styles.signInArrow}
                        />
                      </View>
                    )}
                  </Pressable>

                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>or continue with</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <View style={styles.socialRow}>
                    <SocialCircleButton
                      accessibilityLabel="Continue with Google"
                      gradientId="fhGoogle"
                      onPress={() => handleSocialPlaceholder('Google')}
                    >
                      <GoogleIcon />
                    </SocialCircleButton>
                    <SocialCircleButton
                      accessibilityLabel="Continue with Apple"
                      gradientId="fhApple"
                      onPress={() => handleSocialPlaceholder('Apple')}
                    >
                      <AppleIcon />
                    </SocialCircleButton>
                    <SocialCircleButton
                      accessibilityLabel="Continue as guest"
                      gradientId="fhGuest"
                      onPress={
                        onContinueAsGuest || (() => handleSocialPlaceholder('Guest'))
                      }
                    >
                      <GuestUserIcon />
                    </SocialCircleButton>
                  </View>

                  {onRegister ? (
                    <View style={styles.registerRow}>
                      <Text style={styles.registerPrompt}>New to Fashion Hub?</Text>
                      <Pressable
                        accessibilityRole="button"
                        onPress={onRegister}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.registerLinkButton,
                          pressed && styles.pressedFade,
                        ]}
                      >
                        <Text style={styles.registerLinkText}>Create Account</Text>
                        <ArrowRightIcon
                          color="#4A054D"
                          size={16}
                          strokeWidth={2.4}
                          style={styles.registerArrow}
                        />
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFF9FB',
  },
  flex: {
    flex: 1,
  },
  container: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  cardShadow: {
    borderRadius: 34,
    backgroundColor: '#FCF6FD',
    shadowColor: '#8B4A96',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  card: {
    borderRadius: 34,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 250, 254, 0.72)',
  },
  cardInner: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 22,
  },
  welcomeTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 36,
    color: '#310035',
    letterSpacing: -0.2,
  },
  welcomeSubtitle: {
    marginTop: 4,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#2F2332',
    fontWeight: '400',
  },
  fieldGroup: {
    marginTop: 18,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  labelRowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  labelRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8D4D9A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
    zIndex: 3,
  },
  fieldLabel: {
    marginLeft: 10,
    marginBottom: 14,
    fontSize: 13,
    fontWeight: '700',
    color: '#3F1045',
  },
  forgotButton: {
    marginBottom: 14,
    paddingVertical: 2,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#691373',
  },
  inputPill: {
    marginTop: -20,
    height: 48,
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(138, 102, 148, 0.5)',
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
    paddingLeft: 52,
    paddingRight: 10,
  },
  inputPillFocused: {
    borderColor: '#7A1A78',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  textInput: {
    flex: 1,
    height: '100%',
    fontSize: 14.5,
    fontWeight: '500',
    color: '#310B36',
    paddingVertical: 0,
  },
  eyeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    marginLeft: 4,
  },
  rememberRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#691071',
    borderWidth: 1.5,
    borderColor: '#691071',
  },
  checkboxUnchecked: {
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1.5,
    borderColor: '#9A6EA3',
  },
  rememberText: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#6B1371',
  },
  signInOuter: {
    marginTop: 14,
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#5B064C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 14,
    elevation: 7,
  },
  signInDisabled: {
    opacity: 0.72,
  },
  signInContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  signInTextLoading: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  signInArrow: {
    marginLeft: 10,
  },
  dividerRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#CFA8D6',
  },
  dividerText: {
    marginHorizontal: 14,
    fontSize: 13.5,
    fontWeight: '500',
    color: '#3F1A45',
  },
  socialRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  socialButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5C94',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  registerRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerPrompt: {
    fontSize: 13.5,
    color: '#2D1B30',
    fontWeight: '400',
  },
  registerLinkButton: {
    marginLeft: 6,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  registerLinkText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#4A054D',
  },
  registerArrow: {
    marginLeft: 4,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  pressedFade: {
    opacity: 0.72,
  },
});
