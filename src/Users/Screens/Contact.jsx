import React, { useState } from 'react';
import {
  Linking,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';
import PageContainer from '../Components/PageContainer';
import { showToast } from '../Components/Toast';

const CONTACT_DETAILS = [
  {
    title: 'Call Us',
    detail: '+91 98765 43210',
    note: 'Mon - Sat: 9:00 AM - 8:00 PM',
    url: 'tel:+919876543210',
  },
  {
    title: 'Email Us',
    detail: 'info@fashionhub.com',
    note: 'We reply within 24 hours',
    url: 'mailto:info@fashionhub.com',
  },
  {
    title: 'Visit Us',
    detail: '78/3 Cherry Street, Tiruppur - 641601',
    note: 'Visit our store and explore the latest collections.',
    url: 'https://maps.google.com/?q=Fashion+Hub+Dress+Studio+Tiruppur',
  },
];

const FAQS = [
  ['What are your store timings?', 'Our store is open from Monday to Saturday, 9:00 AM to 8:00 PM.'],
  ['Do you offer home delivery?', 'Yes, we offer home delivery across Tiruppur and nearby locations. Availability and charges may vary by address.'],
  ['Can I return or exchange a product?', 'Unused products with original tags and packaging may be exchanged within 7 days of purchase.'],
];

const SUBJECTS = [
  'Order Enquiry',
  'Product Information',
  'Delivery Support',
  'Returns & Exchange',
  'Feedback',
];

export default function Contact() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [openFaq, setOpenFaq] = useState(-1);
  const [feedback, setFeedback] = useState('');
  const [isOpeningEmail, setIsOpeningEmail] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const refreshContent = async () => {
    setRefreshing(true);
    await Promise.resolve();
    setRefreshing(false);
  };

  const openContact = async (url) => {
    try {
      await Linking.openURL(url);
    } catch (error) {
      const message =
        error?.message || 'Could not open this contact option on your device.';
      setFeedback(message);
      showToast({ type: 'error', title: 'Unable to open', message });
    }
  };

  const sendMessage = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      const message = 'Please enter your name, email, and message.';
      setFeedback(message);
      showToast({ type: 'error', title: 'Check message', message });
      return;
    }

    const subject = form.subject || 'Fashion Hub enquiry';
    const body = [
      `Name: ${form.name.trim()}`,
      `Email: ${form.email.trim()}`,
      form.phone.trim() ? `Phone: ${form.phone.trim()}` : '',
      '',
      form.message.trim(),
    ].filter((line) => line !== '').join('\n');

    setIsOpeningEmail(true);
    setFeedback('');
    try {
      const mailto = `mailto:info@fashionhub.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      await Linking.openURL(mailto);
      showToast({
        type: 'info',
        title: 'Opening email app',
        message: 'Complete sending your message in your email app.',
      });
    } catch (error) {
      const message =
        error?.message || 'Could not open an email app. Please use the contact details above.';
      setFeedback(message);
      showToast({ type: 'error', title: 'Email app unavailable', message });
    } finally {
      setIsOpeningEmail(false);
    }
  };

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFeedback('');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1"
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-10"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshContent} />
        }
      >
        <PageContainer className="pt-4">
      <View className="rounded-2xl border border-secondary/50 bg-surface p-4">
        <Text className="mb-3 text-lg font-extrabold text-primary">Our Contact Details</Text>
        <View className="gap-3">
          {CONTACT_DETAILS.map((detail) => (
            <Pressable
              key={detail.title}
              accessibilityRole="button"
              onPress={() => openContact(detail.url)}
              className="rounded-xl border border-border bg-background p-3"
            >
              <Text className="text-sm font-extrabold text-text">{detail.title}</Text>
              <Text className="mt-1 text-sm font-bold text-primary">{detail.detail}</Text>
              <Text className="mt-1 text-xs text-muted">{detail.note}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="mt-5 rounded-2xl border border-secondary/50 bg-surface p-4">
        <Text className="mb-3 text-lg font-extrabold text-primary">Send Us a Message</Text>
        <Text className="mb-3 text-xs leading-5 text-muted">
          Send your message using your device's email app.
        </Text>
        <TextInput
          accessibilityLabel="Your name"
          value={form.name}
          onChangeText={(value) => update('name', value)}
          placeholder="Your Name *"
          placeholderTextColor={colors.muted}
          autoComplete="name"
          className="mb-3 min-h-12 rounded-xl border border-border bg-background px-3 text-sm text-text"
        />
        <TextInput
          accessibilityLabel="Your email"
          value={form.email}
          onChangeText={(value) => update('email', value)}
          placeholder="Your Email *"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          className="mb-3 min-h-12 rounded-xl border border-border bg-background px-3 text-sm text-text"
        />
        <TextInput
          accessibilityLabel="Phone number"
          value={form.phone}
          onChangeText={(value) => update('phone', value)}
          placeholder="Phone Number"
          placeholderTextColor={colors.muted}
          keyboardType="phone-pad"
          className="mb-3 min-h-12 rounded-xl border border-border bg-background px-3 text-sm text-text"
        />
        <Text className="mb-2 text-xs font-bold text-text">Select Subject</Text>
        <View className="mb-3 flex-row flex-wrap gap-2">
          {SUBJECTS.map((subject) => {
            const selected = form.subject === subject;
            return (
              <Pressable
                key={subject}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => update('subject', subject)}
                className={`rounded-full border px-3 py-2 ${
                  selected ? 'border-primary bg-primary' : 'border-border bg-surface'
                }`}
              >
                <Text className={`text-xs font-semibold ${selected ? 'text-surface' : 'text-text'}`}>
                  {subject}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <TextInput
          accessibilityLabel="Your message"
          value={form.message}
          onChangeText={(value) => update('message', value)}
          placeholder="Your Message *"
          placeholderTextColor={colors.muted}
          multiline
          textAlignVertical="top"
          className="min-h-32 rounded-xl border border-border bg-background px-3 py-3 text-sm text-text"
        />
        {feedback ? (
          <Text accessibilityRole="alert" className="mt-3 text-xs leading-5 text-danger">
            {feedback}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={isOpeningEmail}
          onPress={sendMessage}
          className={`mt-4 min-h-12 items-center justify-center rounded-full bg-primary px-5 ${
            isOpeningEmail ? 'opacity-60' : ''
          }`}
        >
          <Text className="text-sm font-bold text-surface">
            {isOpeningEmail ? 'Opening email...' : 'Send Message'}
          </Text>
        </Pressable>
      </View>

      <View className="mt-5 rounded-2xl border border-secondary/50 bg-surface p-4">
        <Text className="mb-3 text-lg font-extrabold text-primary">Find Us Easily</Text>
        <View className="min-h-36 items-center justify-center rounded-xl bg-background px-4">
          <Text className="text-sm font-bold text-primary">Fashion Hub &amp; Dress Studio</Text>
          <Text className="mt-1 text-center text-sm text-text">78/3 Cherry Street, Tiruppur - 641601</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => openContact(CONTACT_DETAILS[2].url)}
            className="mt-3 rounded-full bg-primary px-4 py-2.5"
          >
            <Text className="text-xs font-bold text-surface">Get Directions</Text>
          </Pressable>
        </View>
      </View>

      <View className="mb-3 mt-5 rounded-2xl border border-secondary/50 bg-surface p-4">
        <Text className="mb-3 text-center text-lg font-extrabold text-primary">
          Frequently Asked Questions
        </Text>
        {FAQS.map(([question, answer], index) => {
          const isOpen = openFaq === index;
          return (
            <View key={question} className="mb-2 overflow-hidden rounded-xl border border-border">
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                onPress={() => setOpenFaq(isOpen ? -1 : index)}
                className="min-h-12 flex-row items-center justify-between px-3 py-2"
              >
                <Text className="flex-1 pr-3 text-xs font-bold text-primary-dark">{question}</Text>
                <Text className="text-lg font-bold text-primary">{isOpen ? '−' : '+'}</Text>
              </Pressable>
              {isOpen ? (
                <Text className="border-t border-border px-3 py-3 text-xs leading-5 text-muted">
                  {answer}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
        </PageContainer>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
