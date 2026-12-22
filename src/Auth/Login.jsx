import React, { useCallback, useEffect, useRef, useState } from 'react';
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
    <Svg width={25} height={25} viewBox="0 0 24 24">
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

function GoogleCircleButton({ onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      onPress={onPress}
      style={({ pressed }) => [
        styles.socialButton,
        pressed && styles.buttonPressed,
      ]}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width={54} height={54} viewBox="0 0 54 54">
          <Defs>
            <RadialGradient id="fhGoogleFill" cx="38%" cy="28%" r="72%">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="76%" stopColor="#FCF8FD" />
              <Stop offset="100%" stopColor="#F1E4F4" />
            </RadialGradient>
            <LinearGradient id="fhGoogleRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#F8DE98" />
              <Stop offset="28%" stopColor="#C88E38" />
              <Stop offset="56%" stopColor="#FFF2C4" />
              <Stop offset="84%" stopColor="#B67A27" />
              <Stop offset="100%" stopColor="#F4D380" />
            </LinearGradient>
          </Defs>
          <Circle
            cx="27"
            cy="27"
            r="25.2"
            fill="url(#fhGoogleFill)"
            stroke="url(#fhGoogleRim)"
            strokeWidth="1.6"
          />
        </Svg>
      </View>
      <GoogleIcon />
    </Pressable>
  );
}

function IconBadge({ children, idSuffix }) {
  return (
    <View style={styles.fieldIconBadge}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width={42} height={42} viewBox="0 0 42 42">
          <Defs>
            <LinearGradient id={`fhBadgeBg${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <Stop offset="55%" stopColor="#F5E6F9" stopOpacity="0.92" />
              <Stop offset="100%" stopColor="#EAD3F2" stopOpacity="0.94" />
            </LinearGradient>
            <LinearGradient id={`fhBadgeRim${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <Stop offset="100%" stopColor="#D3AEDF" stopOpacity="0.72" />
            </LinearGradient>
          </Defs>
          <Rect
            x="0.75"
            y="0.75"
            width="40.5"
            height="40.5"
            rx="12"
            fill={`url(#fhBadgeBg${idSuffix})`}
            stroke={`url(#fhBadgeRim${idSuffix})`}
            strokeWidth="1.2"
          />
        </Svg>
      </View>
      {children}
    </View>
  );
}

export default function Login({
  onLogin,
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
  const [cardSize, setCardSize] = useState({ width: 0, height: 0 });
  const [signInSize, setSignInSize] = useState({ width: 0, height: 0 });

  const handleCardLayout = useCallback((event) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
          ? prev
          : { width, height },
      );
    }
  }, []);

  const handleSignInLayout = useCallback((event) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setSignInSize((prev) =>
        Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
          ? prev
          : { width, height },
      );
    }
  }, []);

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

  const handleGoogleSignIn = () => {
    Alert.alert(
      'Google sign-in',
      'Google sign-in is not available yet. Please sign in with your email or mobile number.',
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

  const cardW = cardSize.width;
  const cardH = cardSize.height;
  const hasCardSize = cardW > 0 && cardH > 0;

  const btnW = signInSize.width;
  const btnH = signInSize.height;
  const hasBtnSize = btnW > 0 && btnH > 0;
  const btnRadius = btnH / 2;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 860"
          preserveAspectRatio="xMidYMid slice"
        >
          <Defs>
            <LinearGradient id="fhScreenBase" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFBFA" />
              <Stop offset="45%" stopColor="#FDF2F8" />
              <Stop offset="100%" stopColor="#F9ECFA" />
            </LinearGradient>
            <RadialGradient id="fhGlowTopCenter" cx="50%" cy="13%" r="48%">
              <Stop offset="0%" stopColor="#F4D4F3" stopOpacity="0.58" />
              <Stop offset="55%" stopColor="#FDEBF2" stopOpacity="0.28" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="fhGlowLeft" cx="4%" cy="56%" r="54%">
              <Stop offset="0%" stopColor="#F0D0FA" stopOpacity="0.55" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="fhGlowRight" cx="96%" cy="62%" r="48%">
              <Stop offset="0%" stopColor="#FCDEEB" stopOpacity="0.5" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="fhGlowBottom" cx="22%" cy="95%" r="50%">
              <Stop offset="0%" stopColor="#E9C7F6" stopOpacity="0.52" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhScreenBase)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhGlowTopCenter)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhGlowLeft)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhGlowRight)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhGlowBottom)" />
        </Svg>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: keyboardBottomPadding },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <AuthBrandHeader />

            <View style={styles.cardShadow}>
              <View
                style={[styles.card, !hasCardSize && styles.cardFallbackBorder]}
                onLayout={handleCardLayout}
              >
                {hasCardSize ? (
                  <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Svg
                      width={cardW}
                      height={cardH}
                      viewBox={`0 0 ${cardW} ${cardH}`}
                    >
                      <Defs>
                        <LinearGradient id="fhCardFill" x1="0%" y1="0%" x2="100%" y2="100%">
                          <Stop offset="0%" stopColor="#FFFBFD" stopOpacity="0.96" />
                          <Stop offset="34%" stopColor="#F8EBFA" stopOpacity="0.91" />
                          <Stop offset="66%" stopColor="#FFFFFF" stopOpacity="0.93" />
                          <Stop offset="100%" stopColor="#F3E2F8" stopOpacity="0.95" />
                        </LinearGradient>
                        <LinearGradient id="fhCardRay1" x1="0%" y1="0%" x2="100%" y2="100%">
                          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
                          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
                        </LinearGradient>
                        <LinearGradient id="fhCardRay2" x1="100%" y1="0%" x2="0%" y2="100%">
                          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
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
                      <Rect
                        x="1"
                        y="1"
                        width={cardW - 2}
                        height={cardH - 2}
                        rx="33"
                        fill="url(#fhCardFill)"
                      />
                      <Polygon
                        points={`${cardW * 0.58},0 ${cardW * 0.89},0 ${cardW * 0.25},${cardH} 0,${cardH}`}
                        fill="url(#fhCardRay1)"
                        opacity="0.58"
                      />
                      <Polygon
                        points={`${cardW * 0.88},0 ${cardW},0 ${cardW},${cardH * 0.22} ${cardW * 0.53},${cardH} ${cardW * 0.38},${cardH}`}
                        fill="url(#fhCardRay2)"
                        opacity="0.5"
                      />
                      <Polygon
                        points={`${cardW * 0.03},0 ${cardW * 0.26},0 0,${cardH * 0.38} 0,${cardH * 0.16}`}
                        fill="url(#fhCardRay1)"
                        opacity="0.35"
                      />
                      <Rect
                        x="1.1"
                        y="1.1"
                        width={cardW - 2.2}
                        height={cardH - 2.2}
                        rx="32.9"
                        fill="none"
                        stroke="url(#fhCardGoldBorder)"
                        strokeWidth="2.1"
                      />
                    </Svg>
                  </View>
                ) : null}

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
                    onLayout={handleSignInLayout}
                    style={({ pressed }) => [
                      styles.signInOuter,
                      !hasBtnSize && styles.signInFallbackBorder,
                      isSubmitting && styles.signInDisabled,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    {hasBtnSize ? (
                      <View style={StyleSheet.absoluteFill} pointerEvents="none">
                        <Svg
                          width={btnW}
                          height={btnH}
                          viewBox={`0 0 ${btnW} ${btnH}`}
                        >
                          <Defs>
                            <LinearGradient id="fhSignInFill" x1="0%" y1="0%" x2="0%" y2="100%">
                              <Stop offset="0%" stopColor="#A21478" />
                              <Stop offset="28%" stopColor="#770955" />
                              <Stop offset="66%" stopColor="#4D0239" />
                              <Stop offset="100%" stopColor="#31002B" />
                            </LinearGradient>
                            <RadialGradient id="fhSignInGlow" cx="20%" cy="20%" r="50%">
                              <Stop offset="0%" stopColor="#E64AB0" stopOpacity="0.48" />
                              <Stop offset="100%" stopColor="#770955" stopOpacity="0" />
                            </RadialGradient>
                            <LinearGradient id="fhSignInGold" x1="0%" y1="0%" x2="100%" y2="100%">
                              <Stop offset="0%" stopColor="#FFF6CA" />
                              <Stop offset="24%" stopColor="#DCA242" />
                              <Stop offset="48%" stopColor="#FFF8D8" />
                              <Stop offset="76%" stopColor="#B67621" />
                              <Stop offset="100%" stopColor="#F5D37E" />
                            </LinearGradient>
                            <LinearGradient id="fhSignInSheen" x1="0%" y1="0%" x2="0%" y2="100%">
                              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
                              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                            </LinearGradient>
                            <RadialGradient id="fhSparkle" cx="50%" cy="50%" r="50%">
                              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                              <Stop offset="42%" stopColor="#FFE08C" stopOpacity="0.58" />
                              <Stop offset="100%" stopColor="#FFE08C" stopOpacity="0" />
                            </RadialGradient>
                          </Defs>
                          <Rect
                            x="1.2"
                            y="1.2"
                            width={btnW - 2.4}
                            height={btnH - 2.4}
                            rx={btnRadius - 1.2}
                            fill="url(#fhSignInFill)"
                          />
                          <Rect
                            x="1.2"
                            y="1.2"
                            width={btnW - 2.4}
                            height={btnH - 2.4}
                            rx={btnRadius - 1.2}
                            fill="url(#fhSignInGlow)"
                          />
                          <Rect
                            x={btnRadius * 0.45}
                            y="3.5"
                            width={btnW - btnRadius * 0.9}
                            height={btnH * 0.3}
                            rx={btnH * 0.15}
                            fill="url(#fhSignInSheen)"
                          />
                          <Rect
                            x="1.2"
                            y="1.2"
                            width={btnW - 2.4}
                            height={btnH - 2.4}
                            rx={btnRadius - 1.2}
                            fill="none"
                            stroke="url(#fhSignInGold)"
                            strokeWidth="2.3"
                          />
                          <Ellipse cx={btnW * 0.2} cy="2.2" rx="22" ry="3.2" fill="url(#fhSparkle)" />
                          <Ellipse cx={btnW * 0.34} cy={btnH - 2.2} rx="24" ry="3.2" fill="url(#fhSparkle)" />
                        </Svg>
                      </View>
                    ) : null}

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
                    <GoogleCircleButton onPress={handleGoogleSignIn} />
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
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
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
  cardFallbackBorder: {
    borderWidth: 1.5,
    borderColor: '#DCAA58',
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
    backgroundColor: '#F6EAF9',
    shadowColor: '#8D4D9A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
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
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    paddingLeft: 52,
    paddingRight: 10,
  },
  inputPillFocused: {
    borderColor: '#7A1A78',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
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
    width: '100%',
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#560542',
    shadowColor: '#5B064C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.36,
    shadowRadius: 14,
    elevation: 7,
  },
  signInFallbackBorder: {
    borderWidth: 2,
    borderColor: '#C9A45C',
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
  },
  socialButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#8B5C94',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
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
