import { Redirect, Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../src/constants/Theme';
import { useAuthContext } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Animated,
  Easing,
  Text,
  useWindowDimensions,
} from 'react-native';
import { useEffect, useRef } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

// ─── Types ────────────────────────────────────────────────────────────────────

function getIcon(routeName: string, focused: boolean): keyof typeof Ionicons.glyphMap {
  const map: Record<string, [string, string]> = {
    home:        ['compass',         'compass-outline'],
    requests:    ['swap-horizontal', 'swap-horizontal-outline'],
    connections: ['people',          'people-outline'],
    create:      ['add',             'add'],
    profile:     ['person',          'person-outline'],
  };
  const [active, inactive] = map[routeName] ?? ['ellipse', 'ellipse-outline'];
  return (focused ? active : inactive) as keyof typeof Ionicons.glyphMap;
}

const routeLabels: Record<string, string> = {
  home: 'Discover',
  requests: 'Swap requests',
  connections: 'Connections',
  create: 'Share a skill',
  profile: 'Profile',
};

// ─── Animated Create FAB ──────────────────────────────────────────────────────

function CreateFAB({ onPress, colors }: { onPress: () => void; colors: any }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim  = useRef(new Animated.Value(0.4)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  // Subtle breathing glow loop
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.4,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.91,
        useNativeDriver: true,
        speed: 40,
        bounciness: 4,
      }),
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 10,
      }),
      Animated.timing(rotateAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.back(1.5)),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  // Derive accent color tints for gradient
  const accentColor = colors.accent ?? '#6C63FF';

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={1}
      style={styles.fabWrapper}
    >
      {/* Outer glow ring */}
      <Animated.View
        style={[
          styles.fabGlowRing,
          {
            borderColor: accentColor,
            opacity: glowAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      />

      {/* FAB body */}
      <Animated.View
        style={[
          styles.fabContainer,
          {
            transform: [{ scale: scaleAnim }],
            shadowColor: accentColor,
          },
        ]}
      >
        <LinearGradient
          colors={[lighten(accentColor, 0.25), accentColor, darken(accentColor, 0.18)]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={styles.fabGradient}
        >
          {/* Inner shimmer highlight */}
          <View style={styles.fabShimmer} />

          {/* Icon */}
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Ionicons name="add" size={28} color="#fff" />
          </Animated.View>
        </LinearGradient>
      </Animated.View>
    </TouchableOpacity>
  );
}

// ─── Color helpers ─────────────────────────────────────────────────────────────

function lighten(hex: string, amount: number): string {
  try {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, (num >> 16) + Math.round(255 * amount));
    const g = Math.min(255, ((num >> 8) & 0xff) + Math.round(255 * amount));
    const b = Math.min(255, (num & 0xff) + Math.round(255 * amount));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  } catch { return hex; }
}

function darken(hex: string, amount: number): string {
  try {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - Math.round(255 * amount));
    const g = Math.max(0, ((num >> 8) & 0xff) - Math.round(255 * amount));
    const b = Math.max(0, (num & 0xff) - Math.round(255 * amount));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  } catch { return hex; }
}

// ─── Floating Tab Bar ─────────────────────────────────────────────────────────

function FloatingTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, themeMode } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 960;

  const visibleRoutes = state.routes.filter(route =>
    ['home', 'requests', 'connections', 'create', 'profile'].includes(route.name)
  );

  if (isDesktop) {
    return (
      <View style={[styles.sidebar, { backgroundColor: colors.surface, borderRightColor: colors.border }]}>
        <View style={styles.brand}>
          <View style={[styles.brandMark, { backgroundColor: colors.accent }]}>
            <Ionicons name="swap-horizontal" size={20} color={colors.white} />
          </View>
          <View>
            <Text style={[styles.brandName, { color: colors.ink }]}>Skill Swap</Text>
            <Text style={[styles.brandCaption, { color: colors.muted }]}>Learn together</Text>
          </View>
        </View>

        <Text style={[styles.navCaption, { color: colors.muted }]}>MENU</Text>
        <View style={styles.sidebarLinks}>
          {visibleRoutes.map((route) => {
            const routeIsFocused = state.routes[state.index]?.key === route.key;
            const isFocused = routeIsFocused || (route.name === 'home' && state.routes[state.index]?.name === 'map');
            const isCreate = route.name === 'create';
            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!routeIsFocused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            };

            return (
              <TouchableOpacity
                key={route.key}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityState={{ selected: isFocused }}
                style={[
                  styles.sidebarLink,
                  isFocused && { backgroundColor: colors.accentSurface ?? colors.softSurface },
                  isCreate && !isFocused && { borderColor: colors.border, borderWidth: 1 },
                ]}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={getIcon(route.name, isFocused)}
                  size={19}
                  color={isFocused ? colors.accent : colors.muted}
                />
                <Text style={[styles.sidebarLinkText, { color: isFocused ? colors.accent : colors.body }]}>
                  {routeLabels[route.name] ?? route.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.sidebarNote, { backgroundColor: colors.softSurface }]}>
          <Ionicons name="people-outline" size={18} color={colors.accent} />
          <Text style={[styles.sidebarNoteText, { color: colors.body }]}>
            Share what you know. Learn what you need.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.wrapper, { bottom: insets.bottom + 20 }]}>
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={24}
          tint={themeMode === 'dark' ? 'dark' : 'light'}
          style={[StyleSheet.absoluteFill, styles.blurClip]}
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.androidBg,
            { backgroundColor: colors.surface },
          ]}
        />
      )}

      <View
        style={[
          styles.borderOverlay,
          {
            borderColor:
              themeMode === 'dark'
                ? 'rgba(255,255,255,0.12)'
                : 'rgba(0,0,0,0.08)',
          },
        ]}
        pointerEvents="none"
      />

      <View style={styles.inner}>
        {visibleRoutes.map((route) => {
          const realIndex = state.routes.findIndex(r => r.key === route.key);
          const routeIsFocused = state.index === realIndex;
          const isFocused =
            routeIsFocused ||
            (route.name === 'home' && state.routes[state.index]?.name === 'map');
          const isCreate  = route.name === 'create';

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!routeIsFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          if (isCreate) {
            return <CreateFAB key={route.key} onPress={onPress} colors={colors} />;
          }

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              activeOpacity={0.7}
              style={styles.tabItem}
            >
              <Ionicons
                name={getIcon(route.name, isFocused)}
                size={22}
                color={isFocused ? colors.accent : colors.muted}
              />
              {isFocused && (
                <View
                  style={[styles.activeDot, { backgroundColor: colors.accent }]}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Tabs Layout ──────────────────────────────────────────────────────────────

export default function TabsLayout() {
  const { firebaseUser, loading } = useAuthContext();
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 960;

  if (!loading && !firebaseUser) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarPosition: isDesktop ? 'left' : 'bottom',
      }}
    >
      <Tabs.Screen name="home"        />
      <Tabs.Screen name="requests"    />
      <Tabs.Screen name="create"      />
      <Tabs.Screen name="connections" />
      <Tabs.Screen name="profile"     />
      <Tabs.Screen name="map" />
    </Tabs>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const BAR_HEIGHT = 64;
const FAB_SIZE   = 56;
const FAB_LIFT   = 22;
const BAR_RADIUS = 28;

const styles = StyleSheet.create({
  sidebar: {
    width: 248,
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 32,
    paddingBottom: 24,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
    marginBottom: 44,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontFamily: 'DMSerifDisplay_400Regular',
    fontSize: 20,
  },
  brandCaption: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 11,
    marginTop: 1,
  },
  navCaption: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  sidebarLinks: {
    gap: 6,
  },
  sidebarLink: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 13,
    borderRadius: 13,
  },
  sidebarLinkText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
  },
  sidebarNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    marginTop: 'auto',
    borderRadius: 16,
  },
  sidebarNoteText: {
    flex: 1,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
    lineHeight: 18,
  },
  wrapper: {
    position:      'absolute',
    left:          20,
    right:         20,
    height:        BAR_HEIGHT,
    borderRadius:  BAR_RADIUS,
    overflow:      'visible',
    shadowColor:   '#000',
    shadowOffset:  { width: 0, height: 10 },
    shadowOpacity: 0.48,
    shadowRadius:  28,
    elevation:     18,
  },
  blurClip: {
    borderRadius: BAR_RADIUS,
    overflow:     'hidden',
  },
  androidBg: {
    borderRadius: BAR_RADIUS,
  },
  borderOverlay: {
    ...StyleSheet.absoluteFill,
    borderRadius: BAR_RADIUS,
    borderWidth:  1,
  },
  inner: {
    flex:              1,
    flexDirection:     'row',
    alignItems:        'center',
    paddingHorizontal: 8,
    overflow:          'visible',
  },
  tabItem: {
    flex:            1,
    alignItems:      'center',
    justifyContent:  'center',
    paddingVertical: 4,
    gap:             5,
  },
  activeDot: {
    width:        4,
    height:       3,
    borderRadius: 2,
  },

  // ── Create FAB ──
  fabWrapper: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
    overflow:       'visible',
  },
  fabGlowRing: {
    position:     'absolute',
    width:        FAB_SIZE + 14,
    height:       FAB_SIZE + 14,
    borderRadius: (FAB_SIZE + 14) / 2,
    borderWidth:  1.5,
    top:          -(FAB_LIFT * 2) - 7,
  },
  fabContainer: {
    width:         FAB_SIZE,
    height:        FAB_SIZE,
    borderRadius:  FAB_SIZE / 2,
    marginTop:     -(FAB_LIFT * 2),
    shadowOffset:  { width: 0, height: 8 },
    shadowOpacity: 0.55,
    shadowRadius:  18,
    elevation:     20,
    overflow:      'visible',
  },
  fabGradient: {
    width:          FAB_SIZE,
    height:         FAB_SIZE,
    borderRadius:   FAB_SIZE / 2,
    alignItems:     'center',
    justifyContent: 'center',
    overflow:       'hidden',
  },
  fabShimmer: {
    position:     'absolute',
    top:          4,
    left:         10,
    width:        FAB_SIZE * 0.55,
    height:       FAB_SIZE * 0.38,
    borderRadius: FAB_SIZE,
    backgroundColor: 'rgba(255,255,255,0.22)',
    transform:    [{ rotate: '-20deg' }],
  },
});