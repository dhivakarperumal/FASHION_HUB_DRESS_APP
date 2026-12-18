import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import ClipboardListIcon from 'lucide-react-native/icons/clipboard-list';
import HeartIcon from 'lucide-react-native/icons/heart';
import SearchIcon from 'lucide-react-native/icons/search';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import { colors } from '../../theme/colors';

function HeaderAction({ label, count, onPress, children }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}, ${count} items` : label}
      onPress={onPress}
      className="relative h-10 w-9 items-center justify-center rounded-full active:opacity-70"
    >
      {children}
      {count > 0 ? (
        <View className="absolute right-0 top-0 min-w-4 items-center rounded-full bg-secondary px-1">
          <Text className="text-[9px] font-extrabold text-text">
            {count > 99 ? '99+' : count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function UserHeader({
  user,
  cartCount,
  wishlistCount,
  onNavigate,
}) {
  return (
    <View className="min-h-[64px] flex-row items-center border-b border-border bg-surface px-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go to Fashion Hub home"
        onPress={() => onNavigate('Home')}
        className="min-w-0 flex-1 flex-row items-center"
      >
        <Image
          source={require('../../Images/logo.jpeg')}
          className="h-10 w-10 rounded-xl"
          resizeMode="cover"
          accessible={false}
        />
        <View className="ml-2 min-w-0 flex-1">
          <Text numberOfLines={1} className="text-[13px] font-extrabold text-primary">
            Fashion Hub
          </Text>
          <Text numberOfLines={1} className="text-[9px] font-medium text-muted">
            &amp; Dress Studio
          </Text>
        </View>
      </Pressable>

      <View className="ml-1 flex-row items-center">
        <HeaderAction label="Search products" onPress={() => onNavigate('Shop')}>
          <SearchIcon color={colors.primary} size={19} strokeWidth={2} />
        </HeaderAction>
        <HeaderAction label="My orders" onPress={() => onNavigate('Orders')}>
          <ClipboardListIcon color={colors.primary} size={19} strokeWidth={2} />
        </HeaderAction>
        <HeaderAction label="Shopping cart" count={cartCount} onPress={() => onNavigate('Cart')}>
          <ShoppingCartIcon color={colors.primary} size={19} strokeWidth={2} />
        </HeaderAction>
        <HeaderAction label="Wishlist" count={wishlistCount} onPress={() => onNavigate('Wishlist')}>
          <HeartIcon color={colors.primary} size={19} strokeWidth={2} />
        </HeaderAction>
        <HeaderAction
          label={user?.name || user?.username ? `My account, ${user.name || user.username}` : 'My account'}
          onPress={() => onNavigate('Account')}
        >
          {user?.name || user?.username ? (
            <Text className="text-sm font-extrabold text-primary">
              {(user.name || user.username).trim().charAt(0).toUpperCase()}
            </Text>
          ) : (
            <UserRoundIcon color={colors.primary} size={19} strokeWidth={2} />
          )}
        </HeaderAction>
      </View>
    </View>
  );
}
