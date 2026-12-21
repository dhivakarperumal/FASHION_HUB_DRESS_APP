import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  RefreshControl,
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
import Products from './src/Admin/Screens/Products';
import Billing from './src/Admin/Screens/Billing';
import CreatenewBilling from './src/Admin/Billings/CreatenewBilling';
import AddProducts from './src/Admin/Products/AddProducts';
import ProductsDetails from './src/Admin/Products/ProductsDetails';
import Topheader from './src/Admin/Navigation/Topheader';
import More from './src/Admin/Screens/More';
import Categery from './src/Admin/Products/Categery';
import Customer from './src/Admin/Customers/Customer';
import Stock from './src/Admin/Products/Stock';
import Order from './src/Admin/Screens/Order';
import Orderdetails from './src/Admin/Orders/Orderdetails';
import TopTageoffers from './src/Admin/Marketings/TopTageoffers';
import BannerManagement from './src/Admin/Marketings/BannerManagement';
import Coupen from './src/Admin/Marketings/Coupen';
import VideoMnagement from './src/Admin/Marketings/VideoMnagement';
import Report from './src/Admin/Reports/Report';
import Review from './src/Admin/Review/Review';
import Profile from './src/Admin/Profiles/Profile';
import ImagePageHeader from './src/Admin/Commencomponents/ImagePageHeader';
import Login from './src/Auth/Login';
import Register from './src/Auth/Register';
import { isAdminRole } from './src/Auth/authRoles';
import UserApp from './src/Users/UserApp';
import { SkeletonBlock } from './src/Users/Components/Skeleton';
import { clearTokenCache, setTokenCache } from './src/api';
import HouseIcon from 'lucide-react-native/icons/house';
import PackageIcon from 'lucide-react-native/icons/package';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import UsersIcon from 'lucide-react-native/icons/users';
import TagsIcon from 'lucide-react-native/icons/tags';
import ChartNoAxesColumnIcon from 'lucide-react-native/icons/chart-no-axes-column';
import SettingsIcon from 'lucide-react-native/icons/settings-2';
import TagIcon from 'lucide-react-native/icons/tag';
import ImageIcon from 'lucide-react-native/icons/image';
import TicketIcon from 'lucide-react-native/icons/ticket';
import VideoIcon from 'lucide-react-native/icons/video';
import MessageSquareIcon from 'lucide-react-native/icons/message-square';
import EllipsisIcon from 'lucide-react-native/icons/ellipsis';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import XIcon from 'lucide-react-native/icons/x';
import { colors } from './src/theme/colors';

const COLORS = {
  primary: colors.primary,
  primaryDark: colors['primary-dark'],
  secondary: colors.secondary,
  secondaryDark: colors['secondary-dark'],
  accent: colors.accent,
  background: colors.background,
  surface: colors.surface,
  text: colors.text,
  muted: colors.muted,
  border: colors.border,
  success: colors.success,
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
  ProductDetails: {
    title: 'Product Details',
    subtitle: 'View product information and stock.',
  },
  Billing: {
    title: 'Billing',
    subtitle: 'Manage bills and invoices.',
  },
  CreateBill: {
    title: 'Create New Bill',
    subtitle: 'Add customer and product details to a new invoice.',
  },
  Orders: {
    title: 'Orders',
    subtitle: 'Review and manage customer orders.',
  },
  OrderDetails: {
    title: 'Order Details',
    subtitle: 'View order items, payment and delivery information.',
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
  Stock: {
    title: 'Stock',
    subtitle: 'Manage inventory and stock levels.',
  },
  TopTagOffers: {
    title: 'Top Tag Offers',
    subtitle: 'Manage promotions and website header offers.',
  },
  BannerManagement: {
    title: 'Banner Management',
    subtitle: 'Manage hero and promotional banners.',
  },
  Coupons: {
    title: 'Coupons',
    subtitle: 'Manage discount coupons and eligibility.',
  },
  VideoManagement: {
    title: 'Video Management',
    subtitle: 'Manage showcase videos and thumbnails.',
  },
  Reports: {
    title: 'Reports',
    subtitle: 'Review your store reports.',
  },
  Reviews: {
    title: 'Reviews',
    subtitle: 'Moderate customer reviews and replies.',
  },
  Settings: {
    title: 'Settings',
    subtitle: 'Manage your admin preferences.',
  },
  More: {
    title: 'More',
    subtitle: 'Manage additional store tools.',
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
type ProductRecord = {
  id?: string | number;
  _id?: string | number;
  [key: string]: unknown;
};

const SIDEBAR_LINKS = [
  { label: 'Dashboard', route: 'Dashboard', icon: HouseIcon },
  { label: 'Products', route: 'Products', icon: PackageIcon },
  { label: 'Billing', route: 'Billing', icon: ReceiptTextIcon },
  { label: 'Orders', route: 'Orders', icon: ShoppingBagIcon },
  { label: 'Customers', route: 'Customers', icon: UsersIcon },
  { label: 'Categories', route: 'Categories', icon: TagsIcon },
  { label: 'Stock', route: 'Stock', icon: PackageIcon },
  { label: 'Top Tag Offers', route: 'TopTagOffers', icon: TagIcon },
  { label: 'Banner Management', route: 'BannerManagement', icon: ImageIcon },
  { label: 'Coupons', route: 'Coupons', icon: TicketIcon },
  { label: 'Video Management', route: 'VideoManagement', icon: VideoIcon },
  { label: 'Reports', route: 'Reports', icon: ChartNoAxesColumnIcon },
  { label: 'Reviews', route: 'Reviews', icon: MessageSquareIcon },
  { label: 'Settings', route: 'Settings', icon: SettingsIcon },
  { label: 'More', route: 'More', icon: EllipsisIcon },
];

const ACTIVE_TAB_BY_ROUTE: Partial<Record<Route, string>> = {
  Dashboard: 'Home',
  Products: 'Products',
  AddProduct: 'Products',
  ProductDetails: 'Products',
  Billing: 'More',
  CreateBill: 'More',
  Orders: 'Order',
  AddOrder: 'Order',
  OrderDetails: 'Order',
  More: 'More',
};

function isRoute(destination: string): destination is Route {
  return Object.prototype.hasOwnProperty.call(ROUTES, destination);
}

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.surface} />
      <AdminApp />
    </SafeAreaProvider>
  );
}

function AdminApp() {
  const [route, setRoute] = useState<Route>('Login');
  const [previousRoute, setPreviousRoute] = useState<Route>('More');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductRecord | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Record<string, unknown> | null>(null);
  const [authScreen, setAuthScreen] = useState<'login' | 'register'>('login');
  const [authNotice, setAuthNotice] = useState('');
  const [authIdentifier, setAuthIdentifier] = useState('');
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [visitedRoutes, setVisitedRoutes] = useState<Route[]>(['Dashboard']);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshRequests, setRefreshRequests] = useState<Record<string, number>>({});
  const [stockInitialStatus, setStockInitialStatus] = useState('All');
  const productFabPulse = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const hasImageHeader =
    route === 'CreateBill'
    || route === 'AddProduct'
    || route === 'OrderDetails'
    || route === 'Customers'
    || route === 'Categories'
    || route === 'Stock'
    || route === 'TopTagOffers'
    || route === 'BannerManagement'
    || route === 'Coupons'
    || route === 'VideoManagement'
    || route === 'Reports'
    || route === 'Reviews'
    || route === 'Settings';
  const isAddProductRoute = route === 'AddProduct';
  const isProductDetailsRoute = route === 'ProductDetails';
  const isOrderDetailsRoute = route === 'OrderDetails';
  const isCustomersRoute = route === 'Customers';
  const isCategoriesRoute = route === 'Categories';
  const isStockRoute = route === 'Stock';
  const isTopTagOffersRoute = route === 'TopTagOffers';
  const isBannerManagementRoute = route === 'BannerManagement';
  const isCouponsRoute = route === 'Coupons';
  const isVideoManagementRoute = route === 'VideoManagement';
  const isReportsRoute = route === 'Reports';
  const isReviewsRoute = route === 'Reviews';
  const hidePageHeading =
    isAddProductRoute
    || isProductDetailsRoute
    || isOrderDetailsRoute
    || isCustomersRoute
    || isCategoriesRoute
    || isStockRoute
    || isTopTagOffersRoute
    || isBannerManagementRoute
    || isCouponsRoute
    || isVideoManagementRoute
    || isReportsRoute
    || isReviewsRoute;
  const hideTopHeader = hidePageHeading || route === 'Profile' || hasImageHeader;
  const activeRoutePage = route === 'AddProduct' && editingProduct
    ? { title: 'Edit Product', subtitle: 'Update your product listing.' }
    : ROUTES[route] || ROUTES.Dashboard;
  const canRefreshPage = ['Dashboard', 'Products', 'Billing', 'Orders'].includes(route);
  const requestPageRefresh = () => {
    if (!canRefreshPage || refreshing) return;
    setRefreshing(true);
    setRefreshRequests((current) => ({
      ...current,
      [route]: (current[route] || 0) + 1,
    }));
  };
  const completePageRefresh = useCallback(() => setRefreshing(false), []);
  useEffect(() => {
    if (route !== 'Login') {
      setVisitedRoutes((current) => (
        current.includes(route) ? current : [...current, route]
      ));
    }
  }, [route]);

  useEffect(() => {
    if (route !== 'Products') {
      productFabPulse.stopAnimation();
      productFabPulse.setValue(0);
      return;
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(productFabPulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(productFabPulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [productFabPulse, route]);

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
    const nextRoute: Route = isRoute(destination) ? destination : 'Dashboard';
    if (nextRoute !== route && route !== 'Login') {
      setPreviousRoute(route);
    }
    if (nextRoute === 'Stock') {
      setStockInitialStatus('All');
    }
    setEditingProduct(null);
    setSelectedProduct(null);
    setSelectedOrder(null);
    setRoute(nextRoute);
    setSidebarOpen(false);
  };

  const showLowStock = () => {
    if (route !== 'Login' && route !== 'Stock') {
      setPreviousRoute(route);
    }
    setEditingProduct(null);
    setSelectedProduct(null);
    setSelectedOrder(null);
    setStockInitialStatus('Low Stock');
    setRoute('Stock');
    setSidebarOpen(false);
  };

  const showProductDetails = (product: ProductRecord) => {
    setSelectedProduct(product);
    setRoute('ProductDetails');
    setSidebarOpen(false);
  };

  const showOrderDetails = (order: Record<string, unknown>) => {
    setSelectedOrder(order);
    setRoute('OrderDetails');
    setSidebarOpen(false);
  };

  const editProduct = (product: ProductRecord) => {
    setSelectedProduct(null);
    setEditingProduct(product);
    setRoute('AddProduct');
    setSidebarOpen(false);
  };

  const handleLogin = (authenticatedUser: AuthUser, token: string) => {
    setTokenCache(token);
    setUser(authenticatedUser);
    setSessionError('');
    setAuthNotice('');
    setAuthIdentifier('');
    navigate('Dashboard');
  };

  const handleRegistrationComplete = (identifier: string) => {
    setAuthIdentifier(identifier);
    setAuthNotice('Registration successful. Please sign in.');
    setAuthScreen('login');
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

  const renderCachedRoute = (cachedRoute: Route) => {
    const hideRouteHeading =
      cachedRoute === 'AddProduct'
      || cachedRoute === 'ProductDetails'
      || cachedRoute === 'OrderDetails'
      || cachedRoute === 'Customers'
      || cachedRoute === 'Categories'
      || cachedRoute === 'Stock'
      || cachedRoute === 'TopTagOffers'
      || cachedRoute === 'BannerManagement'
      || cachedRoute === 'Coupons'
      || cachedRoute === 'VideoManagement'
      || cachedRoute === 'Reports'
      || cachedRoute === 'Reviews';
    const routePage = cachedRoute === 'AddProduct' && editingProduct
      ? { title: 'Edit Product', subtitle: 'Update your product listing.' }
      : ROUTES[cachedRoute] || ROUTES.Dashboard;

    if (cachedRoute === 'ProductDetails') {
      return (
        <View style={styles.content}>
          <ProductsDetails
            product={selectedProduct}
            onNavigate={navigate}
            onEditProduct={editProduct}
          />
        </View>
      );
    }
    if (cachedRoute === 'OrderDetails') {
      return (
        <View style={styles.content}>
          <Orderdetails order={selectedOrder} onNavigate={navigate} />
        </View>
      );
    }
    if (cachedRoute === 'Customers') {
      return (
        <View style={styles.content}>
          <Customer
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'Customers' ? 'More' : previousRoute)}
          />
        </View>
      );
    }
    if (cachedRoute === 'Categories') {
      return (
        <View style={styles.content}>
          <Categery
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'Categories' ? 'More' : previousRoute)}
          />
        </View>
      );
    }
    if (cachedRoute === 'Stock') {
      return (
        <View style={styles.content}>
          <Stock
            initialStatus={stockInitialStatus}
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'Stock' ? 'More' : previousRoute)}
          />
        </View>
      );
    }
    if (cachedRoute === 'TopTagOffers') {
      return (
        <View style={styles.content}>
          <TopTageoffers
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'TopTagOffers' ? 'More' : previousRoute)}
          />
        </View>
      );
    }
    if (cachedRoute === 'BannerManagement') {
      return (
        <View style={styles.content}>
          <BannerManagement
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'BannerManagement' ? 'More' : previousRoute)}
          />
        </View>
      );
    }
    if (cachedRoute === 'Coupons') {
      return (
        <View style={styles.content}>
          <Coupen
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'Coupons' ? 'More' : previousRoute)}
          />
        </View>
      );
    }
    if (cachedRoute === 'VideoManagement') {
      return (
        <View style={styles.content}>
          <VideoMnagement
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'VideoManagement' ? 'More' : previousRoute)}
          />
        </View>
      );
    }
    if (cachedRoute === 'Reports') {
      return (
        <View style={styles.content}>
          <Report
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'Reports' ? 'More' : previousRoute)}
          />
        </View>
      );
    }
    if (cachedRoute === 'Reviews') {
      return (
        <View style={styles.content}>
          <Review
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'Reviews' ? 'More' : previousRoute)}
          />
        </View>
      );
    }
    if (cachedRoute === 'Profile') {
      return (
        <View style={styles.content}>
          <Profile
            user={user}
            onNavigate={navigate}
            onBack={() => navigate(previousRoute === 'Profile' ? 'Dashboard' : previousRoute)}
            onLogout={handleLogout}
            onUserUpdate={setUser}
          />
        </View>
      );
    }
    if (cachedRoute === 'CreateBill') {
      return (
        <View style={styles.content}>
          <CreatenewBilling onNavigate={navigate} />
        </View>
      );
    }
    if (cachedRoute === 'AddProduct') {
      return (
        <View style={styles.content}>
          <AddProducts onNavigate={navigate} user={user} product={editingProduct} />
        </View>
      );
    }
    if (cachedRoute === 'Settings') {
      return (
        <View style={styles.content}>
          <ImagePageHeader
            title={ROUTES.Settings.title}
            subtitle={ROUTES.Settings.subtitle}
            backLabel="Back to More"
            onBack={() => navigate('More')}
          />
          <View className="flex-1 px-4">
            <ModulePlaceholder title={ROUTES.Settings.title} />
          </View>
        </View>
      );
    }

    return (
      <ScrollView
        style={styles.content}
        refreshControl={canRefreshPage ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={requestPageRefresh}
            colors={[COLORS.secondary]}
            tintColor={COLORS.secondary}
          />
        ) : undefined}
        contentContainerStyle={[
          styles.contentContainer,
          cachedRoute === 'Dashboard' && styles.dashboardContentContainer,
          hideRouteHeading && styles.productFormContentContainer,
          cachedRoute === 'More' && {
            paddingBottom: Math.max(insets.bottom + 96, 112),
          },
          (cachedRoute === 'Orders' || cachedRoute === 'AddOrder' || cachedRoute === 'OrderDetails') && {
            paddingBottom: Math.max(insets.bottom + 96, 112),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.page, {
          width: hideRouteHeading ? width : Math.min(width - 32, 1080),
        }]}>
          {cachedRoute === 'Dashboard' ? (
            <Home
              onNavigate={navigate}
              refreshRequest={refreshRequests[cachedRoute] || 0}
              onRefreshComplete={completePageRefresh}
            />
          ) : cachedRoute === 'Products' ? (
            <Products
              onNavigate={navigate}
              onEditProduct={editProduct}
              onViewProduct={showProductDetails}
              refreshRequest={refreshRequests[cachedRoute] || 0}
              onRefreshComplete={completePageRefresh}
            />
          ) : cachedRoute === 'Billing' ? (
            <Billing
              onNavigate={navigate}
              onViewOrder={showOrderDetails}
              refreshRequest={refreshRequests[cachedRoute] || 0}
              onRefreshComplete={completePageRefresh}
            />
          ) : cachedRoute === 'More' ? (
            <More onNavigate={navigate} />
          ) : cachedRoute === 'Reports' ? (
            <Report
              onNavigate={navigate}
              onBack={() => navigate(previousRoute === 'Reports' ? 'More' : previousRoute)}
            />
          ) : cachedRoute === 'Reviews' ? (
            <Review
              onNavigate={navigate}
              onBack={() => navigate(previousRoute === 'Reviews' ? 'More' : previousRoute)}
            />
          ) : cachedRoute === 'Orders' ? (
            <Order
              onViewOrder={showOrderDetails}
              refreshRequest={refreshRequests[cachedRoute] || 0}
              onRefreshComplete={completePageRefresh}
            />
          ) : (
            <ModulePlaceholder title={routePage.title} />
          )}
        </View>
      </ScrollView>
    );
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
      <StatusBar
        barStyle={hasImageHeader ? 'light-content' : 'dark-content'}
        backgroundColor={hasImageHeader ? 'transparent' : COLORS.surface}
        translucent={hasImageHeader}
      />
      {!hideTopHeader ? (
        <Topheader
          user={user}
          username={undefined}
          pageTitle={activeRoutePage.title}
          pageSubtitle={activeRoutePage.subtitle}
          notificationCount={undefined}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
          onNavigate={navigate}
          onLowStockPress={showLowStock}
          onLogout={handleLogout}
          onNotificationPress={undefined}
          sidebarOpen={sidebarOpen}
        />
      ) : hasImageHeader ? (
        null
      ) : (
        <View style={{ height: insets.top, backgroundColor: COLORS.surface }} />
      )}
      {visitedRoutes.map((cachedRoute) => (
        <View
          key={cachedRoute}
          style={[
            styles.routeCacheHost,
            cachedRoute !== route && styles.routeCacheHidden,
          ]}
        >
          {renderCachedRoute(cachedRoute)}
        </View>
      ))}
      {route === 'Products' ? (
        <View
          pointerEvents="box-none"
          style={[styles.productFabContainer, { bottom: Math.max(insets.bottom, 8) + 78 }]}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.productFabPulse,
              {
                opacity: productFabPulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.38, 0],
                }),
                transform: [{
                  scale: productFabPulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.72, 1.75],
                  }),
                }],
              },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add product"
            onPress={() => navigate('AddProduct')}
            className="active:opacity-85"
            style={styles.productFab}
          >
            <Text style={styles.productFabText}>+</Text>
          </Pressable>
        </View>
      ) : null}
      {!hidePageHeading && route !== 'CreateBill' && (
        <Bottombar
          activeTab={ACTIVE_TAB_BY_ROUTE[route] || 'More'}
          activeRoute={route}
          onNavigate={navigate}
          onQuickAction={navigate}
        />
      )}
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
              width: Math.min(width * 0.82, 300),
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
              <Text numberOfLines={1} style={styles.drawerBrandName}>
                FASHION HUB &amp; DRESS STUDIO
              </Text>
              <Text style={styles.drawerBrandSubtitle}>Administration</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close navigation menu"
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [
                styles.drawerClose,
                pressed && styles.pressed,
              ]}
            >
              <XIcon color={COLORS.muted} size={17} strokeWidth={2.1} />
            </Pressable>
          </View>
          <Text style={styles.drawerSection}>ADMINISTRATION</Text>
          <ScrollView
            style={styles.drawerScroll}
            contentContainerStyle={styles.drawerScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {SIDEBAR_LINKS.map((link) => {
              const active = activeRoute === link.route;
              const Icon = link.icon;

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
                  {active ? (
                    <View pointerEvents="none" style={styles.drawerActiveRail} />
                  ) : null}
                  <View style={styles.drawerLinkMain}>
                    <View style={styles.drawerIconBox}>
                      <Icon
                        color={active ? COLORS.primary : COLORS.muted}
                        size={19}
                        strokeWidth={active ? 2.25 : 1.85}
                      />
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.drawerLinkText,
                        active && styles.drawerLinkTextActive,
                      ]}
                    >
                      {link.label}
                    </Text>
                  </View>
                  <View pointerEvents="none" style={styles.drawerChevronWrap}>
                    <ChevronRightIcon
                      color={active ? COLORS.primary : '#C7B6BD'}
                      size={16}
                      strokeWidth={active ? 2.3 : 1.9}
                    />
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.drawerFooter}>
            <View style={styles.drawerFooterDot} />
            <Text style={styles.drawerFooterText}>Admin workspace</Text>
          </View>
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
  routeCacheHost: {
    flex: 1,
  },
  routeCacheHidden: {
    display: 'none',
  },
  productFabContainer: {
    position: 'absolute',
    right: 20,
    zIndex: 30,
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productFabPulse: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderColor: COLORS.secondary,
  },
  productFab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    shadowColor: '#2A0B1B',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 8,
  },
  productFabText: {
    color: COLORS.surface,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '300',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    alignItems: 'center',
    paddingTop: 26,
    paddingBottom: 112,
  },
  dashboardContentContainer: {
    paddingTop: 0,
  },
  productFormContentContainer: {
    paddingTop: 0,
    paddingBottom: 24,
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
    backgroundColor: '#F5E9EE',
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
    backgroundColor: 'rgba(42, 11, 27, 0.44)',
  },
  drawer: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    shadowColor: '#2A0B1B',
    shadowOffset: { width: 5, height: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 18,
  },
  drawerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  drawerLogo: {
    width: 44,
    height: 44,
    borderRadius: 13,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(201, 164, 92, 0.5)',
    backgroundColor: COLORS.primary,
  },
  drawerLogoImage: {
    width: '100%',
    height: '100%',
  },
  drawerBrandCopy: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
  },
  drawerBrandName: {
    color: COLORS.primary,
    fontSize: 11.5,
    fontWeight: '800',
    lineHeight: 15,
  },
  drawerBrandSubtitle: {
    color: COLORS.secondaryDark,
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 3,
  },
  drawerClose: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  drawerSection: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 14,
    marginLeft: 10,
  },
  drawerScroll: {
    flex: 1,
  },
  drawerScrollContent: {
    paddingTop: 2,
    paddingBottom: 18,
  },
  drawerLink: {
    width: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
    paddingLeft: 10,
    paddingRight: 28,
    borderRadius: 12,
    position: 'relative',
  },
  drawerLinkActive: {
    backgroundColor: '#F6EBF0',
  },
  drawerActiveRail: {
    position: 'absolute',
    left: 0,
    top: 11,
    bottom: 11,
    width: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: COLORS.secondary,
  },
  drawerLinkMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  drawerChevronWrap: {
    position: 'absolute',
    right: 2,
    top: 0,
    bottom: 0,
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerIconBox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerLinkText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13.5,
    fontWeight: '500',
    marginLeft: 14,
  },
  drawerLinkTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  drawerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
  },
  drawerFooterDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.secondary,
    marginRight: 8,
  },
  drawerFooterText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
  },
});

export default App;
