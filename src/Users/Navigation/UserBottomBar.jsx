import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HouseIcon from 'lucide-react-native/icons/house';
import HeartIcon from 'lucide-react-native/icons/heart';
import EllipsisIcon from 'lucide-react-native/icons/ellipsis';
import ClipboardListIcon from 'lucide-react-native/icons/clipboard-list';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';
import PageContainer from '../Components/PageContainer';

const TABS = [
  { route: 'Home', label: 'Home', Icon: HouseIcon },
  { route: 'Shop', label: 'Shop', Icon: ShoppingBagIcon },
  { route: 'Cart', label: 'Cart', Icon: ShoppingCartIcon },
  { route: 'Orders', label: 'Orders', Icon: ClipboardListIcon },
  { route: 'Wishlist', label: 'Wishlist', Icon: HeartIcon },
  { route: 'More', label: 'More', Icon: EllipsisIcon },
];

export default function UserBottomBar({ activeRoute, cartCount, wishlistCount, onNavigate }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="absolute bottom-0 left-0 right-0 border-t-2 border-[#D8A940] bg-[#4A0034] pt-1"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      <PageContainer className="flex-row justify-around gap-1 py-2">
        {TABS.map(({ route, label, Icon }) => {
          const selected = route === 'More'
            ? ['More', 'Account'].includes(activeRoute)
            : activeRoute === route;
          return (
            <Pressable
              key={route}
              accessibilityRole="button"
              accessibilityLabel={route === 'Orders' ? 'My Orders' : label}
              accessibilityHint={
                route === 'Orders'
                  ? 'Opens your order history in My Account.'
                  : undefined
              }
              accessibilityState={{ selected }}
              onPress={() => onNavigate(route)}
              className={`min-h-[64px] min-w-0 flex-1 items-center justify-center rounded-[17px] border px-0.5 py-2 ${
                selected
                  ? 'border-[#FFE28A] bg-[#FFE28A]'
                  : 'border-[#9B126B] bg-[#4A0034]/50'
              }`}
            >
              <View className="relative">
                <Icon
                  color={selected ? '#4A0034' : '#FFFFFF'}
                  size={route === 'Cart' ? 21 : 19}
                  strokeWidth={2}
                />
                {route === 'Cart' && cartCount > 0 ? (
                  <View className="absolute -right-2 -top-2 min-w-4 items-center rounded-full bg-[#F2C94C] px-1">
                    <Text className="text-[9px] font-extrabold text-[#4A0034]">
                      {cartCount > 99 ? '99+' : cartCount}
                    </Text>
                  </View>
                ) : null}
                {route === 'Wishlist' && wishlistCount > 0 ? (
                  <View className="absolute -right-2 -top-2 min-w-4 items-center rounded-full bg-[#F2C94C] px-1">
                    <Text className="text-[9px] font-extrabold text-[#4A0034]">
                      {wishlistCount > 99 ? '99+' : wishlistCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                className={`mt-1 text-[9px] font-bold ${
                  selected ? 'text-[#4A0034]' : 'text-white'
                }`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </PageContainer>
    </View>
  );
}
