import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import ShowcaseHeading from './ShowcaseHeading';

const GENDERS = [
  {
    name: 'Men',
    image: require('../../Images/mobilemen.png'),
  },
  {
    name: 'Women',
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=88',
  },
  {
    name: 'Kids',
    image: require('../../Images/mobilekids.png'),
  },
  {
    name: 'Unisex',
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=88',
  },
];

export default function GenderShowcase({ onNavigate }) {
  return (
    <View className="mt-7">
      <ShowcaseHeading
        title="Shop by Gender"
        subtitle="Fashion for Every You"
      />
      <View className="flex-row flex-wrap justify-between gap-y-3">
        {GENDERS.map(({ name, image }) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={`Shop ${name}`}
            onPress={() => onNavigate('Shop', { gender: name })}
            className="w-[48.5%] overflow-hidden rounded-2xl border-2 border-secondary bg-surface"
          >
            <View accessibilityIgnoresInvertColors className="h-40 justify-end">
              <Image
                source={typeof image === 'number' ? image : { uri: image }}
                resizeMode="cover"
                style={styles.cardImage}
              />
              <View className="bg-primary/75 px-3 py-2.5">
                <Text className="text-center text-sm font-extrabold text-surface">{name}</Text>
              </View>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
});
