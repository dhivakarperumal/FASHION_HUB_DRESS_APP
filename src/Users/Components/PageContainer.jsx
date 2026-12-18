import React from 'react';
import { View } from 'react-native';

export default function PageContainer({ children, className = '' }) {
  return (
    <View
      className={`w-full max-w-[1700px] self-center px-[6%] sm:px-[5%] lg:px-[3%] ${className}`}
    >
      {children}
    </View>
  );
}
