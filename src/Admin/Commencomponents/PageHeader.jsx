import React from 'react';
import { Pressable, Text, View } from 'react-native';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import HeaderBackground from './HeaderBackground';
import { colors } from '../../theme/colors';

export default function PageHeader({
  title,
  subtitle,
  eyebrow,
  onBack,
  backLabel = 'Go back',
  variant = 'surface',
  children,
}) {
  const isDark = variant === 'dark';

  return (
    <View
      className={`relative mb-5 w-full overflow-hidden rounded-3xl ${
        isDark
          ? 'bg-primary-dark shadow-md'
          : 'border border-border bg-surface shadow-sm'
      }`}
    >
      <HeaderBackground />
      {isDark ? (
        <>
          <View
            pointerEvents="none"
            className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/45"
          />
          <View
            pointerEvents="none"
            className="absolute -bottom-16 right-6 h-36 w-36 rounded-full border-[18px] border-secondary/15"
          />
        </>
      ) : null}

      <View className="z-10 min-h-[76px] flex-row items-center gap-3 px-4 py-3.5">
        <Pressable
          accessibilityLabel={backLabel}
          accessibilityRole="button"
          className={`h-11 w-11 shrink-0 items-center justify-center rounded-2xl border active:opacity-75 ${
            isDark
              ? 'border-white/15 bg-white/10'
              : 'border-border bg-background'
          }`}
          onPress={onBack}
        >
          <ArrowLeftIcon
            color={isDark ? colors.surface : colors.primary}
            size={19}
          />
        </Pressable>

        <View className="min-w-0 flex-1">
          {!!eyebrow && (
            <Text
              numberOfLines={1}
              className={`mb-0.5 text-[10px] font-extrabold uppercase tracking-[1.2px] ${
                isDark ? 'text-secondary-light' : 'text-secondary-dark'
              }`}
            >
              {eyebrow}
            </Text>
          )}
          <Text
            numberOfLines={1}
            className={`text-[19px] font-extrabold tracking-tight ${
              isDark ? 'text-white' : 'text-primary-dark'
            }`}
          >
            {title}
          </Text>
          {!!subtitle && (
            <Text
              numberOfLines={2}
              className={`mt-0.5 text-xs leading-[17px] ${
                isDark ? 'text-[#E6CCD6]' : 'text-muted'
              }`}
            >
              {subtitle}
            </Text>
          )}
        </View>

        {!!children && <View className="shrink-0">{children}</View>}
      </View>
    </View>
  );
}
