import React from 'react';
import { ImageBackground, Pressable, Text, View } from 'react-native';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';

export default function ImagePageHeader({
  title,
  subtitle,
  onBack,
  backLabel = 'Go back',
  children,
}) {
  const insets = useSafeAreaInsets();

  return (
    <ImageBackground
      source={require('../../Images/header.png')}
      resizeMode="cover"
      className="mb-4 w-full overflow-hidden border-b-[3px] border-secondary"
    >
      <View pointerEvents="none" className="absolute inset-0 bg-primary-dark/60" />
      <View
        className="min-h-[68px] flex-row items-center gap-3 px-4 pb-2.5"
        style={{ paddingTop: insets.top + 10 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          className="h-10 w-10 shrink-0 items-center justify-center rounded-full border border-secondary/70 bg-primary-dark/40"
        >
          <ArrowLeftIcon color={colors['secondary-light']} size={19} />
        </Pressable>
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} className="font-serif text-lg font-bold text-surface">
            {title}
          </Text>
          {!!subtitle && (
            <Text numberOfLines={1} className="mt-0.5 text-[11px] font-medium text-surface/80">
              {subtitle}
            </Text>
          )}
        </View>
        {!!children && <View className="shrink-0">{children}</View>}
      </View>
    </ImageBackground>
  );
}
