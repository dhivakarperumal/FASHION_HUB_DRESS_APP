import React from 'react';
import { View } from 'react-native';

export default function PageContainer({ children, className = '', style }) {
  return (
    <View
      style={style}
      className={`w-full max-w-[1700px] self-center px-[4%] sm:px-[3.5%] lg:px-[3%] ${className}`}
    >
      {children}
    </View>
  );
}
