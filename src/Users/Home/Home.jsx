import React from 'react';
import { ScrollView } from 'react-native';
import BannerSection from './BannerSection';
import CategorySection from './CategorySection';
import FeaturedSection from './FeaturedSection';
import WelcomeSection from './WelcomeSection';

export default function Home({ onNavigate, onAddToCart, user }) {
  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-4 pb-28 pt-5"
      showsVerticalScrollIndicator={false}
    >
      <WelcomeSection user={user} />
      <BannerSection onNavigate={onNavigate} />
      <CategorySection onNavigate={onNavigate} />
      <FeaturedSection onNavigate={onNavigate} onAddToCart={onAddToCart} />
    </ScrollView>
  );
}
