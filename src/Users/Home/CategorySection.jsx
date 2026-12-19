import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import api from '../../api';
import { getCategoryImage } from './homeImages';
import { SkeletonBlock } from '../Components/Skeleton';

export default function CategorySection({ onNavigate }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/categories');
        if (!Array.isArray(data)) {
          throw new TypeError('The categories response must be an array.');
        }
        const availableCategories = data.filter(
          (category) =>
            category?.name &&
            String(category.status || 'Active').toLowerCase() === 'active',
        );
        if (active) setCategories(availableCategories);
      } catch (requestError) {
        if (active) {
          setError(requestError?.message || 'Could not load categories.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCategories();
    return () => {
      active = false;
    };
  }, [retryKey]);

  return (
    <View className="mt-7">
      <View className="mb-4">
        <Text className="text-xl font-extrabold text-primary">Shop by category</Text>
        <Text className="mt-1 text-xs text-muted">
          Find the perfect look for every style and occasion.
        </Text>
      </View>

      {loading ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading categories"
          className="flex-row gap-3"
        >
          <SkeletonBlock className="h-28 w-56 rounded-2xl" />
          <SkeletonBlock className="h-28 w-56 rounded-2xl" />
        </View>
      ) : error ? (
        <View className="rounded-2xl border border-danger/20 bg-surface p-4">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable
            accessibilityRole="button"
              onPress={() => {
                setLoading(true);
                setError('');
                setRetryKey((current) => current + 1);
              }}
            className="mt-3 self-start"
          >
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : categories.length ? (
        <ScrollView
          horizontal
          contentContainerClassName="gap-3"
          showsHorizontalScrollIndicator={false}
        >
          {categories.map((category, index) => (
            <CategoryCard
              key={category.id ?? `${category.name}-${index}`}
              category={category}
              onPress={() => onNavigate('Shop', { category: category.name })}
            />
          ))}
        </ScrollView>
      ) : (
        <View className="rounded-2xl bg-surface p-4">
          <Text className="text-sm text-muted">No active categories are available yet.</Text>
        </View>
      )}
    </View>
  );
}

function CategoryCard({ category, onPress }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = getCategoryImage(category);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Shop ${category.name}`}
      onPress={onPress}
      className="w-[132px] overflow-hidden rounded-2xl border border-border bg-surface"
    >
      {imageUri && !imageFailed ? (
        <Image
          source={{ uri: imageUri }}
          className="h-28 w-full bg-[#F6ECEF]"
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          accessible
          accessibilityLabel={category.name}
        />
      ) : (
        <View className="h-28 items-center justify-center bg-[#F6ECEF]">
          <Text className="text-xs font-semibold text-muted">Fashion Hub</Text>
        </View>
      )}
      <View className="min-h-10 justify-center border-t border-border px-2 py-2">
        <Text numberOfLines={1} className="text-center text-xs font-bold text-text">
          {category.name}
        </Text>
      </View>
    </Pressable>
  );
}
