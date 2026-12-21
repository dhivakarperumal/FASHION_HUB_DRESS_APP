import React from 'react';
import { View } from 'react-native';
import { SkeletonText } from '../../Components/Skeleton';

function FieldSkeleton({ multiline = false }) {
  return (
    <View>
      <SkeletonText className="mb-2 h-3 w-2/5" />
      <SkeletonText className={multiline ? 'h-20 w-full rounded-xl' : 'h-12 w-full rounded-xl'} />
    </View>
  );
}

function HomeSectionsSkeleton() {
  return (
    <View className="mt-4 gap-3">
      <View className="flex-row items-center px-2">
        <SkeletonText className="h-3 flex-1" />
        <SkeletonText className="h-3 w-14" />
        <SkeletonText className="h-3 w-20" />
      </View>
      {[0, 1, 2, 3].map(index => (
        <View
          key={index}
          className="min-h-[74px] flex-row items-center rounded-xl border border-border p-3"
        >
          <SkeletonText className="h-8 w-8 rounded-full" />
          <View className="mx-3 flex-1">
            <SkeletonText className="h-3 w-3/4" />
            <SkeletonText className="mt-2 h-3 w-1/2" />
          </View>
          <SkeletonText className="h-10 w-12 rounded-lg" />
          <SkeletonText className="ml-2 h-10 w-[68px] rounded-lg" />
        </View>
      ))}
      <View className="flex-row justify-end border-t border-border pt-4">
        <SkeletonText className="h-11 w-32 rounded-xl" />
      </View>
    </View>
  );
}

function TaxSettingsSkeleton() {
  return (
    <View className="gap-5">
      <View className="min-h-16 flex-row items-center justify-between rounded-xl border border-border px-4 py-3">
        <View className="flex-1 gap-2">
          <SkeletonText className="h-3 w-2/5" />
          <SkeletonText className="h-3 w-4/5" />
        </View>
        <SkeletonText className="ml-3 h-7 w-12 rounded-full" />
      </View>
      <FieldSkeleton />
      <View className="gap-2">
        <SkeletonText className="mb-1 h-3 w-2/5" />
        <SkeletonText className="h-14 w-full rounded-xl" />
        <SkeletonText className="h-14 w-full rounded-xl" />
      </View>
      <View className="flex-row justify-end gap-2 border-t border-border pt-4">
        <SkeletonText className="h-11 w-20 rounded-xl" />
        <SkeletonText className="h-11 w-36 rounded-xl" />
      </View>
    </View>
  );
}

function ReceiptSettingsSkeleton() {
  return (
    <>
      <View className="gap-4 rounded-2xl border border-border bg-surface p-4">
        <View>
          <SkeletonText className="mb-2 h-3 w-1/4" />
          <View className="min-h-28 flex-row items-center gap-3 rounded-xl border border-border p-3">
            <SkeletonText className="h-20 w-24 rounded-lg" />
            <View className="flex-1 gap-3">
              <SkeletonText className="h-10 w-28 rounded-lg" />
              <SkeletonText className="h-3 w-3/4" />
            </View>
          </View>
        </View>
        <FieldSkeleton />
        <FieldSkeleton multiline />
        <FieldSkeleton />
        <FieldSkeleton />
        <FieldSkeleton />
        <FieldSkeleton multiline />
        <View className="flex-row justify-end gap-2 border-t border-border pt-4">
          <SkeletonText className="h-11 w-32 rounded-xl" />
          <SkeletonText className="h-11 w-28 rounded-xl" />
        </View>
      </View>
      <View className="gap-4 rounded-2xl border border-border bg-surface p-4">
        <SkeletonText className="h-5 w-2/5" />
        <SkeletonText className="h-3 w-4/5" />
        <View className="items-center gap-2 border-b border-border pb-4">
          <SkeletonText className="h-5 w-1/2" />
          <SkeletonText className="h-3 w-3/4" />
        </View>
        {[0, 1, 2, 3, 4].map(index => (
          <View key={index} className="flex-row justify-between">
            <SkeletonText className="h-3 w-1/3" />
            <SkeletonText className="h-3 w-1/4" />
          </View>
        ))}
      </View>
    </>
  );
}

function DeliverySettingsSkeleton() {
  return (
    <>
      <View className="gap-4 rounded-2xl border border-border bg-surface p-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 gap-2">
            <SkeletonText className="h-4 w-2/5" />
            <SkeletonText className="h-3 w-4/5" />
          </View>
          <SkeletonText className="ml-3 h-10 w-32 rounded-lg" />
        </View>
        <View className="flex-row gap-3">
          <View className="flex-1"><FieldSkeleton /></View>
          <View className="flex-1"><FieldSkeleton /></View>
        </View>
        <View className="flex-row flex-wrap gap-3">
          {[0, 1, 2, 3].map(index => (
            <View key={index} className="w-[48%]">
              <FieldSkeleton />
            </View>
          ))}
        </View>
        <SkeletonText className="h-3 w-4/5" />
        <SkeletonText className="h-10 w-full rounded-lg" />
        <SkeletonText className="h-14 w-full rounded-xl" />
        <FieldSkeleton />
        <FieldSkeleton />
      </View>
      <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
        <SkeletonText className="h-4 w-2/5" />
        <SkeletonText className="h-3 w-full" />
        <SkeletonText className="h-3 w-4/5" />
      </View>
      <SkeletonText className="h-16 w-full rounded-xl" />
      <View className="flex-row justify-end gap-2">
        <SkeletonText className="h-11 w-20 rounded-xl" />
        <SkeletonText className="h-11 w-36 rounded-xl" />
      </View>
    </>
  );
}

function CodeSettingsSkeleton() {
  return (
    <>
      <View className="gap-4 rounded-2xl border border-border bg-surface p-4">
        <SkeletonText className="h-3 w-full" />
        <SkeletonText className="h-3 w-4/5" />
        <FieldSkeleton />
        <View>
          <SkeletonText className="mb-2 h-3 w-1/4" />
          <View className="flex-row gap-2">
            {[0, 1, 2].map(index => (
              <SkeletonText key={index} className="h-10 w-28 rounded-lg" />
            ))}
          </View>
        </View>
      </View>
      {[0, 1, 2, 3, 4, 5].map(index => (
        <View key={index} className="gap-3 rounded-2xl border border-border bg-surface p-4">
          <SkeletonText className="h-4 w-2/5" />
          <View className="flex-row gap-3">
            <View className="flex-1"><FieldSkeleton /></View>
            <View className="w-24"><FieldSkeleton /></View>
          </View>
          <SkeletonText className="h-10 w-full rounded-lg" />
        </View>
      ))}
      <View className="flex-row justify-end gap-2">
        <SkeletonText className="h-11 w-20 rounded-xl" />
        <SkeletonText className="h-11 w-44 rounded-xl" />
      </View>
    </>
  );
}

const SKELETONS = {
  home: HomeSectionsSkeleton,
  tax: TaxSettingsSkeleton,
  receipt: ReceiptSettingsSkeleton,
  delivery: DeliverySettingsSkeleton,
  codes: CodeSettingsSkeleton,
};

export default function SettingsFormSkeleton({ variant }) {
  const Skeleton = SKELETONS[variant];
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading settings form"
      className="gap-4"
    >
      <Skeleton />
    </View>
  );
}
