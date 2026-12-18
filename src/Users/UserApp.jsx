import React, { useState } from 'react';
import {
  Pressable,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LogOutIcon from 'lucide-react-native/icons/log-out';
import { colors } from '../theme/colors';
import Cart from './Screens/Cart';
import Home from './Home/Home';
import Shop from './Screens/Shop';
import UserBottomBar from './Navigation/UserBottomBar';
import { getAvailableStock, getProductId } from './utils/catalog';

export default function UserApp({ user, onLogout }) {
  const [route, setRoute] = useState('Home');
  const [cartItems, setCartItems] = useState([]);
  const [shopFilters, setShopFilters] = useState({ category: '', gender: '' });
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const navigate = (destination, params) => {
    if (destination === 'Shop') {
      setShopFilters({
        category: params?.category || '',
        gender: params?.gender || '',
      });
    }
    setRoute(destination);
  };

  const addToCart = (product) => {
    const productId = getProductId(product);
    const stock = getAvailableStock(product);
    setCartItems((current) => {
      const existing = current.find((item) => getProductId(item.product) === productId);
      if (stock === 0 || (stock !== null && existing?.quantity >= stock)) {
        return current;
      }
      if (existing) {
        return current.map((item) =>
          getProductId(item.product) === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...current, { product, quantity: 1 }];
    });
  };

  const changeQuantity = (product, change) => {
    const productId = getProductId(product);
    const stock = getAvailableStock(product);
    setCartItems((current) =>
      current
        .map((item) =>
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
        .filter((item) => item.quantity > 0),
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="min-h-[66px] flex-row items-center border-b border-border bg-surface px-4">
        <View className="flex-1">
          <Text className="text-base font-extrabold text-primary">Fashion Hub</Text>
          <Text className="mt-0.5 text-[10px] font-medium text-muted">&amp; Dress Studio</Text>
        </View>
        <Text className="mr-3 text-xs font-semibold text-muted" numberOfLines={1}>
          {user?.name || user?.fullName || user?.username || 'Welcome'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          onPress={onLogout}
          className="h-10 w-10 items-center justify-center rounded-xl bg-background"
        >
          <LogOutIcon color={colors.primary} size={19} strokeWidth={2} />
        </Pressable>
      </View>

      {route === 'Shop' ? (
        <Shop
          key={`${shopFilters.category}-${shopFilters.gender}`}
          initialCategory={shopFilters.category}
          initialGender={shopFilters.gender}
          onAddToCart={addToCart}
        />
      ) : route === 'Cart' ? (
        <Cart
          items={cartItems}
          onChangeQuantity={changeQuantity}
          onContinueShopping={() => navigate('Shop')}
        />
      ) : (
        <Home
          onNavigate={navigate}
          onAddToCart={addToCart}
        />
      )}

      <UserBottomBar
        activeRoute={route}
        cartCount={cartCount}
        onNavigate={navigate}
      />
    </SafeAreaView>
  );
}
