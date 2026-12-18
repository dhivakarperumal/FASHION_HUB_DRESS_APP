import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import XIcon from 'lucide-react-native/icons/x';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';

const GENDERS = ['All', 'Women', 'Men', 'Girls', 'Boys', 'Kids', 'Unisex'];
const RATINGS = [0, 4, 3, 2, 1];

export default function ShopFilterDrawer({
  visible,
  onClose,
  categories,
  selectedCategory,
  onSelectCategory,
  subcategories,
  selectedSubcategory,
  onSelectSubcategory,
  selectedGender,
  onSelectGender,
  sizes,
  selectedSizes,
  onToggleSize,
  colorOptions,
  selectedColors,
  onToggleColor,
  priceLimit,
  maxPrice,
  onPriceChange,
  rating,
  onSelectRating,
  offersOnly,
  onToggleOffers,
  resultsCount,
  onClear,
}) {
  const insets = useSafeAreaInsets();
  const priceValue = priceLimit == null ? '' : String(priceLimit);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View
        className="flex-1 bg-background"
        style={{
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 8),
        }}
      >
        <StatusBar
          barStyle="dark-content"
          backgroundColor="transparent"
          translucent
        />
        <View className="flex-1 bg-background">
          <View className="flex-row items-center justify-between border-b border-border bg-surface px-5 py-4">
            <View>
              <Text className="text-xl font-extrabold text-primary">
                Filters
              </Text>
              <Text className="mt-0.5 text-xs text-muted">
                Refine your collection
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              onPress={onClose}
              className="h-10 w-10 items-center justify-center rounded-full bg-background"
            >
              <XIcon color={colors.primary} size={19} />
            </Pressable>
          </View>

          <ScrollView
            className="flex-1"
            contentContainerClassName="gap-3 px-4 py-4"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <FilterSection title="Categories">
              {categories.map(category => (
                <FilterOption
                  key={category}
                  label={category}
                  selected={selectedCategory === category}
                  onPress={() => onSelectCategory(category)}
                />
              ))}
            </FilterSection>

            {subcategories.length ? (
              <FilterSection title={`${selectedCategory} subcategories`}>
                <FilterOption
                  label="All subcategories"
                  selected={selectedSubcategory === 'All'}
                  onPress={() => onSelectSubcategory('All')}
                />
                {subcategories.map(subcategory => (
                  <FilterOption
                    key={subcategory}
                    label={subcategory}
                    selected={selectedSubcategory === subcategory}
                    onPress={() => onSelectSubcategory(subcategory)}
                  />
                ))}
              </FilterSection>
            ) : null}

            <FilterSection title="Price range">
              <Text className="mb-2 text-xs leading-5 text-muted">
                Enter a maximum price (up to {formatPrice(maxPrice)}).
              </Text>
              <TextInput
                accessibilityLabel="Maximum price"
                value={priceValue}
                onChangeText={value => {
                  const digits = value.replace(/[^\d]/g, '');
                  onPriceChange(digits ? Number(digits) : null);
                }}
                placeholder={`No limit · ${formatPrice(maxPrice)}`}
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                maxLength={8}
                className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-text"
              />
              {priceLimit != null ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onPriceChange(null)}
                  className="mt-2 self-start"
                >
                  <Text className="text-xs font-semibold text-primary">
                    Remove price limit
                  </Text>
                </Pressable>
              ) : null}
            </FilterSection>

            <FilterSection title="Gender">
              {GENDERS.map(gender => (
                <FilterOption
                  key={gender}
                  label={gender === 'All' ? 'All genders' : gender}
                  selected={selectedGender === gender}
                  onPress={() => onSelectGender(gender)}
                />
              ))}
            </FilterSection>

            {sizes.length ? (
              <FilterSection title="Size">
                {sizes.map(size => (
                  <FilterOption
                    key={size}
                    label={size}
                    selected={selectedSizes.includes(size)}
                    onPress={() => onToggleSize(size)}
                    multiple
                  />
                ))}
              </FilterSection>
            ) : null}

            {colorOptions.length ? (
              <FilterSection title="Color">
                {colorOptions.map(color => (
                  <FilterOption
                    key={color}
                    label={color}
                    selected={selectedColors.includes(color)}
                    onPress={() => onToggleColor(color)}
                    multiple
                  />
                ))}
              </FilterSection>
            ) : null}

            <FilterSection title="Rating">
              {RATINGS.map(value => (
                <FilterOption
                  key={value}
                  label={value === 0 ? 'All ratings' : `${value} stars & up`}
                  selected={rating === value}
                  onPress={() => onSelectRating(value)}
                />
              ))}
            </FilterSection>

            <FilterSection title="Offers">
              <FilterOption
                label="Discounted products"
                selected={offersOnly}
                onPress={onToggleOffers}
                multiple
              />
            </FilterSection>
          </ScrollView>

          <View className="flex-row gap-3 border-t border-border bg-surface px-4 py-3">
            <Pressable
              accessibilityRole="button"
              onPress={onClear}
              className="min-h-11 flex-1 items-center justify-center rounded-xl border border-primary px-3"
            >
              <Text className="text-sm font-bold text-primary">Clear all</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Show ${resultsCount} ${
                resultsCount === 1 ? 'style' : 'styles'
              }`}
              onPress={onClose}
              className="min-h-11 flex-[1.4] items-center justify-center rounded-xl bg-primary px-3"
            >
              <Text className="text-sm font-bold text-surface">
                Show {resultsCount} {resultsCount === 1 ? 'style' : 'styles'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function FilterSection({ title, children }) {
  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-surface">
      <Text className="border-b border-border px-4 py-3 text-sm font-bold text-primary-dark">
        {title}
      </Text>
      <View className="gap-1 px-3 py-2">{children}</View>
    </View>
  );
}

function FilterOption({ label, selected, onPress, multiple = false }) {
  return (
    <Pressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, selected }}
      onPress={onPress}
      className="min-h-10 flex-row items-center rounded-lg px-2 active:bg-background"
    >
      <View
        className={`mr-3 h-[18px] w-[18px] items-center justify-center border ${
          multiple ? 'rounded' : 'rounded-full'
        } ${selected ? 'border-primary bg-primary' : 'border-border bg-surface'}`}
      >
        {selected ? (
          <View
            className={`h-2 w-2 ${
              multiple ? 'rounded-sm bg-surface' : 'rounded-full bg-surface'
            }`}
          />
        ) : null}
      </View>
      <Text
        numberOfLines={1}
        className={`flex-1 text-sm ${
          selected ? 'font-semibold text-primary' : 'text-text'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function formatPrice(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}
