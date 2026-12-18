import React from 'react';
import { Image, ImageBackground, Pressable, Text, View } from 'react-native';
import ClipboardListIcon from 'lucide-react-native/icons/clipboard-list';
import SearchIcon from 'lucide-react-native/icons/search';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '../Components/PageContainer';

const HEADER_WHITE = '#FFFFFF';

function HeaderAction({ label, count, onPress, children }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}, ${count} items` : label}
      onPress={onPress}
      className="relative h-10 w-10 items-center justify-center rounded-full border border-[#FFE28A] active:opacity-70"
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
  onNavigate,
}) {
  const insets = useSafeAreaInsets();

  return (
    <ImageBackground
      source={require('../../Images/mobilebg.png')}
      resizeMode="cover"
      accessible={false}
      style={{ height: insets.top + 64, marginTop: -insets.top }}
      className="border-b border-[#D8A940]"
    >
      <PageContainer
        style={{ paddingTop: insets.top }}
        className="min-h-[64px] flex-1 flex-row items-center"
      >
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
            <Text
              numberOfLines={1}
              className="font-serif text-[15px] font-extrabold text-white"
            >
              Fashion Hub
            </Text>
            <Text
              numberOfLines={1}
              className="font-serif text-[10px] font-semibold text-white"
            >
              &amp; Dress Studio
            </Text>
          </View>
        </Pressable>

        <View className="ml-2 flex-row items-center gap-2">
          <HeaderAction label="Search products" onPress={() => onNavigate('Shop')}>
            <SearchIcon color={HEADER_WHITE} size={19} strokeWidth={2} />
          </HeaderAction>
          <HeaderAction
            label="My orders"
            onPress={() => onNavigate('Account', { section: 'orders' })}
          >
            <ClipboardListIcon color={HEADER_WHITE} size={19} strokeWidth={2} />
          </HeaderAction>
          <HeaderAction
            label={user?.name || user?.username ? `My account, ${user.name || user.username}` : 'My account'}
            onPress={() => onNavigate('Account')}
          >
            {user?.name || user?.username ? (
              <Text className="text-lg font-extrabold text-white">
                {(user.name || user.username).trim().charAt(0).toUpperCase()}
              </Text>
            ) : (
              <UserRoundIcon color={HEADER_WHITE} size={19} strokeWidth={2} />
            )}
          </HeaderAction>
      </View>
      </PageContainer>
    </ImageBackground>
  );
}
