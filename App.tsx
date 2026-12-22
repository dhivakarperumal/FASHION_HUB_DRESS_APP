import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Animated,
  Easing,
  Image,
  ImageBackground,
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
import AdminSettings from './src/Admin/Settings/AdminSettings';
import HomeSectionSettingsScreen from './src/Admin/Settings/HomeSectionSettings';
import TaxSettingsScreen from './src/Admin/Settings/TaxSettings';
import ReceiptSettingsScreen from './src/Admin/Settings/ReceiptSettings';
import DeliverySettingsScreen from './src/Admin/Settings/DeliverySettings';
import CodeSettingsScreen from './src/Admin/Settings/CodeSettings';
import Login from './src/Auth/Login';
import Register from './src/Auth/Register';
import AuthSkeleton from './src/Auth/AuthSkeleton';
import WelcomeScreen from './src/WelcomeScreen/WelcomeScreen';
import { isAdminRole } from './src/Auth/authRoles';
import UserApp from './src/Users/UserApp';
import { clearScreenCache } from './src/Users/utils/screenCache';
import { ToastProvider, showToast } from './src/Users/Components/Toast';
import Alert, { CustomAlertProvider } from './src/Components/CustomAlert';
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
import { SkeletonProvider } from './src/Components/Skeleton';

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
const WELCOME_SEEN_KEY = 'fashionhub_welcome_seen';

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
    subtitle: 'Store preferences and checkout configuration.',
  },
  HomeSectionSettings: {
    title: 'Home Page Sections',
    subtitle: 'Choose which sections appear on the homepage.',
  },
  TaxSettings: {
    title: 'Tax Settings',
    subtitle: 'Configure GST for checkout.',
  },
  ReceiptSettings: {
    title: 'Receipt Settings',
    subtitle: 'Configure details shown on printed bills.',
  },
  DeliverySettings: {
    title: 'Delivery Charges',
    subtitle: 'Configure delivery pricing and service area.',
  },
  CodeSettings: {
    title: 'Code Generation',
    subtitle: 'Configure prefixes and record number sequences.',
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

type SidebarLinkItem = {
  label: string;
  route: Route;
  icon: typeof HouseIcon;
};

type SidebarSection = {
  title: string;
  barColor: string;
  titleColor: string;
  items: SidebarLinkItem[];
};

const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    title: 'MAIN',
    barColor: COLORS.primary,
    titleColor: COLORS.primary,
    items: [
      { label: 'Dashboard', route: 'Dashboard', icon: HouseIcon },
      { label: 'Products', route: 'Products', icon: PackageIcon },
      { label: 'Billing', route: 'Billing', icon: ReceiptTextIcon },
      { label: 'Orders', route: 'Orders', icon: ShoppingBagIcon },
    ],
  },
  {
    title: 'STORE & CATALOG',
    barColor: COLORS.primary,
    titleColor: COLORS.primary,
    items: [
      { label: 'Customers', route: 'Customers', icon: UsersIcon },
      { label: 'Categories', route: 'Categories', icon: TagsIcon },
      { label: 'Stock', route: 'Stock', icon: PackageIcon },
    ],
  },
  {
    title: 'MARKETING & OFFERS',
    barColor: COLORS.secondary,
    titleColor: COLORS.secondaryDark,
    items: [
      { label: 'Top Tag Offers', route: 'TopTagOffers', icon: TagIcon },
      { label: 'Banner Management', route: 'BannerManagement', icon: ImageIcon },
      { label: 'Coupons', route: 'Coupons', icon: TicketIcon },
      { label: 'Video Management', route: 'VideoManagement', icon: VideoIcon },
    ],
  },
  {
    title: 'INSIGHTS & SYSTEM',
    barColor: COLORS.primaryDark,
    titleColor: COLORS.primaryDark,
    items: [
      { label: 'Reports', route: 'Reports', icon: ChartNoAxesColumnIcon },
      { label: 'Reviews', route: 'Reviews', icon: MessageSquareIcon },
      { label: 'Settings', route: 'Settings', icon: SettingsIcon },
      { label: 'More', route: 'More', icon: EllipsisIcon },
    ],
  },
];

const SIDEBAR_RIPPLE = { color: 'rgba(122, 40, 78, 0.08)' };
const DRAWER_CLOSE_RIPPLE = { color: 'rgba(255, 255, 255, 0.2)' };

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
  Settings: 'More',
  HomeSectionSettings: 'More',
  TaxSettings: 'More',
  ReceiptSettings: 'More',
  DeliverySettings: 'More',
  CodeSettings: 'More',
  Coupons: 'More',
};

function isRoute(destination: string): destination is Route {
  return Object.prototype.hasOwnProperty.call(ROUTES, destination);
}

function App() {
  return (
    <SafeAreaProvider>
      <SkeletonProvider>
        <ToastProvider>
          <CustomAlertProvider>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.surface} />
            <AdminApp />
          </CustomAlertProvider>
        </ToastProvider>
      </SkeletonProvider>
    </SafeAreaProvider>
  );
}

function AdminApp() {
  const [route, setRoute] = useState<Route>('Login');
  const [previousRoute, setPreviousRoute] = useState<Route>('More');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductRecord | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Record<string, unknown> | null>(null);
  const [authScreen, setAuthScreen] = useState<'login' | 'register'>('login');
  const [authNotice, setAuthNotice] = useState('');
  const [authIdentifier, setAuthIdentifier] = useState('');
  const [showWelcome, setShowWelcome] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [visitedRoutes, setVisitedRoutes] = useState<Route[]>(['Dashboard']);
  const [routeHistory, setRouteHistory] = useState<Route[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshRequests, setRefreshRequests] = useState<Record<string, number>>({});
  const [stockInitialStatus, setStockInitialStatus] = useState('All');
  const setRouteAndCache = useCallback((nextRoute: Route) => {
    if (nextRoute !== 'Login') {
      setVisitedRoutes((current) => (
        current.includes(nextRoute) ? current : [...current, nextRoute]
      ));
    }
    setRoute(nextRoute);
  }, []);
  const productFabPulse = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const hasImageHeader =
    route === 'CreateBill'
    || route === 'AddProduct'
    || route === 'ProductDetails'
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
    || route === 'Settings'
    || route === 'Profile'
    || route === 'HomeSectionSettings'
    || route === 'TaxSettings'
    || route === 'ReceiptSettings'
    || route === 'DeliverySettings'
    || route === 'CodeSettings';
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
  const hideBottomBar =
    hidePageHeading
    || route === 'CreateBill'
    || route === 'HomeSectionSettings'
    || route === 'TaxSettings'
    || route === 'ReceiptSettings'
    || route === 'DeliverySettings'
    || route === 'CodeSettings';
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
        const [token, savedUser, welcomeSeen] = await Promise.all([
          AsyncStorage.getItem('userToken'),
          AsyncStorage.getItem('userData'),
          AsyncStorage.getItem(WELCOME_SEEN_KEY),
        ]);

        if (token && savedUser) {
          const parsedUser = JSON.parse(savedUser);
          if (!parsedUser || typeof parsedUser !== 'object' || Array.isArray(parsedUser)) {
            throw new Error('Saved sign-in information is invalid. Please sign in again.');
          }

          setTokenCache(token);
          if (active) {
            setShowWelcome(false);
            setUser(parsedUser);
            setRouteAndCache('Dashboard');
          }
        } else {
          clearTokenCache();
          await Promise.all([
            AsyncStorage.removeItem('userToken'),
            AsyncStorage.removeItem('userData'),
          ]);
          if (active) {
            setShowWelcome(welcomeSeen !== 'true');
            setRouteAndCache('Login');
          }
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
          setShowWelcome(false);
          setSessionError(restoreError);
          setRouteAndCache('Login');
        }
      } finally {
        if (active) setSessionReady(true);
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, [setRouteAndCache]);

  useEffect(() => {
    if (guestMode || (user && !isAdminRole(user.role))) {
      return undefined;
    }

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (!sessionReady) return true;
        if (sidebarOpen) {
          setSidebarOpen(false);
          return true;
        }
        if (authScreen === 'register' && route === 'Login') {
          setAuthScreen('login');
          return true;
        }
        if (route === 'Login' || route === 'Dashboard') {
          Alert.alert(
            'Exit app?',
            'Are you sure you want to close Fashion Hub?',
            [
              { text: 'Stay', style: 'cancel' },
              { text: 'Exit', style: 'destructive', onPress: () => BackHandler.exitApp() },
            ],
          );
          return true;
        }

        if (routeHistory.length > 0) {
          const nextRoute = routeHistory[routeHistory.length - 1];
          const nextHistory = routeHistory.slice(0, -1);
          setRouteHistory(nextHistory);
          setPreviousRoute(nextHistory[nextHistory.length - 1] || 'Dashboard');
          setEditingProduct(null);
          setSelectedProduct(null);
          setSelectedOrder(null);
          setRouteAndCache(nextRoute);
          return true;
        }

        setRouteHistory([]);
        setPreviousRoute('More');
        setRouteAndCache('Dashboard');
        return true;
      },
    );

    return () => subscription.remove();
  }, [authScreen, guestMode, route, routeHistory, sessionReady, setRouteAndCache, sidebarOpen, user]);

  const navigate = (destination: string) => {
    const nextRoute: Route = isRoute(destination) ? destination : 'Dashboard';
    if (nextRoute !== route) {
      if (nextRoute === 'Dashboard' || nextRoute === 'Login') {
        setRouteHistory([]);
        setPreviousRoute('More');
      } else if (
        nextRoute === previousRoute &&
        routeHistory[routeHistory.length - 1] === nextRoute
      ) {
        const nextHistory = routeHistory.slice(0, -1);
        setRouteHistory(nextHistory);
        setPreviousRoute(nextHistory[nextHistory.length - 1] || 'Dashboard');
      } else if (route !== 'Login') {
        setRouteHistory(current => [...current, route].slice(-30));
        setPreviousRoute(route);
      }
    }
    if (nextRoute === 'Stock') {
      setStockInitialStatus('All');
    }
    setEditingProduct(null);
    setSelectedProduct(null);
    setSelectedOrder(null);
    setRouteAndCache(nextRoute);
    setSidebarOpen(false);
  };

  const showLowStock = () => {
    if (route !== 'Login' && route !== 'Stock') {
      setRouteHistory(current => [...current, route].slice(-30));
      setPreviousRoute(route);
    }
    setEditingProduct(null);
    setSelectedProduct(null);
    setSelectedOrder(null);
    setStockInitialStatus('Low Stock');
    setRouteAndCache('Stock');
    setSidebarOpen(false);
  };

  const showProductDetails = (product: ProductRecord) => {
    if (route !== 'ProductDetails') {
      setRouteHistory(current => [...current, route].slice(-30));
      setPreviousRoute(route);
    }
    setSelectedProduct(product);
    setRouteAndCache('ProductDetails');
    setSidebarOpen(false);
  };

  const showOrderDetails = (order: Record<string, unknown>) => {
    if (route !== 'OrderDetails') {
      setRouteHistory(current => [...current, route].slice(-30));
      setPreviousRoute(route);
    }
    setSelectedOrder(order);
    setRouteAndCache('OrderDetails');
    setSidebarOpen(false);
  };

  const editProduct = (product: ProductRecord) => {
    if (route !== 'AddProduct') {
      setRouteHistory(current => [...current, route].slice(-30));
      setPreviousRoute(route);
    }
    setSelectedProduct(null);
    setEditingProduct(product);
    setRouteAndCache('AddProduct');
    setSidebarOpen(false);
  };

  const handleLogin = (authenticatedUser: AuthUser, token: string) => {
    clearScreenCache();
    setTokenCache(token);
    setUser(authenticatedUser);
    setGuestMode(false);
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

  const handleContinueAsGuest = () => {
    setGuestMode(true);
    setAuthScreen('login');
    setSessionError('');
  };

  const continueFromWelcome = async (asGuest = false) => {
    try {
      await AsyncStorage.setItem(WELCOME_SEEN_KEY, 'true');
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Could not save welcome preference',
        message: error instanceof Error ? error.message : 'Please try again.',
      });
      return;
    }
    setShowWelcome(false);
    if (asGuest) handleContinueAsGuest();
  };

  const handleRequireLogin = () => {
    setGuestMode(false);
    setAuthScreen('login');
    setAuthNotice('');
    setRouteHistory([]);
    setPreviousRoute('More');
    setRouteAndCache('Login');
  };

  const handleRegistrationComplete = (identifier: string) => {
    setAuthIdentifier(identifier);
    setAuthNotice('Registration successful. Please sign in.');
    setAuthScreen('login');
  };

  const handleLogout = async () => {
    clearScreenCache();
    clearTokenCache();
    setUser(null);
    setGuestMode(false);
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
      || cachedRoute === 'Reviews'
      || cachedRoute === 'HomeSectionSettings'
      || cachedRoute === 'TaxSettings'
      || cachedRoute === 'ReceiptSettings'
      || cachedRoute === 'DeliverySettings'
      || cachedRoute === 'CodeSettings';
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
    if (cachedRoute === 'HomeSectionSettings') {
      return (
        <View style={styles.content}>
          <HomeSectionSettingsScreen onBack={() => navigate('Settings')} />
        </View>
      );
    }
    if (cachedRoute === 'TaxSettings') {
      return (
        <View style={styles.content}>
          <TaxSettingsScreen onBack={() => navigate('Settings')} />
        </View>
      );
    }
    if (cachedRoute === 'ReceiptSettings') {
      return (
        <View style={styles.content}>
          <ReceiptSettingsScreen onBack={() => navigate('Settings')} />
        </View>
      );
    }
    if (cachedRoute === 'DeliverySettings') {
      return (
        <View style={styles.content}>
          <DeliverySettingsScreen onBack={() => navigate('Settings')} />
        </View>
      );
    }
    if (cachedRoute === 'CodeSettings') {
      return (
        <View style={styles.content}>
          <CodeSettingsScreen onBack={() => navigate('Settings')} />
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
          <AdminSettings
            onNavigate={navigate}
            onBack={() => navigate('More')}
          />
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
          cachedRoute === 'Billing' && {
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
    return <AuthSkeleton variant={authScreen} />;
  }

  if (showWelcome && !user) {
    return (
      <WelcomeScreen
        onGetStarted={() => continueFromWelcome()}
        onContinueAsGuest={() => continueFromWelcome(true)}
      />
    );
  }

  if ((!user && !guestMode) || (user && route === 'Login')) {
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
        onContinueAsGuest={handleContinueAsGuest}
        onRegister={() => {
          setAuthNotice('');
          setAuthIdentifier('');
          setAuthScreen('register');
        }}
        onWelcome={() => setShowWelcome(true)}
        storageError={sessionError}
        notice={authNotice}
        initialIdentifier={authIdentifier}
      />
    );
  }

  if (!user || !isAdminRole(user.role)) {
    return (
      <UserApp
        user={user}
        onLogout={handleLogout}
        onUserUpdate={handleUserUpdate}
        onRequireLogin={handleRequireLogin}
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
      {!hideBottomBar && (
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

function DrawerLinkRow({
  link,
  active,
  onPress,
}: {
  link: SidebarLinkItem;
  active: boolean;
  onPress: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  const Icon = link.icon;

  return (
    <View style={styles.drawerLinkOuter}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={onPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        android_ripple={SIDEBAR_RIPPLE}
        style={[
          styles.drawerLink,
          active && styles.drawerLinkActive,
          pressed && !active && styles.drawerLinkPressed,
        ]}
      >
        {active ? (
          <View pointerEvents="none" style={styles.drawerActiveRail} />
        ) : null}
        <View style={styles.drawerLinkMain}>
          <View
            style={[
              styles.drawerIconBox,
              active && styles.drawerIconBoxActive,
            ]}
          >
            <Icon
              color={active ? COLORS.surface : '#6F5A63'}
              size={17}
              strokeWidth={active ? 2.15 : 1.85}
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
        <View
          pointerEvents="none"
          style={[
            styles.drawerChevronWrap,
            active && styles.drawerChevronWrapActive,
          ]}
        >
          <ChevronRightIcon
            color={active ? COLORS.primary : '#C5B4BC'}
            size={14}
            strokeWidth={active ? 2.4 : 2}
          />
        </View>
      </Pressable>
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
  const [closePressed, setClosePressed] = useState(false);
  const totalPages = SIDEBAR_SECTIONS.reduce(
    (count, section) => count + section.items.length,
    0,
  );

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
            { width },
          ]}
        >
          <ImageBackground
            source={require('./src/Images/mobilebg.png')}
            resizeMode="cover"
            style={[
              styles.drawerHeader,
              { paddingTop: insets.top + 16 },
            ]}
          >
            <View pointerEvents="none" style={styles.drawerHeaderOverlay} />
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
                <Text numberOfLines={1} style={styles.drawerBrandEyebrow}>
                  ADMIN STUDIO
                </Text>
                <Text numberOfLines={1} style={styles.drawerBrandName}>
                  Fashion Hub
                </Text>
                <Text numberOfLines={1} style={styles.drawerBrandSubtitle}>
                  Dress Studio Workspace
                </Text>
              </View>
              <View style={styles.drawerCloseOuter}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close navigation menu"
                  onPress={onClose}
                  onPressIn={() => setClosePressed(true)}
                  onPressOut={() => setClosePressed(false)}
                  android_ripple={DRAWER_CLOSE_RIPPLE}
                  hitSlop={8}
                  style={
                    closePressed
                      ? [styles.drawerClose, styles.drawerClosePressed]
                      : styles.drawerClose
                  }
                >
                  <XIcon color="#FFFFFF" size={17} strokeWidth={2.2} />
                </Pressable>
              </View>
            </View>
          </ImageBackground>

          <ScrollView
            style={styles.drawerScroll}
            contentContainerStyle={styles.drawerScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {SIDEBAR_SECTIONS.map((section, sectionIndex) => (
              <View
                key={section.title}
                style={
                  sectionIndex > 0
                    ? styles.drawerSectionBlockSpaced
                    : styles.drawerSectionBlock
                }
              >
                <View style={styles.drawerSectionHeader}>
                  <View
                    style={[
                      styles.drawerSectionBar,
                      { backgroundColor: section.barColor },
                    ]}
                  />
                  <Text
                    style={[
                      styles.drawerSection,
                      { color: section.titleColor },
                    ]}
                  >
                    {section.title}
                  </Text>
                </View>
                <View style={styles.drawerGroupCard}>
                  {section.items.map((link) => (
                    <DrawerLinkRow
                      key={link.route}
                      link={link}
                      active={activeRoute === link.route}
                      onPress={() => onNavigate(link.route)}
                    />
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>

          <View
            style={[
              styles.drawerFooter,
              { paddingBottom: Math.max(insets.bottom, 14) },
            ]}
          >
            <View style={styles.drawerFooterLeft}>
              <View style={styles.drawerFooterDot} />
              <Text style={styles.drawerFooterText}>Admin Workspace</Text>
            </View>
            <View style={styles.drawerFooterBadge}>
              <Text style={styles.drawerFooterBadgeText}>
                {totalPages} pages
              </Text>
            </View>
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
    backgroundColor: 'rgba(34, 8, 22, 0.5)',
  },
  drawer: {
    backgroundColor: '#FFF9F5',
    shadowColor: '#2A0B1B',
    shadowOffset: { width: 6, height: 0 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 20,
  },
  drawerHeader: {
    overflow: 'hidden',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(201, 164, 92, 0.62)',
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  drawerHeaderOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(34, 8, 22, 0.48)',
  },
  drawerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  drawerLogo: {
    width: 46,
    height: 46,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(244, 221, 167, 0.68)',
    backgroundColor: COLORS.primary,
  },
  drawerLogoImage: {
    width: '100%',
    height: '100%',
  },
  drawerBrandCopy: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    marginRight: 8,
  },
  drawerBrandEyebrow: {
    color: '#F4DDA7',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  drawerBrandName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 20,
    letterSpacing: -0.2,
    marginTop: 2,
  },
  drawerBrandSubtitle: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  drawerCloseOuter: {
    width: 38,
    height: 38,
    flexShrink: 0,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#F4DDA7',
    backgroundColor: 'rgba(42, 11, 27, 0.4)',
  },
  drawerClose: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  drawerClosePressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  drawerScroll: {
    flex: 1,
  },
  drawerScrollContent: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 18,
  },
  drawerSectionBlock: {
    marginTop: 0,
  },
  drawerSectionBlockSpaced: {
    marginTop: 16,
  },
  drawerSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  drawerSectionBar: {
    width: 3,
    height: 11,
    borderRadius: 2,
    marginRight: 7,
  },
  drawerSection: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.15,
  },
  drawerGroupCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EADCD5',
    backgroundColor: COLORS.surface,
    padding: 5,
    shadowColor: '#4A1730',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  drawerLinkOuter: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  drawerLink: {
    width: '100%',
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    paddingRight: 9,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
    position: 'relative',
  },
  drawerLinkActive: {
    backgroundColor: '#F8EDF2',
    borderColor: '#EAD2DC',
  },
  drawerLinkPressed: {
    backgroundColor: '#FBF4F0',
  },
  drawerActiveRail: {
    position: 'absolute',
    left: 0,
    top: 10,
    bottom: 10,
    width: 3.5,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: COLORS.secondary,
  },
  drawerLinkMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  drawerChevronWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerChevronWrapActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#EBD6DF',
  },
  drawerIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7F0EC',
    borderWidth: 1,
    borderColor: '#ECE0D9',
  },
  drawerIconBoxActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  drawerLinkText: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 13.5,
    fontWeight: '600',
    marginLeft: 11,
  },
  drawerLinkTextActive: {
    color: COLORS.primaryDark,
    fontWeight: '800',
  },
  drawerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#EADCD5',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  drawerFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  drawerFooterDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.secondary,
    marginRight: 8,
  },
  drawerFooterText: {
    color: COLORS.primaryDark,
    fontSize: 11.5,
    fontWeight: '700',
  },
  drawerFooterBadge: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EADCD5',
    backgroundColor: '#FFF9F5',
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  drawerFooterBadgeText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
  },
});

export default App;
