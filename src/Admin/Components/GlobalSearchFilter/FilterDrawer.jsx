import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SlidersHorizontalIcon from 'lucide-react-native/icons/sliders-horizontal';
import XIcon from 'lucide-react-native/icons/x';
import FilterField from './FilterField';

export default function FilterDrawer({ visible, fields, values, onClose, onApply, onReset }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(values || {});
  const isMobile = width < 768;
  const mobileSheetHeight = Math.round(height * 0.82);

  useEffect(() => {
    if (visible) setDraft(values || {});
  }, [visible, values]);

  const setField = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const selectedCount = fields.filter((field) =>
    draft[field.key] !== undefined && draft[field.key] !== '' && draft[field.key] !== null,
  ).length;

  return (
    <Modal visible={visible} transparent animationType={isMobile ? 'slide' : 'fade'} onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        {!isMobile ? <Pressable accessibilityRole="button" accessibilityLabel="Close filters" className="absolute inset-0" onPress={onClose} /> : null}
        <View
          className={`bg-white ${isMobile ? 'rounded-t-[26px]' : 'h-full self-end border-l border-border'}`}
          style={
            isMobile
              ? { height: mobileSheetHeight, paddingBottom: insets.bottom }
              : { width: Math.min(420, width * 0.92) }
          }
        >
          <View className="flex-row items-center border-b border-border px-5 py-4">
            <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <SlidersHorizontalIcon color="#004D40" size={20} />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-bold text-primary">Advanced Filters</Text>
              <Text className="mt-0.5 text-xs text-muted">Refine your results · {selectedCount} selected</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close filters" onPress={onClose} hitSlop={10}>
              <XIcon color="#71817D" size={22} />
            </Pressable>
          </View>

          <ScrollView
            className="flex-1 px-5 py-4"
            contentContainerClassName="pb-5"
            showsVerticalScrollIndicator
          >
            <View className="gap-5">
              {fields.map((field) => (
                <FilterField
                  key={field.key}
                  field={field}
                  value={draft[field.key]}
                  onChange={(value) => setField(field.key, value)}
                />
              ))}
            </View>
          </ScrollView>

          <View className="flex-row gap-3 border-t border-border px-5 py-4">
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setDraft({});
                onReset();
              }}
              className="h-12 flex-1 items-center justify-center rounded-xl border border-border bg-white"
            >
              <Text className="text-sm font-bold text-primary">Reset</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => onApply(draft)}
              className="h-12 flex-[1.35] items-center justify-center rounded-xl bg-primary"
            >
              <Text className="text-sm font-bold text-white">Apply Filters</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
