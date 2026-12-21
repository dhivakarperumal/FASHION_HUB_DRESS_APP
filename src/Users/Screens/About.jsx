import React, { useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import PageContainer from '../Components/PageContainer';
import PageHeader from '../Components/PageHeader';

const REASONS = [
  ['Premium Quality', 'Only the finest for you.'],
  ['Trendy Designs', 'Stay stylish always.'],
  ['Elegant Style', 'Looks for every occasion.'],
  ['Fast Delivery', 'Fashion delivered to your doorstep.'],
];

const VALUES = ['Quality First', 'Customer Happiness', 'Fashion for Everyone'];
const TEAM = [
  ['Arjun Mehta', 'Founder & CEO'],
  ['Priya Shah', 'Creative Head'],
  ['Nisha Rao', 'Design Head'],
  ['Rahul Verma', 'Operations Head'],
];

export default function About({ onNavigate }) {
  const [refreshing, setRefreshing] = useState(false);

  const refreshContent = async () => {
    setRefreshing(true);
    await Promise.resolve();
    setRefreshing(false);
  };

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="pb-10"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refreshContent} />
      }
    >
      <PageHeader
        eyebrow="Fashion Hub Studio"
        title="About Us"
        subtitle="Our story, values & craft."
      />

      <PageContainer className="pt-4">
      <View className="overflow-hidden rounded-2xl border border-secondary bg-surface">
        <Image
          source={{
            uri: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1100&q=88',
          }}
          className="h-52 w-full bg-background"
          resizeMode="cover"
          accessible
          accessibilityLabel="A refined gown at Fashion Hub and Dress Studio"
        />
        <View className="p-4">
          <Text className="text-xl font-extrabold text-primary">Our Story</Text>
          <Text className="mt-3 text-sm leading-6 text-text">
            Fashion Hub &amp; Dress Studio was born from a passion for fashion
            and a dream to bring the finest styles to you. We believe every
            outfit tells a story, and we are here to help you express your
            unique style with elegance and grace.
          </Text>
          <Text className="mt-3 text-sm leading-6 text-text">
            From timeless classics to contemporary favourites, our collection
            is curated with love, quality, and attention to every detail.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate('Shop')}
            className="mt-4 min-h-11 items-center justify-center self-start rounded-full bg-primary px-5"
          >
            <Text className="text-sm font-bold text-surface">Explore Collection</Text>
          </Pressable>
        </View>
      </View>

      <Text className="mb-3 mt-7 text-center text-xl font-extrabold text-primary">
        Why Choose Us
      </Text>
      <View className="flex-row flex-wrap justify-between gap-y-3">
        {REASONS.map(([title, description]) => (
          <View
            key={title}
            className="w-[48.5%] min-h-28 justify-center rounded-2xl border border-secondary/50 bg-surface p-3"
          >
            <View className="h-8 w-8 items-center justify-center rounded-full bg-primary">
              <Text className="text-sm font-bold text-secondary">✦</Text>
            </View>
            <Text className="mt-2 text-sm font-bold text-primary">{title}</Text>
            <Text className="mt-1 text-xs text-muted">{description}</Text>
          </View>
        ))}
      </View>

      <View className="mt-7 rounded-2xl bg-surface p-4">
        <Text className="text-xl font-extrabold text-primary">Our Values</Text>
        <Text className="mt-2 text-sm leading-6 text-text">
          At Fashion Hub, we are committed to quality, style, and customer
          satisfaction. Our values guide us to deliver the best fashion
          experience for every customer.
        </Text>
        <View className="mt-3 gap-2">
          {VALUES.map((value) => (
            <View key={value} className="flex-row items-center">
              <Text className="mr-2 text-sm font-bold text-secondary">✓</Text>
              <Text className="text-sm font-semibold text-primary-dark">{value}</Text>
            </View>
          ))}
        </View>
        <Image
          source={{
            uri: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1100&q=88',
          }}
          className="mt-4 h-44 w-full rounded-xl bg-background"
          resizeMode="cover"
          accessible
          accessibilityLabel="Fashion racks inside the studio"
        />
      </View>

      <View className="mt-7 rounded-2xl bg-surface p-4">
        <Text className="text-center text-xl font-extrabold text-primary">Our Team</Text>
        <Text className="mt-1 text-center text-xs leading-5 text-muted">
          A passionate team dedicated to bringing style and elegance to your wardrobe.
        </Text>
        <View className="mt-4 flex-row flex-wrap justify-between gap-y-3">
          {TEAM.map(([name, role]) => (
            <View
              key={name}
              className="w-[48.5%] items-center rounded-xl border border-border px-2 py-4"
            >
              <View className="h-12 w-12 items-center justify-center rounded-full bg-primary">
                <Text className="text-base font-bold text-surface">
                  {name.split(' ').map((part) => part[0]).join('')}
                </Text>
              </View>
              <Text className="mt-2 text-center text-xs font-bold text-primary">{name}</Text>
              <Text className="mt-1 text-center text-[10px] text-muted">{role}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className="mt-7 rounded-2xl bg-primary px-4 py-6">
        <Text className="text-center text-lg font-bold italic text-secondary-light">
          Thank you for being part of our journey!
        </Text>
      </View>
      </PageContainer>
    </ScrollView>
  );
}
