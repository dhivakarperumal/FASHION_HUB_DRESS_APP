import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

export default function AuthBrandHeader() {
  return (
    <View style={styles.header} className="mb-6 items-center">
      <View className="h-[118px] w-[118px] items-center justify-center rounded-[34px] border-2 border-secondary bg-surface shadow-lg">
        <Image
          source={require('../Images/logo.jpeg')}
          className="h-[108px] w-[108px] rounded-[29px]"
          resizeMode="cover"
          accessible={false}
        />
      </View>
      <Text className="mt-4 font-serif text-[42px] font-black leading-[48px] text-primary-dark">
        Fashion Hub
      </Text>
      <View className="mt-2 flex-row items-center">
        <View className="h-px w-16 bg-secondary" />
        <Text className="mx-3 text-sm font-semibold text-muted">
          &amp; Dress Studio
        </Text>
        <View className="h-px w-16 bg-secondary" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 210,
    flexShrink: 0,
  },
});
