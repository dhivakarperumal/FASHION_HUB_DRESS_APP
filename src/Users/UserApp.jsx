import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../api';
import Cart from './Screens/Cart';
import Account from './Screens/Account';
import Home from './Home/Home';
import Shop from './Screens/Shop';
import Wishlist from './Screens/Wishlist';
import Orders from './Screens/Orders';
import More from './Screens/More';
import About from './Screens/About';
import Contact from './Screens/Contact';
import PrivacyPolicy from './Screens/PrivacyPolicy';
import UserHeader from './Navigation/UserHeader';
import UserBottomBar from './Navigation/UserBottomBar';
import {
  getAvailableStock,
  getProductId,
  getProductImageUri,
  getProductPrice,
} from './utils/catalog';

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

export default function UserApp({ user, onLogout }) {
  const [route, setRoute] = useState('Home');
  const [cartItems, setCartItems] = useState([]);
  const [shopFilters, setShopFilters] = useState({ category: '', gender: '' });
  const [wishlistIds, setWishlistIds] = useState(() => new Set());
  const [wishlistRefreshKey, setWishlistRefreshKey] = useState(0);
  const [wishlistActionError, setWishlistActionError] = useState('');
  const userId = user?.user_id ?? user?.id;
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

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
    if (destination === 'Shop') {
      setShopFilters({
        category: params?.category || '',
        gender: params?.gender || '',
      });
    }
    setRoute(destination);
  };

  const addToCart = product => {
    const productId = getProductId(product);
    const stock = getAvailableStock(product);
    setCartItems(current => {
      const existing = current.find(
        item => getProductId(item.product) === productId,
      );
      if (stock === 0 || (stock !== null && existing?.quantity >= stock)) {
        return current;
      }
      if (existing) {
        return current.map(item =>
          getProductId(item.product) === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...current, { product, quantity: 1 }];
    });
  };

  const buyNow = product => {
    addToCart(product);
    setRoute('Cart');
  };

  const changeQuantity = (product, change) => {
    const productId = getProductId(product);
    const stock = getAvailableStock(product);
    setCartItems(current =>
      current
        .map(item =>
          getProductId(item.product) === productId
            ? {
                ...item,
                quantity: Math.min(
                  item.quantity + change,
                  stock === null ? Number.POSITIVE_INFINITY : stock,
                ),
              }
            : item,
        )
        .filter(item => item.quantity > 0),
    );
  };

  const toggleWishlist = async product => {
    const rawProductId = getProductId(product);
    const productId = Number(rawProductId);
    if (!Number.isSafeInteger(productId) || productId < 1 || userId == null) {
      setWishlistActionError('Unable to update this item in your wishlist.');
      return;
    }

    setWishlistActionError('');
    try {
      if (wishlistIds.has(String(productId))) {
        await api.delete(
          `/wishlist/${encodeURIComponent(userId)}/${productId}`,
        );
        setWishlistIds(current => {
          const next = new Set(current);
          next.delete(String(productId));
          return next;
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
        setWishlistIds(current => new Set(current).add(String(productId)));
      }
      setWishlistRefreshKey(current => current + 1);
    } catch (error) {
      setWishlistActionError(
        error?.message || 'Could not update your wishlist. Please try again.',
      );
    }
  };

  const wishlistCount = wishlistIds.size;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <UserHeader user={user} onNavigate={navigate} />
      {wishlistActionError ? (
        <View className="border-b border-danger/20 bg-danger/5 px-4 py-2">
          <Text accessibilityRole="alert" className="text-xs text-danger">
            {wishlistActionError}
          </Text>
        </View>
      ) : null}

      {route === 'Shop' ? (
        <Shop
          key={`${shopFilters.category}-${shopFilters.gender}`}
          initialCategory={shopFilters.category}
          initialGender={shopFilters.gender}
          onAddToCart={addToCart}
          onBuyNow={buyNow}
          onToggleWishlist={toggleWishlist}
          wishlistIds={wishlistIds}
        />
      ) : route === 'Cart' ? (
        <Cart
          items={cartItems}
          onChangeQuantity={changeQuantity}
          onContinueShopping={() => navigate('Shop')}
        />
      ) : route === 'Wishlist' ? (
        <Wishlist
          userId={userId}
          onAddToCart={addToCart}
          onBuyNow={buyNow}
          onToggleWishlist={toggleWishlist}
          onNavigate={navigate}
          refreshKey={wishlistRefreshKey}
        />
      ) : route === 'Account' ? (
        <Account user={user} onNavigate={navigate} />
      ) : route === 'Orders' ? (
        <Orders onNavigate={navigate} />
      ) : route === 'More' ? (
        <More user={user} onNavigate={navigate} onLogout={onLogout} />
      ) : route === 'About' ? (
        <About onNavigate={navigate} />
      ) : route === 'Contact' ? (
        <Contact />
      ) : route === 'Privacy' ? (
        <PrivacyPolicy onNavigate={navigate} />
      ) : (
        <Home
          onNavigate={navigate}
          onAddToCart={addToCart}
          onBuyNow={buyNow}
          onToggleWishlist={toggleWishlist}
          wishlistIds={wishlistIds}
        />
      )}

      <UserBottomBar
        activeRoute={route}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        onNavigate={navigate}
      />
    </SafeAreaView>
  );
}
