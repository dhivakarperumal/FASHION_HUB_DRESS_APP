import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import CheckIcon from 'lucide-react-native/icons/check';
import CircleAlertIcon from 'lucide-react-native/icons/circle-alert';
import { colors } from '../../theme/colors';

export default function OrderStatusDialog({ dialog, onClose }) {
  const isError = dialog?.tone === 'error';

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={Boolean(dialog)}
    >
      <View className="flex-1 items-center justify-center bg-black/55 px-6">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss order status message"
          className="absolute inset-0"
          onPress={onClose}
        />
        <View className="w-full max-w-[420px] rounded-3xl border border-border bg-surface p-6 shadow-2xl">
          <View className={`h-14 w-14 items-center justify-center self-center rounded-full ${
            isError ? 'bg-danger/10' : 'bg-success/10'
          }`}>
            {isError
              ? <CircleAlertIcon color={colors.danger} size={26} />
              : <CheckIcon color={colors.success} size={27} strokeWidth={2.5} />}
          </View>
          <Text className={`mt-4 text-center text-xl font-black ${
            isError ? 'text-danger' : 'text-text'
          }`}>
            {dialog?.title || 'Order updated'}
          </Text>
          <Text className="mt-2 text-center text-sm leading-6 text-muted">
            {dialog?.message || ''}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close order status message"
            onPress={onClose}
            className={`mt-6 h-12 items-center justify-center rounded-xl active:opacity-80 ${
              isError ? 'bg-danger' : 'bg-primary'
            }`}
          >
            <Text className="text-sm font-extrabold text-surface">OK</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
