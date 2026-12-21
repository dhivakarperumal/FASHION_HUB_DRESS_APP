import React from 'react';
import { ImageBackground, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HouseIcon from 'lucide-react-native/icons/house';
import HeartIcon from 'lucide-react-native/icons/heart';
import EllipsisIcon from 'lucide-react-native/icons/ellipsis';
import Flower2Icon from 'lucide-react-native/icons/flower-2';
import LeafIcon from 'lucide-react-native/icons/leaf';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';

const TABS = [
  { route: 'Home', label: 'Home', Icon: HouseIcon },
  { route: 'Shop', label: 'Shop', Icon: ShoppingBagIcon },
  { route: 'Cart', label: 'Cart', Icon: ShoppingCartIcon },
  { route: 'Wishlist', label: 'Wishlist', Icon: HeartIcon },
  { route: 'More', label: 'More', Icon: EllipsisIcon },
];

function CountBadge({ count }) {
  if (count < 1) return null;

  return (
    <View className="absolute -right-2 -top-2 min-w-4 items-center rounded-full bg-[#F2C94C] px-1">
      <Text className="text-[9px] font-extrabold text-[#4A0034]">
        {count > 99 ? '99+' : count}
      </Text>
    </View>
  );
}

export default function UserBottomBar({
  activeRoute,
  cartCount,
  wishlistCount,
  onNavigate,
}) {
  const insets = useSafeAreaInsets();
  const cartSelected = activeRoute === 'Cart';

  return (
    <View
      className="absolute bottom-0 left-0 right-0 z-50 items-center px-2"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      <View className="w-full rounded-[46px] bg-[#FFF7FB] p-1 shadow-xl shadow-[#4A0034]/30">
        <View className="relative w-full">
          <ImageBackground
            source={require('../../Images/mobilebg.png')}
            resizeMode="cover"
            className="h-[92px] overflow-hidden rounded-[42px] border-2 border-[#D8A940] bg-[#4A0034]"
          >
            <View
              pointerEvents="none"
              className="absolute inset-0 rounded-[40px] bg-[#3D002D]/75"
            />
            <View
              pointerEvents="none"
              className="absolute bottom-1 left-0 top-1 w-[54px] items-center justify-center opacity-40"
            >
              <LeafIcon color="#F1A2CA" size={42} />
              <Flower2Icon color="#F5C45A" size={25} />
            </View>
            <View
              pointerEvents="none"
              className="absolute bottom-1 right-0 top-1 w-[54px] items-center justify-center opacity-40"
            >
              <LeafIcon color="#F1A2CA" size={42} />
              <Flower2Icon color="#F5C45A" size={25} />
            </View>
            <View className="h-full flex-row items-center px-1">
              {TABS.map(({ route, label, Icon }) => {
                if (route === 'Cart') {
                  return <View key={route} className="h-full flex-1" />;
                }

                const selected =
                  route === 'More'
                    ? ['More', 'Account'].includes(activeRoute)
                    : activeRoute === route;
                const count = route === 'Wishlist' ? wishlistCount : 0;

                return (
                  <Pressable
                    key={route}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    accessibilityState={{ selected }}
                    onPress={() => onNavigate(route)}
                    className="h-full min-w-0 flex-1 items-center justify-end pb-2"
                  >
                    <View
                      className={`h-[46px] w-[46px] items-center justify-center rounded-full border ${
                        selected
                          ? 'border-[#E7B63D] bg-[#650044]/90'
                          : 'border-[#A6297C]/80 bg-[#4A0034]/75'
                      }`}
                    >
                      <View className="relative">
                        <Icon
                          color={selected ? '#FFD94A' : '#FFFFFF'}
                          size={25}
                          strokeWidth={2}
                        />
                        <CountBadge count={count} />
                      </View>
                    </View>
                    <Text
                      className={`mt-1 text-[11px] font-semibold ${
                        selected ? 'text-[#FFD94A]' : 'text-white'
                      }`}
                    >
                      {label}
                    </Text>
                    <View
                      className={`mt-1 h-[3px] w-8 rounded-full ${
                        selected ? 'bg-[#FFD94A]' : 'bg-transparent'
                      }`}
                    />
                  </Pressable>
                );
              })}
            </View>
          </ImageBackground>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cart"
            accessibilityState={{ selected: cartSelected }}
            onPress={() => onNavigate('Cart')}
            className="absolute -top-6 left-1/2 z-10 -ml-[49px] h-[98px] w-[98px] items-center justify-center rounded-full border-[3px] border-[#FFE28A] bg-[#70004D] shadow-xl shadow-[#4A0034]/60"
          >
            <View className="absolute inset-[5px] rounded-full border-2 border-[#D8A940]" />
            <View className="relative items-center">
              <View className="relative">
                <ShoppingCartIcon
                  color={cartSelected ? '#FFE28A' : '#FFFFFF'}
                  size={33}
                  strokeWidth={2}
                />
                <CountBadge count={cartCount} />
              </View>
              <Text
                className={`mt-1 text-[13px] font-semibold ${
                  cartSelected ? 'text-[#FFE28A]' : 'text-white'
                }`}
              >
                Cart
              </Text>
            </View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
