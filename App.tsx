import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import Topheader from './src/Admin/Navigation/Topheader';
import Login from './src/Auth/Login';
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
      <StatusBar barStyle="dark-content" />
      <AdminApp />
    </SafeAreaProvider>
  );
}

function AdminApp() {
  const [route, setRoute] = useState<Route>('Login');
  const [user, setUser] = useState<AuthUser | null>(null);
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

  const navigate = (destination: string) => {
    setRoute(isRoute(destination) ? destination : 'Dashboard');
    setSidebarOpen(false);
  };

  const handleLogin = (authenticatedUser: AuthUser, token: string) => {
    setTokenCache(token);
    setUser(authenticatedUser);
    setSessionError('');
    navigate('Dashboard');
  };

  const handleLogout = async () => {
    clearTokenCache();
    setUser(null);
    try {
      await Promise.all([
        AsyncStorage.removeItem('userToken'),
        AsyncStorage.removeItem('userData'),
      ]);
      setSessionError('');
    } catch (error) {
      setSessionError(
        error instanceof Error ? error.message : 'Unable to clear the saved sign-in session.',
      );
    }
    navigate('Login');
  };

  if (!sessionReady) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  if (!user || route === 'Login') {
    return <Login onLogin={handleLogin} storageError={sessionError} />;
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
            <Dashboard onNavigate={navigate} />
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

function Dashboard({
  onNavigate,
}: {
  onNavigate: (destination: string) => void;
}) {
  const shortcuts = [
    { title: 'Products', description: 'Manage your catalog', route: 'Products' },
    { title: 'Billing', description: 'Create and review bills', route: 'Billing' },
    { title: 'Orders', description: 'View customer orders', route: 'Orders' },
  ];

  return (
    <View style={styles.dashboard}>
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeCopy}>
          <Text style={styles.welcomeEyebrow}>ADMIN OVERVIEW</Text>
          <Text style={styles.welcomeTitle}>Welcome to your workspace</Text>
          <Text style={styles.welcomeSubtitle}>
            Choose a module to manage your store.
          </Text>
        </View>
        <View style={styles.welcomeAccent} />
      </View>
      <Text style={styles.sectionTitle}>Quick access</Text>
      <View style={styles.shortcutList}>
        {shortcuts.map((shortcut) => (
          <Pressable
            key={shortcut.route}
            accessibilityRole="button"
            onPress={() => onNavigate(shortcut.route)}
            style={({ pressed }) => [
              styles.shortcutCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.shortcutIcon}>
              <Text style={styles.shortcutInitial}>
                {shortcut.title.charAt(0)}
              </Text>
            </View>
            <View style={styles.shortcutCopy}>
              <Text style={styles.shortcutTitle}>{shortcut.title}</Text>
              <Text style={styles.shortcutDescription}>
                {shortcut.description}
              </Text>
            </View>
            <Text style={styles.shortcutArrow}>›</Text>
          </Pressable>
        ))}
      </View>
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
  dashboard: {
    marginTop: 24,
  },
  welcomeCard: {
    minHeight: 150,
    overflow: 'hidden',
    justifyContent: 'center',
    padding: 22,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
  },
  welcomeCopy: {
    maxWidth: 450,
  },
  welcomeEyebrow: {
    color: '#B9D7D0',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  welcomeTitle: {
    color: COLORS.surface,
    fontSize: 21,
    fontWeight: '700',
    marginTop: 10,
  },
  welcomeSubtitle: {
    color: '#D6E6E1',
    fontSize: 13,
    marginTop: 6,
  },
  welcomeAccent: {
    position: 'absolute',
    right: -25,
    bottom: -62,
    width: 178,
    height: 178,
    borderWidth: 24,
    borderColor: 'rgba(212, 160, 23, 0.22)',
    borderRadius: 90,
  },
  sectionTitle: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 28,
    marginBottom: 12,
  },
  shortcutList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },
  shortcutCard: {
    flexGrow: 1,
    flexBasis: 220,
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    margin: 5,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
  },
  pressed: {
    opacity: 0.72,
  },
  shortcutIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: '#E9F2EF',
  },
  shortcutInitial: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: '700',
  },
  shortcutCopy: {
    flex: 1,
    marginLeft: 12,
  },
  shortcutTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  shortcutDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  shortcutArrow: {
    color: COLORS.secondary,
    fontSize: 24,
    marginLeft: 8,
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
