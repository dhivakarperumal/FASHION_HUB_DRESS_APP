import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import { colors } from '../../theme/colors';

export default function ConfirmDialog({
  visible,
  title,
  description,
  cancelLabel = 'Cancel',
  confirmLabel = 'Remove',
  busy = false,
  onCancel,
  onConfirm,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!busy) onCancel?.();
      }}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close confirmation dialog"
          disabled={busy}
          onPress={onCancel}
          style={styles.backdrop}
        />
        <View style={styles.dialog}>
          <View style={styles.body}>
            <View style={styles.iconBox}>
              <Trash2Icon color={colors.danger} size={22} strokeWidth={2} />
            </View>
            <Text style={styles.title}>{title}</Text>
            {description ? (
              <Text style={styles.description}>{description}</Text>
            ) : null}
          </View>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              disabled={busy}
              onPress={onCancel}
              style={styles.cancelBtn}
              className="active:bg-[#F7EEF2]"
            >
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              disabled={busy}
              onPress={onConfirm}
              style={styles.confirmBtn}
              className="active:opacity-85"
            >
              {busy ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Trash2Icon color="#FFFFFF" size={16} strokeWidth={2} />
                  <Text style={styles.confirmText}>{confirmLabel}</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(44, 15, 32, 0.55)',
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(122, 40, 78, 0.15)',
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#2C0F20',
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 0.25,
        shadowRadius: 24,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  body: {
    paddingHorizontal: 22,
    paddingVertical: 22,
    backgroundColor: '#FCF8FA',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(184, 50, 50, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#4A1730',
  },
  description: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.muted,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(122, 40, 78, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
  },
  cancelBtn: {
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(122, 40, 78, 0.25)',
    paddingHorizontal: 16,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A1730',
  },
  confirmBtn: {
    minHeight: 42,
    minWidth: 96,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    backgroundColor: colors.danger,
    paddingHorizontal: 18,
  },
  confirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
