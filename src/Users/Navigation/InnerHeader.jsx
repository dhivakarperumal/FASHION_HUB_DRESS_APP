import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '../Components/PageContainer';
import { colors } from '../../theme/colors';

const HEADER_BG = colors['primary-dark'];
const GOLD_ACTIVE = '#FFD86B';
const ORB_SIZE = 38;
const HEADER_HEIGHT = 64;

export function InnerHeaderAction({
  label,
  count = 0,
  disabled = false,
  active = false,
  onPress,
  children,
}) {
  return (
    <View style={[styles.actionSlot, disabled && styles.actionDisabled]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={count > 0 ? `${label}, ${count} items` : label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        hitSlop={6}
        style={[styles.orbButton, active && styles.orbButtonActive]}
        className="h-full w-full items-center justify-center rounded-full active:opacity-75"
      >
        <View pointerEvents="none" style={styles.iconContent}>
          {children}
        </View>
        {count > 0 ? (
          <View className="absolute -right-0.5 -top-0.5 min-w-4 items-center rounded-full bg-secondary px-1">
            <Text className="text-[9px] font-extrabold text-text">
              {count > 99 ? '99+' : count}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

export default function InnerHeader({
  title,
  subtitle,
  onBack,
  backLabel = 'Go back',
  backDisabled = false,
  rightAction = null,
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.headerRoot,
        { height: insets.top + HEADER_HEIGHT, marginTop: -insets.top },
      ]}
      className="overflow-hidden border-b border-[#D8A940]"
    >
      <PageContainer
        style={{ paddingTop: insets.top }}
        className="min-h-[64px] flex-1 flex-row items-center"
      >
        <InnerHeaderAction
          label={backLabel}
          active
          disabled={backDisabled}
          onPress={onBack}
        >
          <ArrowLeftIcon color={GOLD_ACTIVE} size={18} strokeWidth={2.4} />
        </InnerHeaderAction>

        <View className="ml-3 min-w-0 flex-1">
          <Text
            numberOfLines={1}
            accessibilityRole="header"
            className="font-serif text-[17px] font-extrabold text-white"
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              className="mt-0.5 text-[11px] font-medium text-white/80"
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {rightAction ? (
          <View className="ml-2 flex-row items-center gap-2">
            {rightAction}
          </View>
        ) : null}
      </PageContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRoot: {
    position: 'relative',
    backgroundColor: HEADER_BG,
  },
  actionSlot: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    position: 'relative',
  },
  actionDisabled: {
    opacity: 0.45,
  },
  orbButton: {
    backgroundColor: HEADER_BG,
    borderWidth: 1.25,
    borderColor: 'rgba(227, 203, 147, 0.55)',
  },
  orbButtonActive: {
    backgroundColor: HEADER_BG,
    borderWidth: 1.35,
    borderColor: '#FFD28A',
  },
  iconContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
