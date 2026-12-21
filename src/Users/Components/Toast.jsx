import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CircleCheckIcon from 'lucide-react-native/icons/circle-check';
import CircleXIcon from 'lucide-react-native/icons/circle-x';
import InfoIcon from 'lucide-react-native/icons/info';
import TriangleAlertIcon from 'lucide-react-native/icons/triangle-alert';
import XIcon from 'lucide-react-native/icons/x';

const DEFAULT_DURATION_MS = 2800;

const TOAST_THEMES = {
  success: {
    title: 'Success',
    accent: '#367A57',
    bg: '#F3FAF6',
    border: '#B8DEC9',
    iconBg: '#E1F3E9',
    titleColor: '#1E5238',
    Icon: CircleCheckIcon,
  },
  error: {
    title: 'Something went wrong',
    accent: '#B83232',
    bg: '#FDF4F4',
    border: '#ECC2C2',
    iconBg: '#F9E1E1',
    titleColor: '#7F1D1D',
    Icon: CircleXIcon,
  },
  warning: {
    title: 'Notice',
    accent: '#B7791F',
    bg: '#FEF9EF',
    border: '#EED6A4',
    iconBg: '#FAECC9',
    titleColor: '#784E0E',
    Icon: TriangleAlertIcon,
  },
  info: {
    title: 'Info',
    accent: '#7A284E',
    bg: '#FCF6FA',
    border: '#E3C8D6',
    iconBg: '#F3E3EC',
    titleColor: '#4A1730',
    Icon: InfoIcon,
  },
};

const ToastContext = createContext({
  showToast: () => {},
  hideToast: () => {},
});

let activeToastHandlers = null;
let toastSequence = 0;

function normalizeToastInput(input, fallbackType = 'info') {
  if (typeof input === 'string') {
    const message = input.trim();
    return message ? { type: fallbackType, message } : null;
  }
  if (!input || typeof input !== 'object') return null;
  const message = String(input.message || '').trim();
  const title = input.title ? String(input.title).trim() : '';
  if (!message && !title) return null;
  const type = TOAST_THEMES[input.type] ? input.type : fallbackType;
  const duration =
    typeof input.duration === 'number' && input.duration > 0
      ? input.duration
      : type === 'error'
        ? 3600
        : DEFAULT_DURATION_MS;
  return {
    type,
    title,
    message,
    duration,
  };
}

export function showToast(input, type = 'info') {
  const normalized = normalizeToastInput(input, type);
  if (!normalized) return;
  activeToastHandlers?.showToast(normalized);
}

export function hideToast() {
  activeToastHandlers?.hideToast();
}

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;
  const mountedRef = useRef(true);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismiss = useCallback(() => {
    clearTimer();
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: -18,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished && mountedRef.current) {
        setToast(null);
      }
    });
  }, [clearTimer, opacity, translateY]);

  const show = useCallback(
    (input, fallbackType = 'info') => {
      const normalized = normalizeToastInput(input, fallbackType);
      if (!normalized) return;

      clearTimer();
      const id = ++toastSequence;
      setToast({ ...normalized, id });

      opacity.setValue(0);
      translateY.setValue(-20);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 210,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          damping: 18,
          stiffness: 220,
          mass: 0.7,
          useNativeDriver: true,
        }),
      ]).start();

      timerRef.current = setTimeout(() => {
        dismiss();
      }, normalized.duration || DEFAULT_DURATION_MS);
    },
    [clearTimer, dismiss, opacity, translateY],
  );

  useEffect(() => {
    mountedRef.current = true;
    activeToastHandlers = { showToast: show, hideToast: dismiss };
    return () => {
      mountedRef.current = false;
      clearTimer();
      if (activeToastHandlers?.showToast === show) {
        activeToastHandlers = null;
      }
    };
  }, [clearTimer, dismiss, show]);

  const contextValue = useMemo(
    () => ({ showToast: show, hideToast: dismiss }),
    [dismiss, show],
  );

  const theme = toast ? TOAST_THEMES[toast.type] || TOAST_THEMES.info : null;
  const StatusIcon = theme?.Icon;

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      {toast && theme ? (
        <View
          pointerEvents="box-none"
          style={[styles.overlay, { top: Math.max(insets.top, 8) + 8 }]}
        >
          <Animated.View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[
              styles.card,
              {
                backgroundColor: theme.bg,
                borderColor: theme.border,
                opacity,
                transform: [{ translateY }],
              },
            ]}
          >
            <View
              style={[styles.accentStrip, { backgroundColor: theme.accent }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss notification"
              onPress={dismiss}
              style={styles.cardBody}
            >
              <View
                style={[styles.iconWrap, { backgroundColor: theme.iconBg }]}
              >
                <StatusIcon color={theme.accent} size={18} strokeWidth={2.3} />
              </View>
              <View style={styles.textWrap}>
                {toast.title ? (
                  <Text
                    numberOfLines={1}
                    style={[styles.title, { color: theme.titleColor }]}
                  >
                    {toast.title}
                  </Text>
                ) : null}
                {toast.message ? (
                  <Text
                    numberOfLines={3}
                    style={[
                      styles.message,
                      !toast.title && styles.messageOnly,
                    ]}
                  >
                    {toast.message}
                  </Text>
                ) : null}
              </View>
              <View style={styles.closeWrap}>
                <XIcon color="#806F76" size={15} strokeWidth={2.2} />
              </View>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 9999,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#2C0F20',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.18,
        shadowRadius: 16,
      },
      android: {
        elevation: 14,
      },
    }),
  },
  accentStrip: {
    width: 4,
  },
  cardBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
    marginLeft: 10,
    marginRight: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  message: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    color: '#2C1B22',
  },
  messageOnly: {
    marginTop: 0,
    fontSize: 12.5,
    fontWeight: '600',
  },
  closeWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(128, 111, 118, 0.1)',
  },
});
