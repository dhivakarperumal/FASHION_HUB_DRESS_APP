import React from 'react';
import { View } from 'react-native';

export function SkeletonBlock({ className = '' }) {
  return (
    <View
      accessible={false}
      className={`rounded-md bg-[#EADFE1] ${className}`}
    />
  );
}

export function ProductGridSkeleton({ count = 4, className = '' }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading products"
      className={`flex-row flex-wrap justify-between gap-y-3 ${className}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <View
          key={`product-skeleton-${index}`}
          className="w-[48%] rounded-2xl border border-border bg-surface p-2"
        >
          <SkeletonBlock className="aspect-[3/4] rounded-xl" />
          <SkeletonBlock className="mt-3 h-3 w-3/4" />
          <SkeletonBlock className="mt-2 h-3 w-1/2" />
          <SkeletonBlock className="mt-3 h-4 w-1/3" />
        </View>
      ))}
    </View>
  );
}

export function ItemListSkeleton({ count = 2, className = '' }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading items"
      className={`gap-3 ${className}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <View
          key={`item-skeleton-${index}`}
          className="flex-row items-center rounded-2xl border border-border bg-surface p-3"
        >
          <SkeletonBlock className="h-24 w-20 rounded-xl" />
          <View className="ml-3 flex-1">
            <SkeletonBlock className="h-3 w-3/4" />
            <SkeletonBlock className="mt-2 h-3 w-1/2" />
            <SkeletonBlock className="mt-3 h-4 w-1/3" />
            <SkeletonBlock className="mt-3 h-7 w-24 rounded-full" />
          </View>
        </View>
      ))}
    </View>
  );
}
