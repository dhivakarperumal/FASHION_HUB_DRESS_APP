import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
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
import PhoneIcon from 'lucide-react-native/icons/phone';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import api from '../api';
import Alert from '../Components/CustomAlert';
import AuthBrandHeader from './AuthBrandHeader';
import useKeyboardBottomPadding from './useKeyboardBottomPadding';

function IconBadge({ children, idSuffix }) {
  return (
    <View style={styles.fieldIconBadge}>
      <View style={styles.badgeSvgWrap} pointerEvents="none">
        <Svg width={38} height={38} viewBox="0 0 38 38">
          <Defs>
            <LinearGradient id={`fhRegBadgeBg${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <Stop offset="55%" stopColor="#F5E6F9" stopOpacity="0.94" />
              <Stop offset="100%" stopColor="#E8D0F1" stopOpacity="0.96" />
            </LinearGradient>
            <LinearGradient id={`fhRegBadgeRim${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <Stop offset="100%" stopColor="#D2ACE0" stopOpacity="0.72" />
            </LinearGradient>
          </Defs>
          <Rect
            x="0.7"
            y="0.7"
            width="36.6"
            height="36.6"
            rx="18.3"
            fill={`url(#fhRegBadgeBg${idSuffix})`}
            stroke={`url(#fhRegBadgeRim${idSuffix})`}
            strokeWidth="1.1"
          />
        </Svg>
      </View>
      <View style={styles.badgeIconCenter} pointerEvents="none">
        {children}
      </View>
    </View>
  );
}

export default function Register({ onBackToLogin, onRegistered }) {
  const keyboardBottomPadding = useKeyboardBottomPadding();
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
  const [focusedField, setFocusedField] = useState(null);
  const [submitPressed, setSubmitPressed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cardSize, setCardSize] = useState({ width: 0, height: 0 });
  const [submitSize, setSubmitSize] = useState({ width: 0, height: 0 });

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

  const handleSubmitLayout = useCallback((event) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setSubmitSize((prev) =>
        Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
          ? prev
          : { width, height },
      );
    }
  }, []);

  const updateField = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
  };

  const refreshRegistration = async () => {
    if (isSubmitting || refreshing) return;
    setRefreshing(true);
    setForm({
      username: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    });
    setShowPassword(false);
    setShowConfirmPassword(false);
    setFocusedField(null);
    await Promise.resolve();
    setRefreshing(false);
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
      Alert.alert('Check details', validationError);
      return;
    }

    requestInFlight.current = true;
    setIsSubmitting(true);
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
      Alert.alert('Registration failed', message);
    } finally {
      requestInFlight.current = false;
      setIsSubmitting(false);
    }
  };

  const cardW = cardSize.width;
  const cardH = cardSize.height;
  const hasCardSize = cardW > 0 && cardH > 0;

  const btnW = submitSize.width;
  const btnH = submitSize.height;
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
            <LinearGradient id="fhRegScreenBase" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFBFA" />
              <Stop offset="45%" stopColor="#FDF2F8" />
              <Stop offset="100%" stopColor="#F9ECFA" />
            </LinearGradient>
            <RadialGradient id="fhRegGlowTopCenter" cx="50%" cy="13%" r="48%">
              <Stop offset="0%" stopColor="#F4D4F3" stopOpacity="0.58" />
              <Stop offset="55%" stopColor="#FDEBF2" stopOpacity="0.28" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="fhRegGlowLeft" cx="4%" cy="56%" r="54%">
              <Stop offset="0%" stopColor="#F0D0FA" stopOpacity="0.55" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="fhRegGlowRight" cx="96%" cy="62%" r="48%">
              <Stop offset="0%" stopColor="#FCDEEB" stopOpacity="0.5" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="fhRegGlowBottom" cx="22%" cy="95%" r="50%">
              <Stop offset="0%" stopColor="#E9C7F6" stopOpacity="0.52" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhRegScreenBase)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhRegGlowTopCenter)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhRegGlowLeft)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhRegGlowRight)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhRegGlowBottom)" />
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
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refreshRegistration}
              enabled={!isSubmitting}
            />
          }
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
                        <LinearGradient id="fhRegCardFill" x1="0%" y1="0%" x2="100%" y2="100%">
                          <Stop offset="0%" stopColor="#FFFBFD" stopOpacity="0.96" />
                          <Stop offset="34%" stopColor="#F8EBFA" stopOpacity="0.91" />
                          <Stop offset="66%" stopColor="#FFFFFF" stopOpacity="0.93" />
                          <Stop offset="100%" stopColor="#F3E2F8" stopOpacity="0.95" />
                        </LinearGradient>
                        <LinearGradient id="fhRegCardRay1" x1="0%" y1="0%" x2="100%" y2="100%">
                          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
                          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
                        </LinearGradient>
                        <LinearGradient id="fhRegCardRay2" x1="100%" y1="0%" x2="0%" y2="100%">
                          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
                          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                        </LinearGradient>
                        <LinearGradient id="fhRegCardGoldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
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
                        fill="url(#fhRegCardFill)"
                      />
                      <Polygon
                        points={`${cardW * 0.58},0 ${cardW * 0.89},0 ${cardW * 0.25},${cardH} 0,${cardH}`}
                        fill="url(#fhRegCardRay1)"
                        opacity="0.58"
                      />
                      <Polygon
                        points={`${cardW * 0.88},0 ${cardW},0 ${cardW},${cardH * 0.22} ${cardW * 0.53},${cardH} ${cardW * 0.38},${cardH}`}
                        fill="url(#fhRegCardRay2)"
                        opacity="0.5"
                      />
                      <Polygon
                        points={`${cardW * 0.03},0 ${cardW * 0.26},0 0,${cardH * 0.38} 0,${cardH * 0.16}`}
                        fill="url(#fhRegCardRay1)"
                        opacity="0.35"
                      />
                      <Rect
                        x="1.1"
                        y="1.1"
                        width={cardW - 2.2}
                        height={cardH - 2.2}
                        rx="32.9"
                        fill="none"
                        stroke="url(#fhRegCardGoldBorder)"
                        strokeWidth="2.1"
                      />
                    </Svg>
                  </View>
                ) : null}

                <View style={styles.cardInner}>
                  <RegisterField
                    label="Full name"
                    value={form.username}
                    onChangeText={value => updateField('username', value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    icon={UserRoundIcon}
                    iconId="Name"
                    maxLength={100}
                    isFirst
                    isFocused={focusedField === 'username'}
                    onFocus={() => setFocusedField('username')}
                    onBlur={() => setFocusedField(null)}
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
                    iconId="Email"
                    maxLength={254}
                    isFocused={focusedField === 'email'}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                  />
                  <RegisterField
                    label="Mobile number"
                    value={form.phone}
                    onChangeText={value => updateField('phone', value)}
                    placeholder="Enter your phone number"
                    autoComplete="tel"
                    keyboardType="phone-pad"
                    icon={PhoneIcon}
                    iconId="Phone"
                    maxLength={32}
                    isFocused={focusedField === 'phone'}
                    onFocus={() => setFocusedField('phone')}
                    onBlur={() => setFocusedField(null)}
                  />
                  <PasswordField
                    label="Password"
                    value={form.password}
                    onChangeText={value => updateField('password', value)}
                    visible={showPassword}
                    onToggle={() => setShowPassword(value => !value)}
                    iconId="Pass"
                    isFocused={focusedField === 'password'}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  />
                  <PasswordField
                    label="Confirm password"
                    value={form.confirmPassword}
                    onChangeText={value => updateField('confirmPassword', value)}
                    visible={showConfirmPassword}
                    onToggle={() => setShowConfirmPassword(value => !value)}
                    iconId="Confirm"
                    isFocused={focusedField === 'confirmPassword'}
                    onFocus={() => setFocusedField('confirmPassword')}
                    onBlur={() => setFocusedField(null)}
                    onSubmitEditing={submitRegistration}
                    returnKeyType="done"
                    accessibilityLabel={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                  />

                  <Text style={styles.hintText}>
                    Use at least 8 characters. Your password is stored securely.
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Create account"
                    accessibilityState={{ disabled: isSubmitting }}
                    disabled={isSubmitting}
                    onPress={submitRegistration}
                    onPressIn={() => setSubmitPressed(true)}
                    onPressOut={() => setSubmitPressed(false)}
                    onLayout={handleSubmitLayout}
                    style={[
                      styles.submitOuter,
                      !hasBtnSize && styles.submitFallbackBorder,
                      isSubmitting && styles.submitDisabled,
                      submitPressed && styles.buttonPressed,
                    ]}
                  >
                    {hasBtnSize ? (
                      <View style={styles.submitSvgWrap} pointerEvents="none">
                        <Svg
                          width={btnW}
                          height={btnH}
                          viewBox={`0 0 ${btnW} ${btnH}`}
                        >
                          <Defs>
                            <LinearGradient id="fhRegBtnFill" x1="0%" y1="0%" x2="0%" y2="100%">
                              <Stop offset="0%" stopColor="#A21478" />
                              <Stop offset="28%" stopColor="#770955" />
                              <Stop offset="66%" stopColor="#4D0239" />
                              <Stop offset="100%" stopColor="#31002B" />
                            </LinearGradient>
                            <RadialGradient id="fhRegBtnGlow" cx="20%" cy="20%" r="50%">
                              <Stop offset="0%" stopColor="#E64AB0" stopOpacity="0.48" />
                              <Stop offset="100%" stopColor="#770955" stopOpacity="0" />
                            </RadialGradient>
                            <LinearGradient id="fhRegBtnGold" x1="0%" y1="0%" x2="100%" y2="100%">
                              <Stop offset="0%" stopColor="#FFF6CA" />
                              <Stop offset="24%" stopColor="#DCA242" />
                              <Stop offset="48%" stopColor="#FFF8D8" />
                              <Stop offset="76%" stopColor="#B67621" />
                              <Stop offset="100%" stopColor="#F5D37E" />
                            </LinearGradient>
                            <LinearGradient id="fhRegBtnSheen" x1="0%" y1="0%" x2="0%" y2="100%">
                              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
                              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                            </LinearGradient>
                            <RadialGradient id="fhRegSparkle" cx="50%" cy="50%" r="50%">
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
                            fill="url(#fhRegBtnFill)"
                          />
                          <Rect
                            x="1.2"
                            y="1.2"
                            width={btnW - 2.4}
                            height={btnH - 2.4}
                            rx={btnRadius - 1.2}
                            fill="url(#fhRegBtnGlow)"
                          />
                          <Rect
                            x={btnRadius * 0.45}
                            y="3.5"
                            width={btnW - btnRadius * 0.9}
                            height={btnH * 0.3}
                            rx={btnH * 0.15}
                            fill="url(#fhRegBtnSheen)"
                          />
                          <Rect
                            x="1.2"
                            y="1.2"
                            width={btnW - 2.4}
                            height={btnH - 2.4}
                            rx={btnRadius - 1.2}
                            fill="none"
                            stroke="url(#fhRegBtnGold)"
                            strokeWidth="2.3"
                          />
                          <Ellipse cx={btnW * 0.2} cy="2.2" rx="22" ry="3.2" fill="url(#fhRegSparkle)" />
                          <Ellipse cx={btnW * 0.34} cy={btnH - 2.2} rx="24" ry="3.2" fill="url(#fhRegSparkle)" />
                        </Svg>
                      </View>
                    ) : null}

                    {isSubmitting ? (
                      <View style={styles.submitContent}>
                        <ActivityIndicator color="#FFFFFF" size="small" />
                        <Text style={styles.submitTextLoading}>Creating account...</Text>
                      </View>
                    ) : (
                      <View style={styles.submitContent}>
                        <Text style={styles.submitText}>Create Account</Text>
                        <ArrowRightIcon
                          color="#FFFFFF"
                          size={19}
                          strokeWidth={2.2}
                          style={styles.submitArrow}
                        />
                      </View>
                    )}
                  </Pressable>

                  <View style={styles.loginRow}>
                    <Text style={styles.loginPrompt}>Already have an account?</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={onBackToLogin}
                      hitSlop={6}
                      style={styles.loginLinkPressable}
                    >
                      <View style={styles.loginLinkContent}>
                        <Text style={styles.loginLinkText}>Sign In</Text>
                        <ArrowRightIcon
                          color="#4A054D"
                          size={16}
                          strokeWidth={2.4}
                          style={styles.loginArrow}
                        />
                      </View>
                    </Pressable>
                  </View>
                </View>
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
  iconId,
  maxLength,
  isFirst = false,
  isFocused = false,
  onFocus,
  onBlur,
}) {
  return (
    <View style={isFirst ? styles.firstFieldGroup : styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputPill, isFocused && styles.inputPillFocused]}>
        <IconBadge idSuffix={iconId}>
          <Icon color="#5A135E" size={19} strokeWidth={1.9} />
        </IconBadge>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#6E6272"
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          keyboardType={keyboardType}
          maxLength={maxLength}
          onFocus={onFocus}
          onBlur={onBlur}
          style={styles.textInput}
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
  iconId,
  isFocused = false,
  onFocus,
  onBlur,
  onSubmitEditing,
  returnKeyType = 'next',
  accessibilityLabel,
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputPill, isFocused && styles.inputPillFocused]}>
        <IconBadge idSuffix={iconId}>
          <LockKeyholeIcon color="#5A135E" size={19} strokeWidth={1.9} />
        </IconBadge>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={label}
          placeholderTextColor="#6E6272"
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!visible}
          maxLength={72}
          returnKeyType={returnKeyType}
          onFocus={onFocus}
          onBlur={onBlur}
          onSubmitEditing={onSubmitEditing}
          style={styles.textInput}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          onPress={onToggle}
          hitSlop={8}
          style={styles.eyeButton}
        >
          {visible ? (
            <EyeIcon color="#470A4D" size={20} strokeWidth={2} />
          ) : (
            <EyeOffIcon color="#470A4D" size={20} strokeWidth={2} />
          )}
        </Pressable>
      </View>
    </View>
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
    flexGrow: 1,
    justifyContent: 'center',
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
  firstFieldGroup: {
    marginTop: 0,
  },
  fieldGroup: {
    marginTop: 14,
  },
  fieldLabel: {
    marginLeft: 6,
    marginBottom: 7,
    fontSize: 13,
    fontWeight: '700',
    color: '#3F1045',
  },
  inputPill: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(138, 102, 148, 0.5)',
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
    paddingLeft: 5,
    paddingRight: 10,
  },
  inputPillFocused: {
    borderColor: '#7A1A78',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  fieldIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5E8F9',
    marginRight: 10,
    shadowColor: '#8D4D9A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 2,
  },
  badgeSvgWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 38,
    height: 38,
  },
  badgeIconCenter: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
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
  hintText: {
    marginTop: 12,
    marginLeft: 6,
    fontSize: 11.5,
    lineHeight: 16,
    color: '#6E6272',
  },
  submitOuter: {
    marginTop: 16,
    width: '100%',
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#560542',
    shadowColor: '#5B064C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.36,
    shadowRadius: 14,
    elevation: 7,
  },
  submitSvgWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  submitFallbackBorder: {
    borderWidth: 2,
    borderColor: '#C9A45C',
  },
  submitDisabled: {
    opacity: 0.72,
  },
  submitContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  submitTextLoading: {
    marginLeft: 10,
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  submitArrow: {
    marginLeft: 10,
  },
  loginRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginPrompt: {
    fontSize: 13.5,
    color: '#2D1B30',
    fontWeight: '400',
  },
  loginLinkPressable: {
    marginLeft: 6,
    paddingVertical: 2,
  },
  loginLinkContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loginLinkText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#4A054D',
  },
  loginArrow: {
    marginLeft: 4,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
});
