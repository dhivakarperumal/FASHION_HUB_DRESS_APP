import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

export default function FilterField({ field, value, onChange }) {
  if (field.type === 'select') {
    return (
      <View>
        <Text className="mb-2 text-xs font-bold text-primary">{field.label}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(field.options || []).map((option) => {
            const selected = String(value ?? '') === String(option.value ?? '');
            return (
              <Pressable
                key={String(option.value)}
                onPress={() => onChange(option.value)}
                className={`mr-2 rounded-xl border px-3 py-2.5 ${selected ? 'border-primary bg-primary' : 'border-border bg-white'}`}
              >
                <Text className={`text-xs font-semibold ${selected ? 'text-white' : 'text-muted'}`}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  return (
    <View>
      <Text className="mb-2 text-xs font-bold text-primary">{field.label}</Text>
      <TextInput
        value={value == null ? '' : String(value)}
        onChangeText={onChange}
        placeholder={field.placeholder || field.label}
        keyboardType={field.type === 'number' ? 'numeric' : 'default'}
        className="h-11 rounded-xl border border-border bg-white px-3 text-sm text-text"
      />
    </View>
  );
}
