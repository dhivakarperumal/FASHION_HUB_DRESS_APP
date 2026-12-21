import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

export default function AuthBrandHeader() {
  return (
    <View
      style={styles.header}
      className="mb-5 flex-row items-center rounded-[22px] border border-secondary-light/60 bg-primary-dark px-4 py-4 shadow-sm"
    >
      <View className="h-[64px] w-[64px] overflow-hidden rounded-[20px] border border-secondary-light/60 bg-surface">
        <Image
          source={require('../Images/logo.jpeg')}
          className="h-full w-full"
          resizeMode="cover"
          accessible={false}
        />
      </View>
      <View className="ml-4 flex-1">
        <Text className="text-xl font-extrabold text-surface">Fashion Hub</Text>
        <Text className="mt-1 text-xs font-semibold text-secondary-light">
          &amp; Dress Studio
        </Text>
        <Text className="mt-2 text-[10px] leading-4 text-surface/75">
          Secure account access for customers and administrators.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 112,
    flexShrink: 0,
  },
});
