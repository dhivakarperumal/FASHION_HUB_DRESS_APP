import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import XIcon from 'lucide-react-native/icons/x';

export default function ActiveFilterChips({ fields, values, onRemove }) {
  const chips = fields
    .filter((field) => values[field.key] !== undefined && values[field.key] !== '' && values[field.key] !== null)
    .map((field) => {
      const option = field.options?.find((item) => String(item.value) === String(values[field.key]));
      return { field, label: `${field.label}: ${option?.label || values[field.key]}` };
    });

  if (!chips.length) return null;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-2">
      {chips.map(({ field, label }) => (
        <View key={field.key} className="mr-2 flex-row items-center rounded-full bg-primary/10 px-3 py-1.5">
          <Text numberOfLines={1} className="max-w-52 text-xs font-semibold text-primary">{label}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${field.label} filter`}
            onPress={() => onRemove(field.key)}
            hitSlop={8}
            className="ml-1"
          >
            <XIcon color="#004D40" size={14} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
