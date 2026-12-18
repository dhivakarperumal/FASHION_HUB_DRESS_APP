import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HouseIcon from 'lucide-react-native/icons/house';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';
import { colors } from '../../theme/colors';

const TABS = [
  { route: 'Home', label: 'Home', Icon: HouseIcon },
  { route: 'Shop', label: 'Shop', Icon: ShoppingBagIcon },
  { route: 'Cart', label: 'Bag', Icon: ShoppingCartIcon },
];

export default function UserBottomBar({ activeRoute, cartCount, onNavigate }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="absolute bottom-0 left-0 right-0 flex-row justify-around border-t border-border bg-surface px-3 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      {TABS.map(({ route, label, Icon }) => {
        const selected = activeRoute === route;
        return (
          <Pressable
            key={route}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onNavigate(route)}
            className="min-h-12 min-w-20 items-center justify-center"
          >
            <View>
              <Icon color={selected ? colors.primary : colors.muted} size={21} strokeWidth={2} />
              {route === 'Cart' && cartCount > 0 ? (
                <View className="absolute -right-2 -top-2 min-w-4 items-center rounded-full bg-secondary px-1">
                  <Text className="text-[9px] font-extrabold text-text">
                    {cartCount > 99 ? '99+' : cartCount}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text className={`mt-1 text-[10px] font-bold ${selected ? 'text-primary' : 'text-muted'}`}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
