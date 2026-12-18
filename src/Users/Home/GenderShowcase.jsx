import React from 'react';
import { ImageBackground, Pressable, Text, View } from 'react-native';

const GENDERS = [
  {
    name: 'Men',
    image: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=88',
  },
  {
    name: 'Women',
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=88',
  },
  {
    name: 'Kids',
    image: 'https://images.unsplash.com/photo-1503919005314-30d93d07d823?auto=format&fit=crop&w=900&q=88',
  },
  {
    name: 'Unisex',
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=88',
  },
];

export default function GenderShowcase({ onNavigate }) {
  return (
    <View className="mt-7">
      <Text className="text-center text-xl font-extrabold text-primary">Shop by Gender</Text>
      <Text className="mb-4 mt-1 text-center text-xs text-muted">Fashion for Every You</Text>
      <View className="flex-row flex-wrap justify-between gap-y-3">
        {GENDERS.map(({ name, image }) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={`Shop ${name}`}
            onPress={() => onNavigate('Shop', { gender: name })}
            className="w-[48.5%] overflow-hidden rounded-2xl border-2 border-secondary bg-surface"
          >
            <ImageBackground
              source={{ uri: image }}
              resizeMode="cover"
              className="h-40 justify-end"
            >
              <View className="bg-primary/75 px-3 py-2.5">
                <Text className="text-center text-sm font-extrabold text-surface">{name}</Text>
              </View>
            </ImageBackground>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
