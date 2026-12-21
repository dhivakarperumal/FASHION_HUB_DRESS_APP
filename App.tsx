import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import type { EdgeInsets } from 'react-native-safe-area-context';
import './global.css';
import Bottombar from './src/Admin/Navigation/Bottombar';
import Home from './src/Admin/Screens/Home';
import Topheader from './src/Admin/Navigation/Topheader';
import Login from './src/Auth/Login';
import Register from './src/Auth/Register';
import { isAdminRole } from './src/Auth/authRoles';
import UserApp from './src/Users/UserApp';
import { clearScreenCache } from './src/Users/utils/screenCache';
import { SkeletonBlock } from './src/Users/Components/Skeleton';
import { ToastProvider, showToast } from './src/Users/Components/Toast';
import { clearTokenCache, setTokenCache } from './src/api';

const COLORS = {
  primary: '#004D40',
  secondary: '#0F766E',
  accent: '#D4A017',
  background: '#F6F8F7',
  surface: '#FFFFFF',
  text: '#19332D',
  muted: '#71817D',
  border: '#E4EBE8',
};

const ROUTES = {
  Dashboard: {
    title: 'Dashboard',
    subtitle: 'Your Fashion Hub admin workspace.',
  },
  Products: {
    title: 'Products',
    subtitle: 'Manage your product catalog.',
  },
  AddProduct: {
    title: 'Add Product',
    subtitle: 'Create a new product listing.',
  },
  Billing: {
    title: 'Billing',
    subtitle: 'Manage bills and invoices.',
  },
  Orders: {
    title: 'Orders',
    subtitle: 'Review and manage customer orders.',
  },
  AddOrder: {
    title: 'Add Order',
    subtitle: 'Create a new customer order.',
  },
  AddCustomer: {
    title: 'Add Customer',
    subtitle: 'Add a customer to your store.',
  },
  Customers: {
    title: 'Customers',
    subtitle: 'Manage your customer list.',
  },
  Categories: {
    title: 'Categories',
    subtitle: 'Organize your product catalog.',
  },
  Reports: {
    title: 'Reports',
    subtitle: 'Review your store reports.',
  },
  Settings: {
    title: 'Settings',
    subtitle: 'Manage your admin preferences.',
  },
  Profile: {
    title: 'User Profile',
    subtitle: 'Manage your administrator profile.',
  },
  Login: {
    title: 'Sign in',
    subtitle: 'The login screen is not available yet.',
  },
};

type Route = keyof typeof ROUTES;
type AuthUser = {
  name?: string;
  username?: string;
  role?: string;
  [key: string]: unknown;
};

const SIDEBAR_LINKS = [
  { label: 'Dashboard', route: 'Dashboard' },
  { label: 'Products', route: 'Products' },
  { label: 'Billing', route: 'Billing' },
  { label: 'Orders', route: 'Orders' },
  { label: 'Customers', route: 'Customers' },
  { label: 'Categories', route: 'Categories' },
  { label: 'Reports', route: 'Reports' },
  { label: 'Settings', route: 'Settings' },
];

const ACTIVE_TAB_BY_ROUTE: Partial<Record<Route, string>> = {
  Dashboard: 'Home',
  Products: 'Products',
  AddProduct: 'Products',
  Billing: 'More',
  Orders: 'Order',
  AddOrder: 'Order',
};

function isRoute(destination: string): destination is Route {
  return Object.prototype.hasOwnProperty.call(ROUTES, destination);
}

function App() {
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <StatusBar barStyle="dark-content" />
        <AdminApp />
      </ToastProvider>
    </SafeAreaProvider>
  );
}

function AdminApp() {
  const [route, setRoute] = useState<Route>('Login');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authScreen, setAuthScreen] = useState<'login' | 'register'>('login');
  const [authNotice, setAuthNotice] = useState('');
  const [authIdentifier, setAuthIdentifier] = useState('');
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const page = ROUTES[route] || ROUTES.Dashboard;

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const [token, savedUser] = await Promise.all([
          AsyncStorage.getItem('userToken'),
          AsyncStorage.getItem('userData'),
        ]);

        if (token && savedUser) {
          const parsedUser = JSON.parse(savedUser);
          if (!parsedUser || typeof parsedUser !== 'object' || Array.isArray(parsedUser)) {
            throw new Error('Saved sign-in information is invalid. Please sign in again.');
          }

          setTokenCache(token);
          if (active) {
            setUser(parsedUser);
            setRoute('Dashboard');
          }
        } else {
          clearTokenCache();
          await Promise.all([
            AsyncStorage.removeItem('userToken'),
            AsyncStorage.removeItem('userData'),
          ]);
          if (active) setRoute('Login');
        }
      } catch (error) {
        clearTokenCache();
        let restoreError =
          error instanceof Error ? error.message : 'Unable to restore the saved session.';
        try {
          await Promise.all([
            AsyncStorage.removeItem('userToken'),
            AsyncStorage.removeItem('userData'),
          ]);
        } catch (cleanupError) {
          restoreError = cleanupError instanceof Error
            ? cleanupError.message
            : 'Unable to clear the saved sign-in session.';
        }
        if (active) {
          setSessionError(restoreError);
          setRoute('Login');
        }
      } finally {
        if (active) setSessionReady(true);
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if ((user && route !== 'Login') || authScreen !== 'register') {
      return undefined;
    }

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        setAuthScreen('login');
        return true;
      },
    );

    return () => subscription.remove();
  }, [authScreen, route, user]);

  const navigate = (destination: string) => {
    setRoute(isRoute(destination) ? destination : 'Dashboard');
    setSidebarOpen(false);
  };

  const handleLogin = (authenticatedUser: AuthUser, token: string) => {
    clearScreenCache();
    setTokenCache(token);
    setUser(authenticatedUser);
    setSessionError('');
    setAuthNotice('');
    setAuthIdentifier('');
    const displayName = String(
      authenticatedUser?.name || authenticatedUser?.username || '',
    ).trim();
    showToast({
      type: 'success',
      title: 'Signed in',
      message: displayName
        ? `Welcome back, ${displayName}!`
        : 'Welcome back to Fashion Hub!',
    });
    navigate('Dashboard');
  };

  const handleRegistrationComplete = (identifier: string) => {
    setAuthIdentifier(identifier);
    setAuthNotice('Registration successful. Please sign in.');
    showToast({
      type: 'success',
      title: 'Account created',
      message: 'Registration successful. Please sign in.',
    });
    setAuthScreen('login');
  };

  const handleLogout = async () => {
    clearScreenCache();
    clearTokenCache();
    setUser(null);
    let logoutError = '';
    try {
      await Promise.all([
        AsyncStorage.removeItem('userToken'),
        AsyncStorage.removeItem('userData'),
      ]);
      setSessionError('');
    } catch (error) {
      logoutError =
        error instanceof Error ? error.message : 'Unable to clear the saved sign-in session.';
      setSessionError(logoutError);
    }
    if (logoutError) {
      showToast({
        type: 'warning',
        title: 'Signed out',
        message: 'Signed out, but could not clear saved device session.',
      });
    } else {
      showToast({
        type: 'info',
        title: 'Signed out',
        message: 'You have been logged out successfully.',
      });
    }
    navigate('Login');
  };

  const handleUserUpdate = async (updates: Partial<AuthUser>) => {
    const updatedUser = { ...user, ...updates };
    setUser(updatedUser);
    try {
      await AsyncStorage.setItem('userData', JSON.stringify(updatedUser));
    } catch (error) {
      throw new Error(
        error instanceof Error
          ? `Profile saved, but this device could not save the updated session: ${error.message}`
          : 'Profile saved, but this device could not save the updated session.',
      );
    }
  };

  if (!sessionReady) {
    return (
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Loading sign-in"
        className="flex-1 items-center justify-center bg-background px-5"
      >
        <View className="w-full max-w-[440px]">
          <View className="mb-7 items-center">
            <SkeletonBlock className="h-[78px] w-[78px] rounded-[24px]" />
            <SkeletonBlock className="mt-4 h-6 w-40" />
            <SkeletonBlock className="mt-2 h-4 w-32" />
          </View>
          <View className="rounded-[26px] border border-border bg-surface px-5 py-6">
            <SkeletonBlock className="h-7 w-48" />
            <SkeletonBlock className="mt-3 h-4 w-3/4" />
            <SkeletonBlock className="mt-7 h-3 w-36" />
            <SkeletonBlock className="mt-2 h-[52px] w-full rounded-xl" />
            <SkeletonBlock className="mt-5 h-3 w-20" />
            <SkeletonBlock className="mt-2 h-[52px] w-full rounded-xl" />
            <SkeletonBlock className="mt-5 h-[50px] w-full rounded-xl" />
          </View>
        </View>
      </View>
    );
  }

  if (!user || route === 'Login') {
    if (authScreen === 'register') {
      return (
        <Register
          onBackToLogin={() => setAuthScreen('login')}
          onRegistered={handleRegistrationComplete}
        />
      );
    }

    return (
      <Login
        onLogin={handleLogin}
        onRegister={() => {
          setAuthNotice('');
          setAuthIdentifier('');
          setAuthScreen('register');
        }}
        storageError={sessionError}
        notice={authNotice}
        initialIdentifier={authIdentifier}
      />
    );
  }

  if (!isAdminRole(user.role)) {
    return (
      <UserApp
        user={user}
        onLogout={handleLogout}
        onUserUpdate={handleUserUpdate}
      />
    );
  }

  return (
    <View style={styles.app}>
      <Topheader
        user={user}
        username={undefined}
        notificationCount={undefined}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
        onNavigate={navigate}
        onLogout={handleLogout}
        onNotificationPress={undefined}
        sidebarOpen={sidebarOpen}
      />
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.page, { width: Math.min(width - 32, 1080) }]}>
          <Text style={styles.eyebrow}>FASHION HUB &amp; DRESS STUDIO</Text>
          <Text style={styles.pageTitle}>{page.title}</Text>
          <Text style={styles.pageSubtitle}>{page.subtitle}</Text>
          {route === 'Dashboard' ? (
            <Home onNavigate={navigate} />
          ) : (
            <ModulePlaceholder title={page.title} />
          )}
        </View>
      </ScrollView>
      <Bottombar
        activeTab={ACTIVE_TAB_BY_ROUTE[route] || 'More'}
        onNavigate={navigate}
        onQuickAction={navigate}
      />
      <SidebarDrawer
        visible={sidebarOpen}
        width={width}
        insets={insets}
        activeRoute={route}
        onClose={() => setSidebarOpen(false)}
        onNavigate={navigate}
      />
    </View>
  );
}

function ModulePlaceholder({ title }: { title: string }) {
  return (
    <View style={styles.placeholder}>
      <View style={styles.placeholderMark}>
        <Text style={styles.placeholderInitial}>{title.charAt(0)}</Text>
      </View>
      <Text style={styles.placeholderTitle}>{title}</Text>
      <Text style={styles.placeholderMessage}>
        This module is ready to connect to its screen and store data.
      </Text>
    </View>
  );
}

function SidebarDrawer({
  visible,
  width,
  insets,
  activeRoute,
  onClose,
  onNavigate,
}: {
  visible: boolean;
  width: number;
  insets: EdgeInsets;
  activeRoute: Route;
  onClose: () => void;
  onNavigate: (destination: string) => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.drawerRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close navigation menu"
          onPress={onClose}
          style={styles.drawerOverlay}
        />
        <View
          style={[
            styles.drawer,
            {
              width: Math.min(width * 0.84, 320),
              paddingTop: insets.top + 16,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={styles.drawerBrand}>
            <View style={styles.drawerLogo}>
              <Image
                source={require('./src/Images/logo.jpeg')}
                style={styles.drawerLogoImage}
                resizeMode="cover"
                accessible={false}
              />
            </View>
            <View style={styles.drawerBrandCopy}>
              <Text style={styles.drawerBrandName}>Fashion Hub</Text>
              <Text style={styles.drawerBrandSubtitle}>&amp; Dress Studio</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close navigation menu"
              onPress={onClose}
              hitSlop={8}
              style={styles.drawerClose}
            >
              <Text style={styles.drawerCloseText}>×</Text>
            </Pressable>
          </View>
          <Text style={styles.drawerSection}>ADMINISTRATION</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {SIDEBAR_LINKS.map((link) => {
              const active = activeRoute === link.route;

              return (
                <Pressable
                  key={link.route}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onNavigate(link.route)}
                  style={({ pressed }) => [
                    styles.drawerLink,
                    active && styles.drawerLinkActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.drawerLinkText,
                      active && styles.drawerLinkTextActive,
                    ]}
                  >
                    {link.label}
                  </Text>
                  {active ? <View style={styles.drawerActiveIndicator} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    alignItems: 'center',
    paddingTop: 26,
    paddingBottom: 112,
  },
  page: {
    alignSelf: 'center',
  },
  eyebrow: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.15,
  },
  pageTitle: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 7,
  },
  pageSubtitle: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 5,
  },
  pressed: {
    opacity: 0.72,
  },
  placeholder: {
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
  },
  placeholderMark: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#E9F2EF',
  },
  placeholderInitial: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '700',
  },
  placeholderTitle: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 14,
  },
  placeholderMessage: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
  },
  drawerRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(16, 37, 31, 0.42)',
  },
  drawer: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    shadowColor: '#10251F',
    shadowOffset: { width: 5, height: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 18,
  },
  drawerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  drawerLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.primary,
  },
  drawerLogoImage: {
    width: '100%',
    height: '100%',
  },
  drawerBrandCopy: {
    flex: 1,
    marginLeft: 10,
  },
  drawerBrandName: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  drawerBrandSubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 2,
  },
  drawerClose: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: COLORS.background,
  },
  drawerCloseText: {
    color: COLORS.muted,
    fontSize: 23,
    lineHeight: 25,
  },
  drawerSection: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 10,
  },
  drawerLink: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 2,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  drawerLinkActive: {
    backgroundColor: '#E9F2EF',
  },
  drawerLinkText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '500',
  },
  drawerLinkTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  drawerActiveIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
});

export default App;
