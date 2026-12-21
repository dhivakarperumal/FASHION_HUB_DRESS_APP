import React from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';

export default function HeaderBackground() {
  return (
    <ImageBackground
      pointerEvents="none"
      source={require('../../Images/header.png')}
      resizeMode="cover"
      style={StyleSheet.absoluteFillObject}
    >
      <View className="absolute inset-0 bg-white/80" />
    </ImageBackground>
  );
}
