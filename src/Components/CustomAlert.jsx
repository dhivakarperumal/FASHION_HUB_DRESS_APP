import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import InfoIcon from 'lucide-react-native/icons/info';
import { colors } from '../theme/colors';

let activeAlertHandler = null;
const pendingAlerts = [];

function showCustomAlert(title, message, buttons, options = {}) {
  const alert = {
    title: title == null ? '' : String(title),
    message: message == null ? '' : String(message),
    buttons: Array.isArray(buttons) && buttons.length ? buttons : [{ text: 'OK' }],
    options: options || {},
  };
  if (activeAlertHandler) {
    activeAlertHandler(alert);
  } else {
    pendingAlerts.push(alert);
  }
}

const Alert = { alert: showCustomAlert };

export default Alert;

export function CustomAlertProvider({ children }) {
  const [currentAlert, setCurrentAlert] = useState(null);
  const queuedAlerts = useRef([]);

  const show = useCallback(alert => {
    setCurrentAlert(current => {
      if (current) {
        queuedAlerts.current.push(alert);
        return current;
      }
      return alert;
    });
  }, []);

  useEffect(() => {
    activeAlertHandler = show;
    pendingAlerts.splice(0).forEach(show);
    return () => {
      if (activeAlertHandler === show) {
        activeAlertHandler = null;
      }
    };
  }, [show]);

  const dismiss = useCallback(() => {
    setCurrentAlert(queuedAlerts.current.shift() || null);
    currentAlert?.options?.onDismiss?.();
  }, [currentAlert]);

  const dismissFromBackOrBackdrop = useCallback(() => {
    if (currentAlert?.options?.cancelable) dismiss();
  }, [currentAlert, dismiss]);

  const runButton = button => {
    dismiss();
    button.onPress?.();
  };

  return (
    <>
      {children}
      <Modal
        visible={Boolean(currentAlert)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={dismissFromBackOrBackdrop}
      >
        <View style={styles.overlay}>
          {currentAlert?.options?.cancelable ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss alert"
              onPress={dismiss}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View pointerEvents="none" style={StyleSheet.absoluteFill} />
          )}
          {currentAlert ? (
            <View
              accessibilityRole="alertdialog"
              accessibilityLabel={currentAlert.title || 'Alert'}
              style={styles.dialog}
            >
              <View style={styles.heading}>
                <View style={styles.iconWrap}>
                  <InfoIcon color={colors.primary} size={21} strokeWidth={2.2} />
                </View>
                <Text style={styles.title}>{currentAlert.title || 'Notice'}</Text>
              </View>
              {currentAlert.message ? (
                <Text style={styles.message}>{currentAlert.message}</Text>
              ) : null}
              <View style={styles.actions}>
                {currentAlert.buttons.map((button, index) => {
                  const isCancel = button.style === 'cancel';
                  const isDestructive = button.style === 'destructive';
                  return (
                    <Pressable
                      key={`${button.text || 'button'}-${index}`}
                      accessibilityRole="button"
                      accessibilityLabel={button.text || 'OK'}
                      onPress={() => runButton(button)}
                      style={[
                        styles.button,
                        isCancel ? styles.cancelButton : null,
                        isDestructive ? styles.destructiveButton : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.buttonText,
                          isCancel ? styles.cancelText : null,
                        ]}
                      >
                        {button.text || 'OK'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(32, 12, 24, 0.62)',
  },
  dialog: {
    width: '100%',
    maxWidth: 440,
    padding: 22,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E8DAD4',
    backgroundColor: '#FFFFFF',
    elevation: 18,
    shadowColor: '#2C0F20',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3E3EC',
  },
  title: {
    flex: 1,
    marginLeft: 12,
    color: '#4A1730',
    fontSize: 18,
    fontWeight: '800',
  },
  message: {
    marginTop: 16,
    color: '#59474F',
    fontSize: 14,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 24,
  },
  button: {
    minWidth: 88,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#4A1730',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#E8DAD4',
    backgroundColor: '#FFF9F5',
  },
  destructiveButton: {
    backgroundColor: '#B83232',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  cancelText: {
    color: '#4A1730',
  },
});
