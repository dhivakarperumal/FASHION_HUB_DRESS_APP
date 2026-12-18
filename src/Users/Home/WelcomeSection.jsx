import React from 'react';
import { Text, View } from 'react-native';

export default function WelcomeSection({ user }) {
  const displayName = user?.name || user?.fullName || user?.username || 'there';

  return (
    <View className="mb-5">
      <Text className="text-sm font-semibold text-muted">Welcome, {displayName}</Text>
      <Text className="mt-1 text-2xl font-extrabold text-primary">
        Find your next favorite look.
      </Text>
    </View>
  );
}
