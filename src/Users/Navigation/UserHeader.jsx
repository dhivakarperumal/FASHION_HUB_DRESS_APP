import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import ClipboardListIcon from 'lucide-react-native/icons/clipboard-list';
import LogOutIcon from 'lucide-react-native/icons/log-out';
import MailIcon from 'lucide-react-native/icons/mail';
import PackageSearchIcon from 'lucide-react-native/icons/package-search';
import SearchIcon from 'lucide-react-native/icons/search';
import ShieldCheckIcon from 'lucide-react-native/icons/shield-check';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import XIcon from 'lucide-react-native/icons/x';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../api';
import { isAdminRole } from '../../Auth/authRoles';
import { colors } from '../../theme/colors';
import PageContainer from '../Components/PageContainer';
import { SkeletonBlock } from '../Components/Skeleton';
import { getProductId, getProductImageUri } from '../utils/catalog';
import {
  CACHE_KEYS,
  getCachedData,
  hasCachedData,
  setCachedData,
} from '../utils/screenCache';

const HEADER_WHITE = '#FFFFFF';
const ORB_SIZE = 38;
const LOGO_FALLBACK = require('../../Images/logo.jpeg');
const MAX_SEARCH_RESULTS = 6;

function ShiningOrb({ idPrefix }) {
  const half = ORB_SIZE / 2;
  const outerR = half - 0.6;
  const innerR = half - 1.8;
  const fillId = `${idPrefix}_fill`;
  const rimId = `${idPrefix}_rim`;
  const shineId = `${idPrefix}_shine`;
  const glowId = `${idPrefix}_glow`;
  const glintId = `${idPrefix}_glint`;

  return (
    <View pointerEvents="none" style={styles.orbBg}>
      <Svg width={ORB_SIZE} height={ORB_SIZE} viewBox={`0 0 ${ORB_SIZE} ${ORB_SIZE}`}>
        <Defs>
          <RadialGradient
            id={fillId}
            cx="50%"
            cy="28%"
            rx="62%"
            ry="68%"
            fx="50%"
            fy="24%"
          >
            <Stop offset="0%" stopColor="#7A165C" stopOpacity="0.86" />
            <Stop offset="56%" stopColor="#3E032E" stopOpacity="0.82" />
            <Stop offset="100%" stopColor="#210017" stopOpacity="0.92" />
          </RadialGradient>

          <LinearGradient id={rimId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#F08DD6" stopOpacity="0.95" />
            <Stop offset="32%" stopColor="#A62D80" stopOpacity="0.56" />
            <Stop offset="74%" stopColor="#520B3D" stopOpacity="0.24" />
            <Stop offset="100%" stopColor="#240019" stopOpacity="0.1" />
          </LinearGradient>

          <RadialGradient
            id={shineId}
            cx="50%"
            cy="14%"
            rx="48%"
            ry="34%"
            fx="50%"
            fy="10%"
          >
            <Stop offset="0%" stopColor="#FFD4F4" stopOpacity="0.42" />
            <Stop offset="100%" stopColor="#6B0A4E" stopOpacity="0" />
          </RadialGradient>

          <RadialGradient id={glowId} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="66%" stopColor="#D648AC" stopOpacity="0" />
            <Stop offset="100%" stopColor="#C8389C" stopOpacity="0.24" />
          </RadialGradient>

          <RadialGradient id={glintId} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <Stop offset="42%" stopColor="#FFDFF6" stopOpacity="0.45" />
            <Stop offset="100%" stopColor="#E677C7" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Circle cx={half} cy={half} r={outerR} fill={`url(#${glowId})`} />
        <Circle cx={half} cy={half} r={innerR} fill={`url(#${fillId})`} />
        <Circle cx={half} cy={half} r={innerR} fill={`url(#${shineId})`} />
        <Circle
          cx={half}
          cy={half}
          r={innerR}
          fill="none"
          stroke={`url(#${rimId})`}
          strokeWidth={1.3}
        />
        <Path
          d={`M ${half - innerR * 0.56} ${half - innerR * 0.68} Q ${half} ${
            half - innerR * 1.04
          } ${half + innerR * 0.56} ${half - innerR * 0.68}`}
          fill="none"
          stroke="#FFE0F7"
          strokeOpacity={0.62}
          strokeWidth={1.1}
          strokeLinecap="round"
        />
        <Ellipse
          cx={half - innerR * 0.34}
          cy={half - innerR * 0.78}
          rx={4.5}
          ry={2}
          fill={`url(#${glintId})`}
        />
      </Svg>
    </View>
  );
}

function HeaderAction({ label, count, idPrefix, onPress, children }) {
  return (
    <View style={styles.actionSlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={count > 0 ? `${label}, ${count} items` : label}
        onPress={onPress}
        className="h-full w-full items-center justify-center rounded-full active:opacity-75"
      >
        <ShiningOrb idPrefix={idPrefix} />
        <View pointerEvents="none" style={styles.iconContent}>
          {children}
        </View>
        {count > 0 ? (
          <View className="absolute right-0 top-0 min-w-4 items-center rounded-full bg-secondary px-1">
            <Text className="text-[9px] font-extrabold text-text">
              {count > 99 ? '99+' : count}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

export default function UserHeader({
  user,
  onNavigate,
  onOpenProduct,
  onLogout,
  onOpenAdmin,
}) {
  const insets = useSafeAreaInsets();
  const searchInputRef = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchProducts, setSearchProducts] = useState([]);
  const [searchProductsLoaded, setSearchProductsLoaded] = useState(false);
  const [searchProductsLoading, setSearchProductsLoading] = useState(false);
  const [searchProductsError, setSearchProductsError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  const userRole = String(user?.role || '').trim().toLowerCase();
  const showAdminLink = isAdminRole(userRole);
  const adminLabel =
    userRole === 'superadmin' ? 'Super Admin Panel' : 'Admin Panel';
  const accountDisplayName = String(
    user?.name || user?.username || 'My Account',
  ).trim();
  const accountEmail = String(user?.email || '').trim();
  const accountInitial = (accountDisplayName.charAt(0) || 'U').toUpperCase();

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery('');
  }, []);

  const closeAccount = useCallback(() => {
    setAccountOpen(false);
  }, []);

  const closeAllMenus = useCallback(() => {
    closeSearch();
    setAccountOpen(false);
  }, [closeSearch]);

  useEffect(() => {
    if (!searchOpen) {
      return undefined;
    }

    if (!retryKey && hasCachedData(CACHE_KEYS.PRODUCTS)) {
      setSearchProducts(getCachedData(CACHE_KEYS.PRODUCTS));
      setSearchProductsLoaded(true);
      setSearchProductsError('');
      return undefined;
    }

    if (searchProductsLoaded && !searchProductsError && !retryKey) {
      return undefined;
    }

    let active = true;
    const loadSearchProducts = async () => {
      setSearchProductsLoading(true);
      setSearchProductsError('');
      try {
        const { data } = await api.get('/products/public');
        if (!Array.isArray(data?.products)) {
          throw new TypeError('The products response must contain a products array.');
        }
        setCachedData(CACHE_KEYS.PRODUCTS, data.products);
        if (active) {
          setSearchProducts(data.products);
          setSearchProductsLoaded(true);
        }
      } catch (error) {
        if (active) {
          setSearchProductsError(
            error?.response?.data?.message ||
              'Could not load products for search.',
          );
        }
      } finally {
        if (active) setSearchProductsLoading(false);
      }
    };

    loadSearchProducts();
    return () => {
      active = false;
    };
  }, [retryKey, searchOpen, searchProductsError, searchProductsLoaded]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 80);
    return () => clearTimeout(timer);
  }, [searchOpen]);

  const trimmedQuery = searchQuery.trim();

  const searchResults = useMemo(() => {
    const term = trimmedQuery.toLowerCase();
    if (!term) return [];

    return searchProducts
      .filter(product => {
        const searchableText = [
          product?.name,
          product?.category,
          product?.subcategory,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return searchableText.includes(term);
      })
      .slice(0, MAX_SEARCH_RESULTS);
  }, [searchProducts, trimmedQuery]);

  const handleToggleSearch = () => {
    setAccountOpen(false);
    if (searchOpen) {
      closeSearch();
    } else {
      setSearchOpen(true);
    }
  };

  const handleToggleAccount = () => {
    if (!user) {
      closeAllMenus();
      if (onLogout) {
        onLogout();
      } else {
        onNavigate('Account');
      }
      return;
    }
    closeSearch();
    setAccountOpen(current => !current);
  };

  const handleConfirmLogout = () => {
    setLogoutConfirmOpen(false);
    closeAllMenus();
    onLogout?.();
  };

  const handleSearchSubmit = () => {
    if (!trimmedQuery) return;
    const term = trimmedQuery;
    closeSearch();
    onNavigate('Shop', { search: term });
  };

  const handleSearchProductPress = product => {
    const productId = getProductId(product);
    if (productId == null) return;
    closeSearch();
    if (onOpenProduct) {
      onOpenProduct(product);
    } else {
      onNavigate('Shop', { search: product?.name || '' });
    }
  };

  return (
    <>
      <View
        accessibilityIgnoresInvertColors
        style={{ height: insets.top + 64, marginTop: -insets.top }}
        className="overflow-hidden border-b border-[#D8A940]"
      >
        <Image
          source={require('../../Images/mobilebg.png')}
          resizeMode="cover"
          accessible={false}
          style={styles.headerBgImage}
        />
        <PageContainer
          style={{ paddingTop: insets.top }}
          className="min-h-[64px] flex-1 flex-row items-center"
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go to Fashion Hub home"
            onPress={() => {
              closeSearch();
              onNavigate('Home');
            }}
            className="min-w-0 flex-1 flex-row items-center"
          >
            <Image
              source={LOGO_FALLBACK}
              className="h-10 w-10 rounded-xl"
              resizeMode="cover"
              accessible={false}
            />
            <View className="ml-2 min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="font-serif text-[15px] font-extrabold text-white"
              >
                Fashion Hub
              </Text>
              <Text
                numberOfLines={1}
                className="font-serif text-[10px] font-semibold text-white"
              >
                &amp; Dress Studio
              </Text>
            </View>
          </Pressable>

          <View style={styles.actionsRow}>
            <HeaderAction
              label="Search products"
              idPrefix="hdr_search"
              onPress={handleToggleSearch}
            >
              <SearchIcon color={HEADER_WHITE} size={18} strokeWidth={2} />
            </HeaderAction>
            <HeaderAction
              label="My orders"
              idPrefix="hdr_orders"
              onPress={() => {
                closeAllMenus();
                onNavigate('Account', { section: 'orders' });
              }}
            >
              <ClipboardListIcon color={HEADER_WHITE} size={18} strokeWidth={2} />
            </HeaderAction>
            <HeaderAction
              label={user?.name || user?.username ? `My account, ${user.name || user.username}` : 'My account'}
              idPrefix="hdr_account"
              onPress={handleToggleAccount}
            >
              {user?.name || user?.username ? (
                <Text style={styles.initialText}>
                  {(user.name || user.username).trim().charAt(0).toUpperCase()}
                </Text>
              ) : (
                <UserRoundIcon color={HEADER_WHITE} size={18} strokeWidth={2} />
              )}
            </HeaderAction>
          </View>
        </PageContainer>
      </View>

      <Modal
        visible={searchOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeSearch}
      >
        <View style={styles.searchOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close search"
            onPress={closeSearch}
            style={styles.searchBackdrop}
          />
          <View
            style={[
              styles.searchDropdownWrap,
              { paddingTop: insets.top + 70 },
            ]}
            pointerEvents="box-none"
          >
            <View style={styles.searchFormCard}>
              <View style={styles.searchInputBox}>
                <SearchIcon color={colors.muted} size={17} />
                <TextInput
                  ref={searchInputRef}
                  accessibilityLabel="Search dresses, categories"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmitEditing={handleSearchSubmit}
                  placeholder="Search dresses, categories..."
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                  style={styles.searchInput}
                />
                {searchQuery ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    onPress={() => setSearchQuery('')}
                    hitSlop={8}
                    style={styles.clearBtn}
                  >
                    <XIcon color={colors.muted} size={16} />
                  </Pressable>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Search"
                accessibilityState={{ disabled: !trimmedQuery }}
                disabled={!trimmedQuery}
                onPress={handleSearchSubmit}
                style={[
                  styles.searchSubmitBtn,
                  !trimmedQuery && styles.searchSubmitBtnDisabled,
                ]}
              >
                <SearchIcon color={HEADER_WHITE} size={15} />
                <Text style={styles.searchSubmitText}>Search</Text>
              </Pressable>
            </View>

            {trimmedQuery ? (
              <View
                accessibilityLabel="Product search results"
                style={styles.searchResultsCard}
              >
                {searchProductsLoading ? (
                  <View
                    accessibilityRole="progressbar"
                    accessibilityLabel="Loading search results"
                    style={styles.skeletonList}
                  >
                    {[0, 1, 2].map(item => (
                      <View key={item} style={styles.skeletonRow}>
                        <SkeletonBlock className="h-11 w-11 rounded-lg" />
                        <View className="ml-3 flex-1 gap-2">
                          <SkeletonBlock className="h-3 w-3/4" />
                          <SkeletonBlock className="h-3 w-1/3" />
                        </View>
                      </View>
                    ))}
                  </View>
                ) : searchProductsError ? (
                  <View style={styles.searchStatusBox}>
                    <Text accessibilityRole="alert" style={styles.searchErrorText}>
                      {searchProductsError}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setRetryKey(current => current + 1)}
                      style={styles.retryBtn}
                    >
                      <Text style={styles.retryBtnText}>Retry</Text>
                    </Pressable>
                  </View>
                ) : searchResults.length ? (
                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    style={styles.resultsScroll}
                  >
                    {searchResults.map((product, index) => {
                      const productId = getProductId(product);
                      if (productId == null) return null;
                      const imageUri = getProductImageUri(product);

                      return (
                        <Pressable
                          key={`${String(productId)}-${index}`}
                          accessibilityRole="button"
                          accessibilityLabel={product?.name || 'Untitled Style'}
                          onPress={() => handleSearchProductPress(product)}
                          style={styles.resultRow}
                          className="active:bg-[#FFF6F0]"
                        >
                          <Image
                            source={imageUri ? { uri: imageUri } : LOGO_FALLBACK}
                            style={styles.resultThumb}
                            resizeMode="cover"
                            accessible={false}
                          />
                          <View style={styles.resultCopy}>
                            <Text numberOfLines={1} style={styles.resultTitle}>
                              {product?.name || 'Untitled Style'}
                            </Text>
                            <Text numberOfLines={1} style={styles.resultMeta}>
                              {product?.category || product?.subcategory || 'Collection'}
                            </Text>
                          </View>
                          <ChevronRightIcon color={colors.muted} size={16} />
                        </Pressable>
                      );
                    })}
                    <Pressable
                      accessibilityRole="button"
                      onPress={handleSearchSubmit}
                      style={styles.seeAllRow}
                      className="active:bg-[#FFF6F0]"
                    >
                      <Text numberOfLines={1} style={styles.seeAllText}>
                        See all results for “{trimmedQuery}”
                      </Text>
                    </Pressable>
                  </ScrollView>
                ) : (
                  <View style={styles.searchStatusBox}>
                    <Text style={styles.emptyText}>
                      No products found for “{trimmedQuery}”.
                    </Text>
                  </View>
                )}
              </View>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal
        visible={accountOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeAccount}
      >
        <View style={styles.searchOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close account menu"
            onPress={closeAccount}
            style={styles.searchBackdrop}
          />
          <View
            style={[
              styles.accountDropdownWrap,
              { paddingTop: insets.top + 68 },
            ]}
            pointerEvents="box-none"
          >
            <View
              accessibilityLabel="Account menu"
              style={styles.accountCard}
            >
              <View style={styles.accountProfileBanner}>
                <Svg
                  width="100%"
                  height="100%"
                  style={styles.accountBannerBg}
                  pointerEvents="none"
                >
                  <Defs>
                    <LinearGradient
                      id="accountBannerGrad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <Stop offset="0%" stopColor="#7A284E" stopOpacity="0.11" />
                      <Stop offset="100%" stopColor="#C9A45C" stopOpacity="0.18" />
                    </LinearGradient>
                  </Defs>
                  <Rect
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    fill="url(#accountBannerGrad)"
                  />
                </Svg>
                <View style={styles.accountAvatar}>
                  <Text style={styles.accountAvatarText}>{accountInitial}</Text>
                </View>
                <View style={styles.accountIdentity}>
                  <Text numberOfLines={1} style={styles.accountName}>
                    {accountDisplayName}
                  </Text>
                  <View style={styles.accountEmailRow}>
                    <MailIcon color={colors.muted} size={13} />
                    <Text numberOfLines={1} style={styles.accountEmail}>
                      {accountEmail || 'Email not provided'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.accountDivider} />

              <View style={styles.accountMenuList}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="My Profile"
                  onPress={() => {
                    closeAccount();
                    onNavigate('Account', { section: 'profile' });
                  }}
                  style={styles.accountMenuItem}
                  className="active:bg-[#F7EEF2]"
                >
                  <UserRoundIcon color={colors.primary} size={18} strokeWidth={2} />
                  <Text style={styles.accountMenuText}>My Profile</Text>
                  <ChevronRightIcon color={colors.muted} size={16} />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Track Order"
                  onPress={() => {
                    closeAccount();
                    onNavigate('Account', { section: 'track' });
                  }}
                  style={styles.accountMenuItem}
                  className="active:bg-[#F7EEF2]"
                >
                  <PackageSearchIcon color={colors.primary} size={18} strokeWidth={2} />
                  <Text style={styles.accountMenuText}>Track Order</Text>
                  <ChevronRightIcon color={colors.muted} size={16} />
                </Pressable>

                {showAdminLink ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={adminLabel}
                    onPress={() => {
                      closeAccount();
                      if (onOpenAdmin) {
                        onOpenAdmin();
                      } else {
                        onNavigate('Admin');
                      }
                    }}
                    style={styles.accountMenuItem}
                    className="active:bg-[#F7EEF2]"
                  >
                    <ShieldCheckIcon color={colors.primary} size={18} strokeWidth={2} />
                    <Text style={styles.accountMenuText}>{adminLabel}</Text>
                    <ChevronRightIcon color={colors.muted} size={16} />
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.accountDivider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Logout"
                onPress={() => {
                  closeAccount();
                  setLogoutConfirmOpen(true);
                }}
                style={styles.accountLogoutItem}
                className="active:bg-[#FDF0F0]"
              >
                <LogOutIcon color={colors.danger} size={18} strokeWidth={2} />
                <Text style={styles.accountLogoutText}>Logout</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={logoutConfirmOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setLogoutConfirmOpen(false)}
      >
        <View style={styles.logoutOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel logout"
            onPress={() => setLogoutConfirmOpen(false)}
            style={styles.logoutBackdrop}
          />
          <View style={styles.logoutDialog}>
            <View style={styles.logoutBody}>
              <View style={styles.logoutIconBox}>
                <LogOutIcon color={colors.primary} size={22} strokeWidth={2} />
              </View>
              <Text style={styles.logoutTitle}>Log out of your account?</Text>
              <Text style={styles.logoutDescription}>
                You’ll be signed out of Fashion Hub on this device.
              </Text>
            </View>
            <View style={styles.logoutActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Stay Signed In"
                onPress={() => setLogoutConfirmOpen(false)}
                style={styles.logoutCancelBtn}
                className="active:bg-[#F7EEF2]"
              >
                <Text style={styles.logoutCancelText}>Stay Signed In</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Log Out"
                onPress={handleConfirmLogout}
                style={styles.logoutConfirmBtn}
                className="active:opacity-85"
              >
                <LogOutIcon color={HEADER_WHITE} size={16} strokeWidth={2} />
                <Text style={styles.logoutConfirmText}>Log Out</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  headerBgImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginLeft: 8,
  },
  actionSlot: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    position: 'relative',
  },
  orbBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: ORB_SIZE,
    height: ORB_SIZE,
  },
  iconContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: ORB_SIZE,
    height: ORB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialText: {
    color: HEADER_WHITE,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
    textAlign: 'center',
    includeFontPadding: false,
    textShadowColor: 'rgba(20, 0, 14, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  searchOverlay: {
    flex: 1,
  },
  searchBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(32, 8, 24, 0.36)',
  },
  searchDropdownWrap: {
    paddingHorizontal: 12,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'flex-end',
  },
  searchFormCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E3CB93',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    padding: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#351027',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.22,
        shadowRadius: 18,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  searchInputBox: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E3CB93',
    backgroundColor: '#FFFFFF',
    paddingLeft: 12,
    paddingRight: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    marginLeft: 8,
    fontSize: 14,
    color: '#4A1730',
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  searchSubmitBtn: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
  },
  searchSubmitBtnDisabled: {
    opacity: 0.5,
  },
  searchSubmitText: {
    color: HEADER_WHITE,
    fontSize: 13,
    fontWeight: '700',
  },
  searchResultsCard: {
    marginTop: 8,
    overflow: 'hidden',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(227, 203, 147, 0.85)',
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#351027',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.16,
        shadowRadius: 14,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  resultsScroll: {
    maxHeight: 390,
  },
  skeletonList: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 12,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchStatusBox: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  searchErrorText: {
    fontSize: 13,
    color: colors.danger,
  },
  retryBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  retryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(227, 203, 147, 0.55)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  resultThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#FFF9F5',
  },
  resultCopy: {
    flex: 1,
    minWidth: 0,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4A1730',
  },
  resultMeta: {
    marginTop: 2,
    fontSize: 12,
    color: colors.muted,
  },
  seeAllRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFBF7',
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  emptyText: {
    fontSize: 13,
    color: colors.muted,
  },
  accountDropdownWrap: {
    paddingHorizontal: 12,
    width: '100%',
    alignItems: 'flex-end',
  },
  accountCard: {
    width: 264,
    maxWidth: '100%',
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E3CB93',
    backgroundColor: '#FFFFFF',
    padding: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#351027',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.22,
        shadowRadius: 20,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  accountProfileBanner: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
    borderRadius: 12,
    padding: 12,
  },
  accountBannerBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  accountAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(201, 164, 92, 0.7)',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#351027',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  accountAvatarText: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
    includeFontPadding: false,
  },
  accountIdentity: {
    flex: 1,
    minWidth: 0,
  },
  accountName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4A1730',
  },
  accountEmailRow: {
    marginTop: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  accountEmail: {
    flex: 1,
    fontSize: 12,
    color: colors.muted,
  },
  accountDivider: {
    height: 1,
    backgroundColor: '#E8DAD4',
    marginVertical: 8,
    marginHorizontal: 2,
  },
  accountMenuList: {
    gap: 2,
  },
  accountMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  accountMenuText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#4A1730',
  },
  accountLogoutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  accountLogoutText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.danger,
  },
  logoutOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  logoutBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(44, 15, 32, 0.55)',
  },
  logoutDialog: {
    width: '100%',
    maxWidth: 360,
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(122, 40, 78, 0.15)',
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#2C0F20',
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 0.25,
        shadowRadius: 24,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  logoutBody: {
    paddingHorizontal: 22,
    paddingVertical: 22,
    backgroundColor: '#FCF8FA',
  },
  logoutIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(122, 40, 78, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoutTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#4A1730',
  },
  logoutDescription: {
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.muted,
  },
  logoutActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(122, 40, 78, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
  },
  logoutCancelBtn: {
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(122, 40, 78, 0.25)',
    paddingHorizontal: 16,
  },
  logoutCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A1730',
  },
  logoutConfirmBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
  },
  logoutConfirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: HEADER_WHITE,
  },
});
