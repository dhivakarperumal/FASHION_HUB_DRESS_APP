import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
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
import Products from './src/Admin/Screens/Products';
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
import Login from './src/Auth/Login';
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

const SIDEBAR_SECTIONS = [
  {
    title: 'OVERVIEW',
    links: [
      { label: 'Dashboard', route: 'Dashboard', icon: HouseIcon },
    ],
  },
  {
    title: 'STORE & SALES',
    links: [
      { label: 'Products', route: 'Products', icon: PackageIcon },
      { label: 'Categories', route: 'Categories', icon: TagsIcon },
      { label: 'Stock', route: 'Stock', icon: PackageIcon },
      { label: 'Orders', route: 'Orders', icon: ShoppingBagIcon },
      { label: 'Billing', route: 'Billing', icon: ReceiptTextIcon },
      { label: 'Customers', route: 'Customers', icon: UsersIcon },
    ],
  },
  {
    title: 'MARKETING',
    links: [
      { label: 'Top Tag Offers', route: 'TopTagOffers', icon: TagIcon },
      { label: 'Banner Management', route: 'BannerManagement', icon: ImageIcon },
      { label: 'Coupons', route: 'Coupons', icon: TicketIcon },
      { label: 'Video Management', route: 'VideoManagement', icon: VideoIcon },
    ],
  },
  {
    title: 'INSIGHTS & TOOLS',
    links: [
      { label: 'Reports', route: 'Reports', icon: ChartNoAxesColumnIcon },
      { label: 'Reviews', route: 'Reviews', icon: MessageSquareIcon },
      { label: 'Settings', route: 'Settings', icon: SettingsIcon },
      { label: 'More', route: 'More', icon: EllipsisIcon },
    ],
  },
];

const ACTIVE_TAB_BY_ROUTE: Partial<Record<Route, string>> = {
  Dashboard: 'Home',
  Products: 'Products',
  AddProduct: 'Products',
  ProductDetails: 'Products',
  Billing: 'More',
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
      <StatusBar barStyle="dark-content" />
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
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [visitedRoutes, setVisitedRoutes] = useState<Route[]>(['Dashboard']);
  const [stockInitialStatus, setStockInitialStatus] = useState('All');
  const productFabPulse = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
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
  const activeRoutePage = route === 'AddProduct' && editingProduct
    ? { title: 'Edit Product', subtitle: 'Update your product listing.' }
    : ROUTES[route] || ROUTES.Dashboard;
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

    return (
      <ScrollView
        style={styles.content}
        contentContainerStyle={[
          styles.contentContainer,
          hideRouteHeading && styles.productFormContentContainer,
          cachedRoute === 'AddProduct' && {
            paddingBottom: insets.bottom + 24,
          },
          cachedRoute === 'More' && {
            paddingBottom: Math.max(insets.bottom + 96, 112),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.page, {
          width: hideRouteHeading ? width : Math.min(width - 32, 1080),
        }]}>
          {cachedRoute === 'Dashboard' ? (
            <Home onNavigate={navigate} />
          ) : cachedRoute === 'Products' ? (
            <Products
              onNavigate={navigate}
              onEditProduct={editProduct}
              onViewProduct={showProductDetails}
            />
          ) : cachedRoute === 'AddProduct' ? (
            <AddProducts onNavigate={navigate} user={user} product={editingProduct} />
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
            <Order onViewOrder={showOrderDetails} />
          ) : (
            <ModulePlaceholder title={routePage.title} />
          )}
        </View>
      </ScrollView>
    );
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
      {!hidePageHeading ? (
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
      {!hidePageHeading && (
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
        user={user}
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

function getAdminDisplayName(user: AuthUser | null) {
  if (!user) return 'Admin';
  const candidate = user.name || user.fullName || user.displayName || user.username;
  if (typeof candidate === 'string' && candidate.trim()) {
    return candidate.trim();
  }
  const combined = `${typeof user.firstName === 'string' ? user.firstName : ''} ${typeof user.lastName === 'string' ? user.lastName : ''}`.trim();
  return combined || 'Admin';
}

function SidebarDrawer({
  visible,
  width,
  insets,
  user,
  activeRoute,
  onClose,
  onNavigate,
}: {
  visible: boolean;
  width: number;
  insets: EdgeInsets;
  user: AuthUser | null;
  activeRoute: Route;
  onClose: () => void;
  onNavigate: (destination: string) => void;
}) {
  const adminName = getAdminDisplayName(user);
  const initial = adminName.charAt(0).toUpperCase() || 'A';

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
              width: Math.min(width * 0.82, 312),
            },
          ]}
        >
          <View style={styles.drawerHeaderClip}>
            <Image
              source={require('./src/Images/header.png')}
              resizeMode="cover"
              style={styles.drawerHeaderBg}
              accessible={false}
            />
            <View pointerEvents="none" style={styles.drawerHeaderVeil} />
            <View
              style={[
                styles.drawerBrand,
                { paddingTop: insets.top + 18 },
              ]}
            >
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
                  FASHION HUB
                </Text>
                <Text numberOfLines={1} style={styles.drawerBrandSubtitle}>
                  Dress Studio · Admin
                </Text>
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
                <XIcon color="#FFFFFF" size={18} strokeWidth={2.2} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={styles.drawerScroll}
            contentContainerStyle={styles.drawerScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {SIDEBAR_SECTIONS.map((section, sectionIndex) => (
              <View
                key={section.title}
                style={[
                  styles.drawerSectionBlock,
                  sectionIndex > 0 && styles.drawerSectionBlockSpaced,
                ]}
              >
                <Text style={styles.drawerSection}>{section.title}</Text>
                {section.links.map((link) => {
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
                        <View
                          style={[
                            styles.drawerIconBox,
                            active && styles.drawerIconBoxActive,
                          ]}
                        >
                          <Icon
                            color={active ? '#FFE8AD' : COLORS.primary}
                            size={18}
                            strokeWidth={active ? 2.3 : 1.9}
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
                      <ChevronRightIcon
                        color={active ? '#FFE8AD' : '#C2AEB6'}
                        size={17}
                        strokeWidth={active ? 2.4 : 2}
                      />
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </ScrollView>

          <View
            style={[
              styles.drawerFooter,
              { paddingBottom: Math.max(insets.bottom, 14) },
            ]}
          >
            <View style={styles.drawerFooterAvatar}>
              <Text style={styles.drawerFooterAvatarText}>{initial}</Text>
            </View>
            <View style={styles.drawerFooterCopy}>
              <Text numberOfLines={1} style={styles.drawerFooterName}>
                {adminName}
              </Text>
              <Text numberOfLines={1} style={styles.drawerFooterRole}>
                Admin workspace
              </Text>
            </View>
            <View style={styles.drawerStatusPill}>
              <View style={styles.drawerFooterDot} />
              <Text style={styles.drawerStatusText}>Live</Text>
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
    backgroundColor: 'rgba(42, 11, 27, 0.5)',
  },
  drawer: {
    backgroundColor: COLORS.background,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#2A0B1B',
    shadowOffset: { width: 6, height: 0 },
    shadowOpacity: 0.24,
    shadowRadius: 20,
    elevation: 20,
  },
  drawerHeaderClip: {
    position: 'relative',
    overflow: 'hidden',
    borderTopRightRadius: 24,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(201, 164, 92, 0.8)',
  },
  drawerHeaderBg: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  drawerHeaderVeil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(42, 11, 27, 0.52)',
  },
  drawerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  drawerLogo: {
    width: 46,
    height: 46,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(244, 221, 167, 0.9)',
    backgroundColor: COLORS.primary,
  },
  drawerLogoImage: {
    width: '100%',
    height: '100%',
  },
  drawerBrandCopy: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  drawerBrandName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
    lineHeight: 19,
  },
  drawerBrandSubtitle: {
    color: '#F4DDA7',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginTop: 2,
  },
  drawerClose: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(244, 221, 167, 0.45)',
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
    marginBottom: 4,
  },
  drawerSectionBlockSpaced: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(232, 218, 212, 0.7)',
  },
  drawerSection: {
    color: COLORS.secondaryDark,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 8,
    marginLeft: 8,
  },
  drawerLink: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 2,
    paddingLeft: 8,
    paddingRight: 12,
    borderRadius: 14,
    position: 'relative',
  },
  drawerLinkActive: {
    backgroundColor: COLORS.primary,
    shadowColor: '#2A0B1B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  drawerActiveRail: {
    position: 'absolute',
    left: 0,
    top: 10,
    bottom: 10,
    width: 3.5,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: '#FFE8AD',
  },
  drawerLinkMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  drawerIconBox: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  drawerIconBoxActive: {
    backgroundColor: 'rgba(244, 221, 167, 0.18)',
    borderColor: 'rgba(244, 221, 167, 0.48)',
  },
  drawerLinkText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13.5,
    fontWeight: '600',
    marginLeft: 11,
  },
  drawerLinkTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  drawerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    borderBottomRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  drawerFooterAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: COLORS.secondary,
  },
  drawerFooterAvatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  drawerFooterCopy: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
  },
  drawerFooterName: {
    color: COLORS.primaryDark,
    fontSize: 12.5,
    fontWeight: '700',
  },
  drawerFooterRole: {
    color: COLORS.muted,
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 1,
  },
  drawerStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: '#E9F4EE',
    borderWidth: 1,
    borderColor: 'rgba(54, 122, 87, 0.22)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  drawerFooterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
    marginRight: 5,
  },
  drawerStatusText: {
    color: COLORS.success,
    fontSize: 10,
    fontWeight: '700',
  },
});

export default App;
