import React from 'react';
import { Pressable, Text, View } from 'react-native';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import { colors } from '../../theme/colors';

export default function PageHeader({
  title,
  subtitle,
  onBack,
  backLabel = 'Go back',
  children,
}) {
  return (
    <View className="mb-4 flex-row items-center rounded-3xl border border-border bg-surface px-4 py-4 shadow-sm">
      <Pressable
        accessibilityLabel={backLabel}
        accessibilityRole="button"
        className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-primary"
        onPress={onBack}
      >
        <ArrowLeftIcon color={colors.surface} size={19} />
      </Pressable>
      <View className="min-w-0 flex-1">
        <Text className="text-lg font-extrabold text-text">{title}</Text>
        {!!subtitle && <Text className="mt-0.5 text-xs text-muted">{subtitle}</Text>}
      </View>
      {!!children && <View className="ml-3 shrink-0">{children}</View>}
    </View>
  );
}
