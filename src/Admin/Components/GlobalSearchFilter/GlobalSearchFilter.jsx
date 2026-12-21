import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import SearchIcon from 'lucide-react-native/icons/search';
import SlidersHorizontalIcon from 'lucide-react-native/icons/sliders-horizontal';
import XIcon from 'lucide-react-native/icons/x';
import { colors } from '../../../theme/colors';
import ActiveFilterChips from './ActiveFilterChips';
import FilterDrawer from './FilterDrawer';

export default function GlobalSearchFilter({
  value = '',
  onSearchChange,
  debounceMs = 300,
  fields = [],
  appliedFilters = {},
  onApplyFilters,
  onResetFilters,
  filteredCount,
}) {
  const [search, setSearch] = useState(value);
  const [drawerVisible, setDrawerVisible] = useState(false);

  useEffect(() => setSearch(value), [value]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (search !== value) onSearchChange?.(search);
    }, debounceMs);
    return () => clearTimeout(timeout);
  }, [search, debounceMs, onSearchChange, value]);

  const removeFilter = (key) => {
    const next = { ...appliedFilters };
    delete next[key];
    onApplyFilters?.(next);
  };

  const applyFilters = (filters) => {
    onApplyFilters?.(filters);
    setDrawerVisible(false);
  };

  const resetFilters = () => {
    onResetFilters?.();
  };

  return (
    <View>
      <View className="h-12 flex-row items-center rounded-xl border border-border bg-surface px-3">
        <SearchIcon color={colors.muted} size={18} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search here..."
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          className="ml-2 h-full flex-1 text-sm text-text"
        />
        {search ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setSearch('')}
            hitSlop={8}
            className="mr-2"
          >
            <XIcon color={colors.muted} size={18} />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open advanced filters"
          onPress={() => setDrawerVisible(true)}
          className="h-9 w-9 items-center justify-center rounded-lg bg-primary"
        >
          <SlidersHorizontalIcon color="#FFFFFF" size={18} />
        </Pressable>
      </View>
      {typeof filteredCount === 'number' ? (
        <Text className="mt-2 text-xs font-semibold text-muted">{filteredCount} records</Text>
      ) : null}
      <ActiveFilterChips fields={fields} values={appliedFilters} onRemove={removeFilter} />
      <FilterDrawer
        visible={drawerVisible}
        fields={fields}
        values={appliedFilters}
        onClose={() => setDrawerVisible(false)}
        onApply={applyFilters}
        onReset={resetFilters}
      />
    </View>
  );
}
