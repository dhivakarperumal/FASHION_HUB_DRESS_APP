import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import PageContainer from '../Components/PageContainer';
import PageHeader from '../Components/PageHeader';

const SECTIONS = [
  {
    title: 'Information We Collect',
    bullets: [
      'When you create an account or place an order, we may collect your name, email address, phone number, and delivery address.',
      'We keep the information needed to manage your account, orders, and the shopping features you choose to use.',
    ],
  },
  {
    title: 'How We Use Your Information',
    bullets: [
      'We use your information to operate your account, process and deliver orders, and provide customer support.',
      'We use relevant information to maintain features such as your cart and wishlist, keep our services reliable, and meet applicable legal requirements.',
    ],
  },
  {
    title: 'Sharing Your Information',
    bullets: [
      'We do not sell or share your personal information with third parties.',
      'Information is used for store operations such as account management, order processing, delivery, and customer support.',
    ],
  },
  {
    title: 'Website Storage and Cookies',
    bullets: [
      'Your browser may store essential information that helps the website work as expected, such as keeping your session or shopping preferences available.',
      'You can manage cookies and site data through your browser settings. Disabling them may affect some website features.',
    ],
  },
  {
    title: 'How Your Information Is Protected',
    bullets: [
      'We take reasonable steps to protect information handled through our services and limit access to people who need it for store operations.',
      'No electronic storage method can be guaranteed completely secure. Keep your account credentials private and contact us if you suspect unauthorized use.',
    ],
  },
  {
    title: 'Data Retention',
    bullets: [
      'We retain information as needed to manage your account and orders, provide support, resolve issues, and meet applicable legal or operational requirements.',
      'When information is no longer needed for these purposes, it may be deleted or de-identified where appropriate.',
    ],
  },
  {
    title: 'Managing Your Account',
    bullets: [
      'You can review and update your account details from your profile.',
      'Keep your credentials private and contact us if you suspect someone has used your account without permission.',
    ],
  },
  {
    title: 'Your Privacy Choices',
    bullets: [
      'You may contact us to request help correcting or removing personal information associated with your account.',
      'Some information may need to be retained to complete an order, resolve a dispute, or meet legal obligations.',
    ],
  },
  {
    title: "Children's Privacy",
    bullets: [
      'Our services are intended for customers and general audiences. A parent or guardian should supervise a child’s use of the website.',
      'If you believe a child has provided personal information to us, please contact our team so we can review the concern.',
    ],
  },
  {
    title: 'External Links',
    bullets: [
      'Our services may link to external websites or social platforms. Those services have their own privacy practices and policies.',
      'Review an external service’s privacy information before sharing personal information with it.',
    ],
  },
  {
    title: 'Changes to This Policy',
    bullets: [
      'We may update this policy as our website or services change. The latest version will be published here; please review it from time to time.',
    ],
  },
  {
    title: 'Contact Us',
    bullets: [
      'For questions about this policy or your personal information, contact Fashion Hub & Dress Studio at info@fashionhub.com or call +91 98765 43210.',
    ],
  },
];

export default function PrivacyPolicy({ onNavigate }) {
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
        eyebrow="Legal & Trust"
        title="Privacy Policy"
        subtitle="Last updated 15 Dec 2026"
      />

      <PageContainer className="pt-4">
      <View className="rounded-2xl bg-primary p-4">
        <Text className="text-lg font-extrabold text-surface">Your Privacy Matters</Text>
        <Text className="mt-2 text-sm leading-6 text-surface/90">
          Fashion Hub &amp; Dress Studio respects your privacy. This policy
          explains what information we may collect and how we use it to support
          your shopping experience.
        </Text>
      </View>

      <View className="mt-4 gap-3">
        {SECTIONS.map((section, index) => (
          <View
            key={section.title}
            className="rounded-2xl border border-border bg-surface p-4"
          >
            <View className="flex-row items-start">
              <Text className="mr-3 rounded-lg bg-background px-2 py-1 text-xs font-extrabold text-primary">
                {String(index + 1).padStart(2, '0')}
              </Text>
              <Text className="flex-1 text-sm font-extrabold leading-5 text-primary-dark">
                {section.title}
              </Text>
            </View>
            <View className="mt-3 gap-2">
              {section.bullets.map((bullet) => (
                <View key={bullet} className="flex-row items-start">
                  <Text className="mr-2 text-xs font-bold text-secondary">•</Text>
                  <Text className="flex-1 text-xs leading-5 text-text">{bullet}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => onNavigate('Contact')}
        className="mt-5 min-h-12 items-center justify-center rounded-full bg-primary px-5"
      >
        <Text className="text-sm font-bold text-surface">Contact Us</Text>
      </Pressable>
      </PageContainer>
    </ScrollView>
  );
}
