import React, { useCallback, useEffect, useState } from 'react';
import {
  BackHandler,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LogOutIcon from 'lucide-react-native/icons/log-out';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';
import api from '../api';
import { colors as themeColors } from '../theme/colors';
import Cart from './Screens/Cart';
import Account from './Screens/Account';
import Home from './Home/Home';
import Shop from './Screens/Shop';
import Wishlist from './Screens/Wishlist';
import ProductDetails from './Screens/ProductDetails';
import More from './Screens/More';
import About from './Screens/About';
import Contact from './Screens/Contact';
import PrivacyPolicy from './Screens/PrivacyPolicy';
import Checkout from './Screens/Checkout';
import PageContainer from './Components/PageContainer';
import { showToast } from './Components/Toast';
import UserHeader from './Navigation/UserHeader';
import InnerHeader, { InnerHeaderAction } from './Navigation/InnerHeader';
import UserBottomBar from './Navigation/UserBottomBar';
import {
  getProductId,
  getProductImageUri,
  getProductImageUris,
  getProductPrice,
  getVariantAvailableStock,
} from './utils/catalog';
import {
  deleteCachedData,
  ordersMyCacheKey,
  wishlistCacheKey,
} from './utils/screenCache';

function parseList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return value
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);
  }
}

function getWishlistProductId(item) {
  return item?.product_id ?? item?.productId ?? item?.id;
}

function getCartItemKey(product, variant, size) {
  const variantId =
    variant?.id ??
    variant?.variant_id ??
    variant?.colorName ??
    variant?.color ??
    'Default';
  return `${String(getProductId(product))}:${String(variantId)}:${String(
    size || 'Free Size',
  )}`;
}

function normalizeCartItem(item) {
  const productId = item.product_id ?? item.productId ?? item.id;
  const images = parseList(item.images);
  const image = item.image || images[0] || null;
  const color = item.variant_color ?? item.color ?? 'Default';
  const size = item.variant_size ?? item.size ?? 'Free Size';
  const availableStock =
    item.available_stock == null ? null : Number(item.available_stock);
  const product = {
    ...item,
    id: productId,
    product_id: productId,
    name: item.name ?? item.product_name ?? 'Fashion item',
    mrp: item.mrp ?? item.price,
    offer_price: item.offer_price ?? item.price,
    price: item.price ?? item.offer_price,
    image,
    images,
    total_stock: availableStock,
    stock: availableStock,
  };
  const variant = {
    colorName: color,
    color,
    images,
    stock: availableStock,
  };

  return {
    ...item,
    product,
    variant,
    size,
    quantity: Number(item.quantity),
    available_stock: availableStock,
  };
}

const FULL_BLEED_ROUTES = new Set([
  'Shop',
  'Cart',
  'Wishlist',
  'Account',
  'About',
  'Contact',
  'Privacy',
  'Checkout',
]);

const INNER_ROUTES = new Set([
  'ProductDetails',
  'Account',
  'About',
  'Contact',
  'Privacy',
  'Checkout',
]);

const INNER_BACK_FALLBACK = {
  ProductDetails: 'Shop',
  Checkout: 'Cart',
  Account: 'More',
  About: 'More',
  Contact: 'More',
  Privacy: 'More',
};

const INNER_HEADER_META = {
  ProductDetails: {
    title: 'Product Details',
  },
  Account: {
    title: 'My Account',
    subtitle: 'Profile, orders, addresses & security',
  },
  About: {
    title: 'About Us',
    subtitle: 'Our story & craft',
  },
  Contact: {
    title: 'Contact Us',
    subtitle: "We'd love to hear from you.",
  },
  Privacy: {
    title: 'Privacy Policy',
    subtitle: 'Last updated 15 Dec 2026',
  },
  Checkout: {
    title: 'Secure Checkout',
    subtitle: 'Confirm your delivery address and order total.',
  },
};

export default function UserApp({
  user,
  onLogout,
  onUserUpdate,
  onOpenAdmin,
  onRequireLogin,
}) {
  const [route, setRoute] = useState('Home');
  const [accountInitialSection, setAccountInitialSection] = useState('profile');
  const [routeHistory, setRouteHistory] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartActionError, setCartActionError] = useState('');
  const [checkoutNavigationLocked, setCheckoutNavigationLocked] =
    useState(false);
  const [exitConfirmVisible, setExitConfirmVisible] = useState(false);
  const [loginPromptVisible, setLoginPromptVisible] = useState(false);
  const [shopFilters, setShopFilters] = useState({
    category: '',
    gender: '',
    search: '',
  });
  const [wishlistIds, setWishlistIds] = useState(() => new Set());
  const [pendingWishlistIds, setPendingWishlistIds] = useState(() => new Set());
  const [addingCartIds, setAddingCartIds] = useState(() => new Set());
  const [wishlistRefreshKey, setWishlistRefreshKey] = useState(0);
  const [wishlistActionError, setWishlistActionError] = useState('');
  const userId = user?.user_id ?? user?.id;
  const cartCount = cartItems.length;
  const cartFetchVersion = React.useRef(0);
  const pendingWishlistRef = React.useRef(new Set());
  const addingCartRef = React.useRef(new Set());

  const fetchCart = React.useCallback(async () => {
    const requestVersion = ++cartFetchVersion.current;
    if (userId == null) {
      setCartItems([]);
      setCartLoading(false);
      return [];
    }

    setCartLoading(true);
    try {
      const { data } = await api.get(`/cart/${encodeURIComponent(userId)}`);
      if (!Array.isArray(data)) {
        throw new TypeError('The cart response must be a list.');
      }
      if (requestVersion !== cartFetchVersion.current) return null;
      const normalizedItems = data.map(normalizeCartItem);
      setCartItems(normalizedItems);
      setCartActionError('');
      return normalizedItems;
    } catch (error) {
      if (requestVersion === cartFetchVersion.current) {
        setCartActionError(
          error?.message || 'Could not load your cart. Please try again.',
        );
      }
      return null;
    } finally {
      if (requestVersion === cartFetchVersion.current) setCartLoading(false);
    }
  }, [userId]);

  React.useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  React.useEffect(() => {
    let active = true;
    if (userId == null) return undefined;

    api
      .get(`/wishlist/${encodeURIComponent(userId)}`)
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError('The wishlist response must be a list.');
        }
        if (active) {
          setWishlistIds(
            new Set(data.map(getWishlistProductId).filter(Boolean).map(String)),
          );
        }
      })
      .catch(error => {
        if (active && __DEV__) {
          console.warn('[Users] Could not load wishlist indicators:', error);
        }
      });

    return () => {
      active = false;
    };
  }, [userId, wishlistRefreshKey]);

  const navigate = (destination, params) => {
    const target = destination === 'Orders' ? 'Account' : destination;
    if (
      userId == null &&
      ['Cart', 'Wishlist', 'Account', 'Checkout'].includes(target)
    ) {
      setLoginPromptVisible(true);
      return;
    }
    if (route === 'Checkout' && checkoutNavigationLocked && target !== 'Checkout') {
      return;
    }
    if (target === 'Account') {
      setAccountInitialSection(
        destination === 'Orders' ? 'orders' : params?.section || 'profile',
      );
    }
    if (target === 'Shop') {
      setShopFilters({
        category: params?.category || '',
        gender: params?.gender || '',
        search: params?.search || '',
      });
    }
    if (target !== route) {
      if (target === 'Home') {
        setRouteHistory([]);
      } else {
        setRouteHistory(current => {
          const lastRoute = current[current.length - 1];
          const nextHistory =
            lastRoute === route ? current : [...current, route];
          return nextHistory.slice(-25);
        });
      }
    }
    setRoute(target);
  };

  const handleBack = useCallback(() => {
    if (route === 'Checkout' && checkoutNavigationLocked) {
      return;
    }
    if (routeHistory.length > 0) {
      const nextRoute = routeHistory[routeHistory.length - 1];
      setRouteHistory(current => current.slice(0, -1));
      setRoute(nextRoute);
      return;
    }
    setRoute(INNER_BACK_FALLBACK[route] || 'Home');
  }, [checkoutNavigationLocked, route, routeHistory]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (exitConfirmVisible) {
          setExitConfirmVisible(false);
          return true;
        }
        if (route === 'Checkout' && checkoutNavigationLocked) {
          return true;
        }
        if (route !== 'Home') {
          handleBack();
          return true;
        }
        setExitConfirmVisible(true);
        return true;
      },
    );

    return () => subscription.remove();
  }, [checkoutNavigationLocked, exitConfirmVisible, handleBack, route]);

  const handleConfirmExit = () => {
    setExitConfirmVisible(false);
    BackHandler.exitApp();
  };

  const openProduct = product => {
    if (route !== 'ProductDetails') {
      setRouteHistory(current => {
        const lastRoute = current[current.length - 1];
        const nextHistory = lastRoute === route ? current : [...current, route];
        return nextHistory.slice(-25);
      });
    }
    setSelectedProduct(product);
    setRoute('ProductDetails');
  };

  const addToCart = async (
    product,
    variant,
    size,
    requestedQuantity = 1,
    options = {},
  ) => {
    const { silent = false } = options;
    if (userId == null) {
      setLoginPromptVisible(true);
      return false;
    }
    const productId = Number(getProductId(product));
    const quantity = Math.max(1, Math.floor(Number(requestedQuantity) || 1));
    const selectedSize = String(size || '').trim();
    const color = String(variant?.colorName || variant?.color || '').trim();
    if (!Number.isSafeInteger(productId) || productId < 1 || !variant || !color || !selectedSize) {
      const message = 'Choose a valid product color and size before adding it.';
      setCartActionError(message);
      if (!silent) {
        showToast({ type: 'error', title: 'Cannot add to cart', message });
      }
      return false;
    }
    if (quantity > 999) {
      const message = 'The selected quantity exceeds the maximum allowed.';
      setCartActionError(message);
      if (!silent) {
        showToast({ type: 'error', title: 'Cannot add to cart', message });
      }
      return false;
    }

    const stock = getVariantAvailableStock(product, variant, selectedSize);
    const itemKey = getCartItemKey(product, variant, selectedSize);
    const existing = cartItems.find(
      item => getCartItemKey(item.product, item.variant, item.size) === itemKey,
    );
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (stock === 0 || (stock !== null && nextQuantity > stock)) {
      const message =
        stock === 0
          ? 'This selected color and size is out of stock.'
          : `Only ${stock} item${stock === 1 ? '' : 's'} available in this option.`;
      setCartActionError(message);
      if (!silent) {
        showToast({ type: 'warning', title: 'Stock limit', message });
      }
      return false;
    }

    const price = getProductPrice(product);
    const mrp = Number(product?.mrp ?? product?.price ?? price) || price;
    const images = getProductImageUris(product, variant);
    const image = images[0] || getProductImageUri(product, variant);
    const offerPercentage =
      Number(product?.offer_percentage ?? product?.discountPercentage) ||
      (mrp > 0 ? Math.max(0, ((mrp - price) / mrp) * 100) : 0);
    const body = {
      user_id: userId,
      product_id: productId,
      name: product?.name || 'Fashion item',
      variant_color: color,
      variant_size: selectedSize,
      color,
      size: selectedSize,
      image,
      images,
      mrp,
      offer_price: price,
      offer_percentage: offerPercentage,
      category: product?.category || '',
      ratings: Number(product?.rating ?? product?.ratings) || 0,
      email: user?.email || '',
      price,
      total_price: price * nextQuantity,
      quantity: nextQuantity,
    };

    const productIdKey = String(productId);
    if (addingCartRef.current.has(productIdKey)) {
      return false;
    }
    addingCartRef.current.add(productIdKey);
    setAddingCartIds(current => new Set(current).add(productIdKey));
    setCartActionError('');
    try {
      if (existing) {
        await api.put(`/cart/${encodeURIComponent(existing.id)}`, {
          quantity: nextQuantity,
        });
      } else {
        await api.post('/cart', body);
      }
      const updated = Boolean(await fetchCart());
      if (updated && !silent) {
        showToast({
          type: 'success',
          title: 'Added to cart',
          message: existing
            ? `${product?.name || 'Item'} quantity updated in your bag.`
            : `${product?.name || 'Item'} added to your bag.`,
        });
      }
      return updated;
    } catch (error) {
      const message =
        error?.message || 'Could not add this item to your cart. Please retry.';
      setCartActionError(message);
      if (!silent) {
        showToast({ type: 'error', title: 'Cart update failed', message });
      }
      return false;
    } finally {
      addingCartRef.current.delete(productIdKey);
      setAddingCartIds(current => {
        if (!current.has(productIdKey)) return current;
        const next = new Set(current);
        next.delete(productIdKey);
        return next;
      });
    }
  };

  const buyNow = async (product, variant, size, quantity) => {
    const added = await addToCart(product, variant, size, quantity);
    if (added) setRoute('Cart');
    return added;
  };

  const changeQuantity = async (cartItem, change) => {
    const nextQuantity = cartItem.quantity + change;
    if (nextQuantity < 1) return false;
    setCartActionError('');
    try {
      await api.put(`/cart/${encodeURIComponent(cartItem.id)}`, {
        quantity: nextQuantity,
      });
      const updated = Boolean(await fetchCart());
      if (updated) {
        showToast({
          type: 'success',
          title: 'Cart updated',
          message: `${cartItem?.product?.name || 'Item'} quantity set to ${nextQuantity}.`,
        });
      }
      return updated;
    } catch (error) {
      const message =
        error?.message || 'Could not update the cart quantity. Please retry.';
      setCartActionError(message);
      showToast({ type: 'error', title: 'Cart update failed', message });
      return false;
    }
  };

  const removeCartItem = async cartItem => {
    setCartActionError('');
    try {
      await api.delete(`/cart/${encodeURIComponent(cartItem.id)}`);
      const updated = Boolean(await fetchCart());
      if (updated) {
        showToast({
          type: 'info',
          title: 'Removed from cart',
          message: `${cartItem?.product?.name || 'Item'} removed from your bag.`,
        });
      }
      return updated;
    } catch (error) {
      const message =
        error?.message || 'Could not remove this cart item. Please retry.';
      setCartActionError(message);
      showToast({ type: 'error', title: 'Remove failed', message });
      return false;
    }
  };

  const toggleWishlist = async product => {
    if (userId == null) {
      setLoginPromptVisible(true);
      return;
    }
    const rawProductId = getProductId(product);
    const productId = Number(rawProductId);
    if (!Number.isSafeInteger(productId) || productId < 1 || userId == null) {
      const message = 'Unable to update this item in your wishlist.';
      setWishlistActionError(message);
      showToast({ type: 'error', title: 'Wishlist failed', message });
      return;
    }

    const productIdKey = String(productId);
    if (pendingWishlistRef.current.has(productIdKey)) {
      return;
    }
    pendingWishlistRef.current.add(productIdKey);
    setPendingWishlistIds(current => new Set(current).add(productIdKey));
    setWishlistActionError('');
    const itemName = product?.name || 'Item';
    try {
      if (wishlistIds.has(productIdKey)) {
        await api.delete(
          `/wishlist/${encodeURIComponent(userId)}/${productId}`,
        );
        setWishlistIds(current => {
          const next = new Set(current);
          next.delete(productIdKey);
          return next;
        });
        showToast({
          type: 'info',
          title: 'Removed from wishlist',
          message: `${itemName} removed from your wishlist.`,
        });
      } else {
        const variants = parseList(product.variants);
        const variant =
          variants.find(item => item && typeof item === 'object') || {};
        const colors = parseList(
          product.selectedColors ?? product.colors ?? product.color,
        );
        const sizes = [
          ...parseList(variant.selectedSizes),
          ...parseList(variant.sizes),
          ...parseList(product.available_sizes),
          ...parseList(product.selectedSizes),
        ];
        const image = getProductImageUri(product);
        const images = parseList(product.images)
          .map(item =>
            typeof item === 'string'
              ? item
              : item?.url || item?.path || item?.src,
          )
          .filter(Boolean);
        const price = getProductPrice(product);
        const mrp = Number(product.mrp ?? price) || price;
        const color =
          variant.colorName || variant.color || colors[0] || 'Default';
        const size =
          sizes[0] || Object.keys(variant.sizesStock || {})[0] || 'Free Size';

        await api.post('/wishlist', {
          user_id: userId,
          product_id: productId,
          name: product.name || '',
          variant_color: String(color),
          variant_size: String(size),
          image,
          images: images.length ? images : image ? [image] : [],
          mrp,
          offer_price: price,
          offer_percentage:
            mrp > 0 ? Math.max(0, ((mrp - price) / mrp) * 100) : 0,
          category: product.category || '',
          ratings: Number(product.rating) || 0,
          email: user?.email || '',
          price,
        });
        setWishlistIds(current => new Set(current).add(productIdKey));
        showToast({
          type: 'success',
          title: 'Added to wishlist',
          message: `${itemName} saved to your wishlist.`,
        });
      }
      deleteCachedData(wishlistCacheKey(userId));
      setWishlistRefreshKey(current => current + 1);
    } catch (error) {
      const message =
        error?.message || 'Could not update your wishlist. Please try again.';
      setWishlistActionError(message);
      showToast({ type: 'error', title: 'Wishlist failed', message });
    } finally {
      pendingWishlistRef.current.delete(productIdKey);
      setPendingWishlistIds(current => {
        if (!current.has(productIdKey)) return current;
        const next = new Set(current);
        next.delete(productIdKey);
        return next;
      });
    }
  };

  const wishlistCount = wishlistIds.size;
  const isInnerRoute = INNER_ROUTES.has(route);
  const innerHeaderMeta = INNER_HEADER_META[route];
  const innerHeaderTitle =
    route === 'ProductDetails'
      ? String(selectedProduct?.name || '').trim() || 'Product Details'
      : innerHeaderMeta?.title || route;

  return (
    <SafeAreaView
      className="flex-1 bg-background"
      edges={isInnerRoute ? ['top', 'bottom'] : ['top']}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />
      {isInnerRoute ? (
        <InnerHeader
          title={innerHeaderTitle}
          subtitle={innerHeaderMeta?.subtitle}
          onBack={handleBack}
          backDisabled={route === 'Checkout' && checkoutNavigationLocked}
          rightAction={
            route === 'ProductDetails' ? (
              <InnerHeaderAction
                label="Cart"
                count={cartCount}
                idPrefix="inner_hdr_cart"
                active
                onPress={() => navigate('Cart')}
              >
                <ShoppingCartIcon color="#FFD86B" size={18} strokeWidth={2.2} />
              </InnerHeaderAction>
            ) : null
          }
        />
      ) : (
        <UserHeader
          user={user}
          onNavigate={navigate}
          onOpenProduct={openProduct}
          onLogout={onLogout}
          onOpenAdmin={onOpenAdmin}
        />
      )}
      {wishlistActionError ? (
        <View className="border-b border-danger/20 bg-danger/5 px-4 py-2">
          <Text accessibilityRole="alert" className="text-xs text-danger">
            {wishlistActionError}
          </Text>
        </View>
      ) : null}
      {cartActionError ? (
        <View className="border-b border-danger/20 bg-danger/5 px-4 py-2">
          <Text accessibilityRole="alert" className="text-xs text-danger">
            {cartActionError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={fetchCart}
            className="mt-1 self-start"
          >
            <Text className="text-xs font-bold text-primary">Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <View className="flex-1">
        {FULL_BLEED_ROUTES.has(route) ? (
          route === 'Shop' ? (
            <Shop
              key={`${shopFilters.category}-${shopFilters.gender}-${shopFilters.search}`}
              initialCategory={shopFilters.category}
              initialGender={shopFilters.gender}
              initialSearch={shopFilters.search}
              onAddToCart={addToCart}
              onBuyNow={buyNow}
              onOpenProduct={openProduct}
              onToggleWishlist={toggleWishlist}
              wishlistIds={wishlistIds}
              pendingWishlistIds={pendingWishlistIds}
              addingCartIds={addingCartIds}
            />
          ) : route === 'Cart' ? (
            <Cart
              items={cartItems}
              isLoading={cartLoading}
              error={cartActionError}
              onChangeQuantity={changeQuantity}
              onRemoveItem={removeCartItem}
              onContinueShopping={() => navigate('Shop')}
              onContinueToCheckout={() => navigate('Checkout')}
              onRetry={fetchCart}
            />
          ) : route === 'Checkout' ? (
            <Checkout
              items={cartItems}
              isLoading={cartLoading}
              cartError={cartActionError}
              onRetryCart={fetchCart}
              onChangeQuantity={changeQuantity}
              onRemoveItem={removeCartItem}
              user={user}
              onNavigationLockChange={setCheckoutNavigationLocked}
              onOrderComplete={() => {
                deleteCachedData(ordersMyCacheKey(userId));
                setCheckoutNavigationLocked(false);
                setAccountInitialSection('orders');
                setRouteHistory(['Home']);
                setRoute('Account');
                fetchCart();
              }}
            />
          ) : route === 'Wishlist' ? (
            <Wishlist
              userId={userId}
              onAddToCart={addToCart}
              onBuyNow={buyNow}
              onOpenProduct={openProduct}
              onToggleWishlist={toggleWishlist}
              pendingWishlistIds={pendingWishlistIds}
              onNavigate={navigate}
              refreshKey={wishlistRefreshKey}
              onRefreshIndicators={() =>
                setWishlistRefreshKey(current => current + 1)
              }
            />
          ) : route === 'Account' ? (
            <Account
              user={user}
              initialSection={accountInitialSection}
              onNavigate={navigate}
              onLogout={onLogout}
              onUserUpdate={onUserUpdate}
              onSectionChange={setAccountInitialSection}
            />
          ) : route === 'About' ? (
            <About onNavigate={navigate} />
          ) : route === 'Contact' ? (
            <Contact />
          ) : (
            <PrivacyPolicy onNavigate={navigate} />
          )
        ) : (
          <PageContainer className="flex-1">
            {route === 'More' ? (
              <More
                user={user}
                onNavigate={navigate}
                onLogout={onLogout}
                onUserUpdate={onUserUpdate}
              />
            ) : route === 'ProductDetails' ? (
              <ProductDetails
                initialProduct={selectedProduct}
                onBack={handleBack}
                onAddToCart={addToCart}
                onBuyNow={buyNow}
                onToggleWishlist={toggleWishlist}
                onOpenProduct={openProduct}
                onRequireLogin={onRequireLogin}
                user={user}
                isWishlisted={wishlistIds.has(
                  String(getProductId(selectedProduct)),
                )}
                isWishlistPending={pendingWishlistIds.has(
                  String(getProductId(selectedProduct)),
                )}
                isAddingToCart={addingCartIds.has(
                  String(getProductId(selectedProduct)),
                )}
                wishlistIds={wishlistIds}
                pendingWishlistIds={pendingWishlistIds}
                addingCartIds={addingCartIds}
              />
            ) : (
              <Home
                onNavigate={navigate}
                onAddToCart={addToCart}
                onBuyNow={buyNow}
                onOpenProduct={openProduct}
                onToggleWishlist={toggleWishlist}
                wishlistIds={wishlistIds}
                pendingWishlistIds={pendingWishlistIds}
                addingCartIds={addingCartIds}
              />
            )}
          </PageContainer>
        )}
      </View>

      {!isInnerRoute ? (
        <UserBottomBar
          activeRoute={route}
          cartCount={cartCount}
          wishlistCount={wishlistCount}
          onNavigate={navigate}
        />
      ) : null}

      <Modal
        visible={loginPromptVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setLoginPromptVisible(false)}
      >
        <View style={styles.loginPromptOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel login prompt"
            onPress={() => setLoginPromptVisible(false)}
            style={styles.loginPromptBackdrop}
          />
          <View
            accessibilityRole="alertdialog"
            accessibilityLabel="Login required"
            style={styles.loginPromptDialog}
          >
            <View style={styles.loginPromptBody}>
              <View style={styles.loginPromptIconBox}>
                <ShoppingCartIcon
                  color={themeColors.primary}
                  size={22}
                  strokeWidth={2}
                />
              </View>
              <Text style={styles.loginPromptTitle}>Please log in to continue</Text>
              <Text style={styles.loginPromptDescription}>
                Sign in to view your cart, wishlist, and account, or to save items.
              </Text>
            </View>
            <View style={styles.loginPromptActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                onPress={() => setLoginPromptVisible(false)}
                style={styles.loginPromptCancelBtn}
              >
                <Text style={styles.loginPromptCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Log in"
                onPress={() => {
                  setLoginPromptVisible(false);
                  onRequireLogin?.();
                }}
                style={styles.loginPromptConfirmBtn}
              >
                <Text style={styles.loginPromptConfirmText}>Log in</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={exitConfirmVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setExitConfirmVisible(false)}
      >
        <View style={styles.exitOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel exit"
            onPress={() => setExitConfirmVisible(false)}
            style={styles.exitBackdrop}
          />
          <View
            accessibilityRole="alertdialog"
            accessibilityLabel="Exit app confirmation"
            style={styles.exitDialog}
          >
            <View style={styles.exitBody}>
              <View style={styles.exitIconBox}>
                <LogOutIcon color={themeColors.primary} size={22} strokeWidth={2} />
              </View>
              <Text style={styles.exitTitle}>Exit Fashion Hub?</Text>
              <Text style={styles.exitDescription}>
                Are you sure you want to close the app?
              </Text>
            </View>
            <View style={styles.exitActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Stay in app"
                onPress={() => setExitConfirmVisible(false)}
                style={styles.exitCancelBtn}
                className="active:bg-[#F7EEF2]"
              >
                <Text style={styles.exitCancelText}>Stay</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Exit app"
                onPress={handleConfirmExit}
                style={styles.exitConfirmBtn}
                className="active:opacity-85"
              >
                <LogOutIcon color="#FFFFFF" size={16} strokeWidth={2} />
                <Text style={styles.exitConfirmText}>Exit App</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loginPromptOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  loginPromptBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(44, 15, 32, 0.55)',
  },
  loginPromptDialog: {
    width: '100%',
    maxWidth: 360,
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(122, 40, 78, 0.15)',
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#2C0F20',
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 0.25,
        shadowRadius: 24,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  loginPromptBody: {
    paddingHorizontal: 22,
    paddingVertical: 22,
    backgroundColor: '#FCF8FA',
  },
  loginPromptIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(122, 40, 78, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  loginPromptTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#4A1730',
  },
  loginPromptDescription: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    color: themeColors.muted,
  },
  loginPromptActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(122, 40, 78, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
  },
  loginPromptCancelBtn: {
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(122, 40, 78, 0.25)',
    paddingHorizontal: 16,
  },
  loginPromptCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A1730',
  },
  loginPromptConfirmBtn: {
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: themeColors.primary,
    paddingHorizontal: 18,
  },
  loginPromptConfirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  exitOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  exitBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(44, 15, 32, 0.55)',
  },
  exitDialog: {
    width: '100%',
    maxWidth: 360,
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(122, 40, 78, 0.15)',
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#2C0F20',
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 0.25,
        shadowRadius: 24,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  exitBody: {
    paddingHorizontal: 22,
    paddingVertical: 22,
    backgroundColor: '#FCF8FA',
  },
  exitIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(122, 40, 78, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  exitTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#4A1730',
  },
  exitDescription: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    color: themeColors.muted,
  },
  exitActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(122, 40, 78, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
  },
  exitCancelBtn: {
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(122, 40, 78, 0.25)',
    paddingHorizontal: 16,
  },
  exitCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A1730',
  },
  exitConfirmBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    backgroundColor: themeColors.primary,
    paddingHorizontal: 18,
  },
  exitConfirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
