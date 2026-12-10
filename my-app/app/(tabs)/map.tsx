import { useEffect, useMemo, useState } from 'react';
import { router, useIsFocused } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppState,
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../../components/Avatar';
import GoogleMapCanvas from '../../components/GoogleMapCanvas';
import SwapSkillPicker from '../../components/SwapSkillPicker';
import { Theme } from '../../src/constants/Theme';
import { useAuthContext } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { createSwapRequest, getSkillsByUser } from '../../src/firebase/firestore';
import { subscribeToSkillMapLocations } from '../../src/firebase/skillMapLocations';
import { useLocationPrivacySettings } from '../../src/hooks/useLocationPrivacySettings';
import { useMapLocation } from '../../src/hooks/useMapLocation';
import {
  canShareMapLocation,
  useMapLocationSharing,
} from '../../src/hooks/useMapLocationSharing';
import { useSkills } from '../../src/hooks/useSkills';
import { CATEGORIES, Category, Skill, SkillMapLocation, SkillMapOfferPin } from '../../src/types';
import { getApproximateDistanceLabel } from '../../src/utils/location';

export default function MapScreen() {
  const { skills } = useSkills();
  const { userProfile } = useAuthContext();
  const { width } = useWindowDimensions();
  const userId = userProfile?.uid ?? null;
  const isFocused = useIsFocused();
  const [appIsActive, setAppIsActive] = useState(AppState.currentState === 'active');
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const mapIsActive = isFocused && appIsActive;
  const locationPrivacy = useLocationPrivacySettings(userId, true);
  const mapLocation = useMapLocation(
    userId,
    locationPrivacy.preferences.locationAccessEnabled,
    mapIsActive
  );
  const mapLocationSharingInput = {
    userId,
    userProfile,
    location: mapLocation.location,
    preferences: locationPrivacy.preferences,
    preferencesLoading: locationPrivacy.loading,
    focused: mapIsActive,
  };
  const isSharingOwnLocation = canShareMapLocation(mapLocationSharingInput);
  const [showPrivateLocation, setShowPrivateLocation] = useState(false);
  const locationForMap =
    isSharingOwnLocation || showPrivateLocation ? mapLocation.location : null;
  const mapSharing = useMapLocationSharing(mapLocationSharingInput);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [selectedMapUserId, setSelectedMapUserId] = useState<string | null>(null);
  const [selectedOfferUserId, setSelectedOfferUserId] = useState<string | null>(null);
  const [skillMapLocations, setSkillMapLocations] = useState<SkillMapLocation[]>([]);
  const [skillMapError, setSkillMapError] = useState<string | null>(null);
  const [showList, setShowList] = useState(false);
  const [swapSelection, setSwapSelection] = useState<{
    requestedSkill: Skill;
    offeredSkills: Skill[];
  } | null>(null);

  const isDesktop = width >= 960;
  const styles = getStyles(colors, isDesktop);
  const panelBottom = isDesktop ? 24 : insets.bottom + 140;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setAppIsActive(state === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!mapIsActive) setShowPrivateLocation(false);
  }, [mapIsActive]);

  useEffect(() => {
    if (!mapIsActive || !userId) {
      setSkillMapLocations([]);
      setSkillMapError(null);
      return;
    }

    let active = true;
    setSkillMapError(null);
    try {
      const unsubscribe = subscribeToSkillMapLocations(
        (locations) => {
          if (active) setSkillMapLocations(locations);
        },
        (error) => {
          if (active) setSkillMapError(error.message);
        }
      );
      return () => {
        active = false;
        unsubscribe();
      };
    } catch (error) {
      setSkillMapError(error instanceof Error ? error.message : 'Could not load offer map areas.');
      return () => {
        active = false;
      };
    }
  }, [mapIsActive, userId]);

  const filteredSkills = useMemo(() => {
    const query = search.trim().toLowerCase();
    return skills.filter((skill) => {
      if (skill.userId === userProfile?.uid) return false;
      if (selectedCategory !== 'All' && skill.category !== selectedCategory) return false;
      return !query || `${skill.title} ${skill.description} ${skill.category} ${skill.userName}`.toLowerCase().includes(query);
    });
  }, [search, selectedCategory, skills, userProfile?.uid]);

  const mapOfferSkills = useMemo(() => {
    const query = search.trim().toLowerCase();
    return skills.filter((skill) => {
      if (skill.type !== 'offer') return false;
      if (selectedCategory !== 'All' && skill.category !== selectedCategory) return false;
      return !query || `${skill.title} ${skill.description} ${skill.category} ${skill.userName}`.toLowerCase().includes(query);
    });
  }, [search, selectedCategory, skills]);

  const offerMapLocations = useMemo(() => {
    const locations = new Map<string, SkillMapLocation & { locationSource: 'live' | 'saved' }>();
    skillMapLocations.forEach((location) => {
      locations.set(location.uid, { ...location, locationSource: 'saved' });
    });
    mapSharing.locations.forEach((location) => {
      locations.set(location.uid, {
        uid: location.uid,
        latitude: location.latitude,
        longitude: location.longitude,
        locationSource: 'live',
      });
    });
    if (isSharingOwnLocation && userId && mapLocation.location) {
      locations.set(userId, {
        uid: userId,
        ...mapLocation.location,
        locationSource: 'live',
      });
    }
    return [...locations.values()];
  }, [
    isSharingOwnLocation,
    mapLocation.location,
    mapSharing.locations,
    skillMapLocations,
    userId,
  ]);

  const skillOfferPins = useMemo(
    () =>
      offerMapLocations.flatMap((location): SkillMapOfferPin[] => {
        const offers = mapOfferSkills.filter((skill) => skill.userId === location.uid);
        const featuredOffer = offers[0];
        if (!featuredOffer) return [];
        return [{
          ...location,
          name: featuredOffer.userName,
          initials: featuredOffer.userInitials,
          title: featuredOffer.title,
          subtitle: `${offers.length} offer${offers.length === 1 ? '' : 's'}`,
          offerCount: offers.length,
          locationSource: location.locationSource,
        }];
      }),
    [mapOfferSkills, offerMapLocations]
  );

  const liveOfferUserIds = useMemo(
    () => new Set(skillOfferPins
      .filter((pin) => pin.locationSource === 'live')
      .map((pin) => pin.uid)),
    [skillOfferPins]
  );
  const memberLocationsWithoutOfferPins = useMemo(
    () => mapSharing.locations.filter((location) => !liveOfferUserIds.has(location.uid)),
    [liveOfferUserIds, mapSharing.locations]
  );

  const selectedSkill = filteredSkills.find((skill) => skill.id === selectedSkillId) ?? null;
  const selectedMapUser = mapSharing.locations.find(
    (location) => location.uid === selectedMapUserId
  ) ?? null;
  const selectedMapUserDistance =
    selectedMapUser &&
    locationForMap &&
    locationPrivacy.preferences.showApproximateDistance
      ? getApproximateDistanceLabel(locationForMap, selectedMapUser)
      : null;
  const selectedOfferPin = skillOfferPins.find((pin) => pin.uid === selectedOfferUserId) ?? null;
  const selectedOfferSkills = selectedOfferPin
    ? mapOfferSkills.filter((skill) => skill.userId === selectedOfferPin.uid)
    : [];
  const sharingStatus = locationPrivacy.loading
    ? 'Checking your location-sharing preferences.'
    : !locationPrivacy.preferences.locationAccessEnabled
      ? 'Location access is off. You can still browse the map around Cebu City.'
      : locationPrivacy.preferences.pauseDiscovery
        ? 'Location discovery is paused.'
        : locationPrivacy.preferences.visibility === 'Only me'
          ? 'Your location visibility is set to Only me.'
          : !locationPrivacy.preferences.showMeOnMap
            ? 'Sharing is off. Turn on Show me on the map in Profile Settings to share an approximate pin.'
            : mapLocation.location
              ? 'Your approximate location and active offers are shared only while the map is open.'
              : 'Allow location access to center the map and show your active offers while sharing.';

  const selectCategory = (category: Category | 'All') => {
    setSelectedCategory(category);
    setSelectedSkillId(null);
    setSelectedMapUserId(null);
    setSelectedOfferUserId(null);
  };

  const submitSwapRequest = async (requestedSkill: Skill, offeredSkill: Skill) => {
    if (!userProfile) return;
    try {
      await createSwapRequest({
        fromUserId: userProfile.uid,
        fromUserName: userProfile.name,
        fromUserInitials: userProfile.initials,
        toUserId: requestedSkill.userId,
        toUserName: requestedSkill.userName,
        toUserInitials: requestedSkill.userInitials,
        offeredSkillId: offeredSkill.id,
        offeredSkillTitle: offeredSkill.title,
        requestedSkillId: requestedSkill.id,
        requestedSkillTitle: requestedSkill.title,
        status: 'pending',
      });
      Alert.alert('Request sent', 'Your swap request has been sent.');
    } catch (error) {
      Alert.alert('Unable to send request', error instanceof Error ? error.message : 'Request failed');
    }
  };

  const sendSwapRequest = async (requestedSkill: Skill) => {
    if (!userProfile) return;
    try {
      const offeredSkills = (await getSkillsByUser(userProfile.uid))
        .filter((skill) => skill.type === 'offer');
      const [onlyOffer] = offeredSkills;
      if (offeredSkills.length === 0) {
        Alert.alert('Add a skill first', 'Post at least one offered skill before requesting swaps.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Add a skill', onPress: () => router.push('/(tabs)/create') },
        ]);
        return;
      }
      if (offeredSkills.length === 1 && onlyOffer) {
        await submitSwapRequest(requestedSkill, onlyOffer);
        return;
      }
      setSwapSelection({ requestedSkill, offeredSkills });
    } catch (error) {
      Alert.alert('Unable to send request', error instanceof Error ? error.message : 'Request failed');
    }
  };

  const selectOfferedSkill = (offeredSkill: Skill) => {
    const selection = swapSelection;
    setSwapSelection(null);
    if (selection) {
      void submitSwapRequest(selection.requestedSkill, offeredSkill);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: '#EEECE6' }]}>
      <GoogleMapCanvas
        currentLocation={locationForMap}
        autoCenterOnLocation={mapIsActive && locationForMap !== null}
        sharedLocations={memberLocationsWithoutOfferPins}
        skillOfferPins={skillOfferPins}
        selectedOfferUserId={selectedOfferUserId}
        showApproximateDistance={locationPrivacy.preferences.showApproximateDistance}
        selectedUserId={selectedMapUserId}
        onSelectLocation={(mapUserId) => {
          setSelectedMapUserId(mapUserId);
          setSelectedSkillId(null);
          setSelectedOfferUserId(null);
          setShowList(false);
        }}
        onSelectOfferArea={(offerUserId) => {
          setSelectedOfferUserId(offerUserId);
          setSelectedMapUserId(null);
          setSelectedSkillId(null);
          setShowList(false);
        }}
      />

      <View style={[styles.content, { paddingTop: insets.top + 10 }]}>
        <View style={styles.topRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={styles.backButton}
            activeOpacity={0.75}
          >
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </TouchableOpacity>
          <View style={styles.nearbyLabel}>
            <Ionicons name="sparkles" size={13} color={colors.muted} />
            <Text style={styles.nearbyText}>SKILL EXPLORER</Text>
          </View>
          <View style={styles.radiusPill}>
            <Text style={styles.radiusText}>Google Maps</Text>
          </View>
        </View>

        <Text style={styles.title}>Explore map</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={(value) => {
              setSearch(value);
              setSelectedSkillId(null);
              setSelectedMapUserId(null);
              setSelectedOfferUserId(null);
            }}
            placeholder="Search skills nearby..."
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel="Search map skills"
          />
          {!!search && (
            <TouchableOpacity
              onPress={() => {
                setSearch('');
                setSelectedOfferUserId(null);
              }}
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          horizontal
          data={['All', ...CATEGORIES.map((category) => category.label)] as (Category | 'All')[]}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item }) => {
            const category = CATEGORIES.find((entry) => entry.label === item);
            const active = selectedCategory === item;
            return (
              <TouchableOpacity
                onPress={() => selectCategory(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.chip, active && styles.chipActive]}
                activeOpacity={0.8}
              >
                {category && <Text style={styles.chipEmoji}>{category.emoji}</Text>}
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item === 'All' ? '✦  All' : item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
        {(mapSharing.error || skillMapError) && (
          <Text style={styles.locationError}>{mapSharing.error || skillMapError}</Text>
        )}
      </View>

      <View style={[styles.mapTools, { top: insets.top + 250 }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Show skills list"
          onPress={() => setShowList((visible) => !visible)}
          style={styles.mapTool}
          activeOpacity={0.75}
        >
          <Ionicons name={showList ? 'map-outline' : 'menu'} size={21} color={colors.ink} />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Center map on my location"
          onPress={() => {
            setShowPrivateLocation(true);
            void mapLocation.requestLocation();
          }}
          disabled={mapLocation.status === 'requesting'}
          style={[styles.mapTool, styles.locationTool]}
          activeOpacity={0.75}
        >
          {mapLocation.status === 'requesting' ? (
            <ActivityIndicator size="small" color={colors.ink} />
          ) : (
            <Ionicons name="locate" size={20} color={colors.ink} />
          )}
        </TouchableOpacity>
      </View>

      {showList ? (
        <View style={[styles.listPanel, { bottom: panelBottom }]}>
          <View style={styles.panelHeading}>
            <Text style={styles.panelTitle}>Skills to explore</Text>
            <TouchableOpacity onPress={() => setShowList(false)} accessibilityLabel="Close skills list">
              <Ionicons name="close" size={21} color={colors.muted} />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {filteredSkills.map((skill) => (
              <TouchableOpacity
                key={skill.id}
                onPress={() => {
                  setSelectedSkillId(skill.id);
                  setSelectedMapUserId(null);
                  setSelectedOfferUserId(null);
                  setShowList(false);
                }}
                style={styles.listItem}
              >
                <Avatar initials={skill.userInitials} size={38} />
                <View style={styles.listItemText}>
                  <Text numberOfLines={1} style={styles.listItemTitle}>{skill.title}</Text>
                  <Text numberOfLines={1} style={styles.listItemSubtitle}>
                    {skill.userName} · {skill.category}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.muted} />
              </TouchableOpacity>
            ))}
            {filteredSkills.length === 0 && (
              <Text style={styles.emptyText}>No skills match your search yet.</Text>
            )}
          </ScrollView>
        </View>
      ) : selectedMapUser ? (
        <View style={[styles.skillPanel, { bottom: panelBottom }]}>
          <View style={styles.profileRow}>
            <Avatar initials={selectedMapUser.initials} size={52} />
            <View style={styles.profileDetails}>
              <Text style={styles.userName} numberOfLines={1}>{selectedMapUser.name}</Text>
              <Text style={styles.locationText}>
                Approximate location
                {selectedMapUserDistance ? ` · ${selectedMapUserDistance} away` : ''}
                {' · recently active'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setSelectedMapUserId(null)}
              accessibilityRole="button"
              accessibilityLabel="Close member location"
            >
              <Ionicons name="close" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>
          <Text style={styles.skillDescription}>
            This member chose to share an approximate location while using the map.
          </Text>
        </View>
      ) : selectedOfferPin ? (
        <View style={[styles.skillPanel, { bottom: panelBottom }]}>
          <View style={styles.profileRow}>
            <Avatar initials={selectedOfferPin.initials} size={48} />
            <View style={styles.profileDetails}>
              <Text style={styles.userName} numberOfLines={1}>{selectedOfferPin.name}</Text>
              <Text style={styles.locationText}>
                {selectedOfferPin.locationSource === 'live'
                  ? 'Approximate live location · Visible while sharing'
                  : 'Approximate service area · Visible while offline'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setSelectedOfferUserId(null)}
              accessibilityRole="button"
              accessibilityLabel="Close offers"
            >
              <Ionicons name="close" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>
          <Text style={styles.offerSectionTitle}>Skills offered</Text>
          <ScrollView style={styles.offerList} showsVerticalScrollIndicator={false}>
            {selectedOfferSkills.map((skill) => (
              <View key={skill.id} style={[styles.offerRow, { borderTopColor: colors.border }]}>
                <View style={styles.offerDetails}>
                  <Text style={styles.offerTitle} numberOfLines={1}>{skill.title}</Text>
                  <Text style={styles.offerCategory}>{skill.category}</Text>
                </View>
                {selectedOfferPin.uid !== userId && (
                  <TouchableOpacity
                    onPress={() => void sendSwapRequest(skill)}
                    style={styles.offerSwapButton}
                    accessibilityRole="button"
                    accessibilityLabel={`Request to swap for ${skill.title}`}
                  >
                    <Text style={styles.offerSwapButtonText}>Let's swap</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </ScrollView>
        </View>
      ) : selectedSkill ? (
        <View style={[styles.skillPanel, { bottom: panelBottom }]}>
          <View style={styles.profileRow}>
            <Avatar initials={selectedSkill.userInitials} size={52} />
            <View style={styles.profileDetails}>
              <View style={styles.nameAndType}>
                <Text style={styles.userName} numberOfLines={1}>{selectedSkill.userName}</Text>
                <Text style={styles.typePill}>
                  {selectedSkill.type === 'offer' ? 'Offering' : 'Looking for'}
                </Text>
              </View>
              <Text style={styles.locationText}>Location unavailable</Text>
            </View>
          </View>
          <Text style={styles.skillTitle} numberOfLines={1}>{selectedSkill.title}</Text>
          <Text style={styles.skillDescription} numberOfLines={2}>
            {selectedSkill.description || 'Connect with this member to learn more about their skill.'}
          </Text>
          <View style={styles.panelDivider} />
          <View style={styles.skillFooter}>
            <Text style={styles.categoryBadge}>
              {CATEGORIES.find((category) => category.label === selectedSkill.category)?.emoji ?? '✦'}  {selectedSkill.category}
            </Text>
            <TouchableOpacity
              onPress={() => sendSwapRequest(selectedSkill)}
              style={styles.swapButton}
              activeOpacity={0.8}
            >
              <Text style={styles.swapButtonText}>Let's swap</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.emptyPanel, { bottom: panelBottom }]}>
          <Text style={styles.emptyTitle}>Explore the map</Text>
          <Text style={styles.emptyText}>
            {sharingStatus}
          </Text>
          {mapLocation.error && (
            <Text style={styles.locationError}>{mapLocation.error}</Text>
          )}
          {(mapLocation.status === 'needs-consent' || mapLocation.status === 'denied') &&
          locationPrivacy.preferences.locationAccessEnabled ? (
            <TouchableOpacity
              onPress={() => void mapLocation.requestLocation()}
              style={styles.locationButton}
              activeOpacity={0.8}
            >
              <Ionicons name="locate" size={16} color="#FFFFFF" />
              <Text style={styles.locationButtonText}>Use my location</Text>
            </TouchableOpacity>
          ) : null}
          {mapSharing.locations.length === 0 && skillOfferPins.length === 0 && (
            <Text style={styles.emptyText}>
              No members are currently sharing a location or showing active offers on the map.
            </Text>
          )}
        </View>
      )}
      <SwapSkillPicker
        visible={swapSelection !== null}
        offeredSkills={swapSelection?.offeredSkills ?? []}
        requestedSkill={swapSelection?.requestedSkill ?? null}
        onSelect={selectOfferedSkill}
        onClose={() => setSwapSelection(null)}
      />
    </View>
  );
}

const getStyles = (
  colors: typeof import('../../src/constants/Colors').Colors,
  isDesktop: boolean
) =>
  StyleSheet.create({
    screen: { flex: 1, overflow: 'hidden' },
    content: {
      zIndex: 2,
      paddingHorizontal: Theme.spacing.lg,
      ...(isDesktop
        ? {
            position: 'absolute' as const,
            top: 24,
            left: 24,
            width: 420,
            maxWidth: '100%' as const,
            paddingTop: 18,
            paddingBottom: 8,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
          }
        : {}),
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    backButton: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.9)',
      borderWidth: 1,
      borderColor: 'rgba(20,19,18,0.08)',
    },
    nearbyLabel: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    nearbyText: {
      color: colors.muted,
      fontFamily: 'Nunito_700Bold',
      fontSize: 11,
      letterSpacing: 1.2,
    },
    radiusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 13,
      paddingVertical: 9,
      borderRadius: Theme.borderRadius.full,
      backgroundColor: 'rgba(255,255,255,0.92)',
      borderWidth: 1,
      borderColor: 'rgba(20,19,18,0.06)',
    },
    radiusText: {
      color: colors.ink,
      fontFamily: 'Nunito_600SemiBold',
      fontSize: 12,
    },
    title: {
      color: colors.ink,
      fontFamily: 'DMSerifDisplay_400Regular',
      fontSize: 39,
      lineHeight: 48,
      letterSpacing: -0.8,
      marginTop: 7,
      marginBottom: 15,
    },
    searchBox: {
      height: 54,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      borderRadius: 19,
      backgroundColor: 'rgba(255,255,255,0.96)',
      borderWidth: 1,
      borderColor: 'rgba(20,19,18,0.1)',
      shadowColor: '#443F37',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
    },
    searchInput: {
      flex: 1,
      color: colors.ink,
      fontFamily: 'Nunito_400Regular',
      fontSize: 14,
    },
    chipRow: {
      gap: 9,
      paddingVertical: 13,
      paddingRight: Theme.spacing.lg,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: Theme.borderRadius.full,
      backgroundColor: 'rgba(255,255,255,0.93)',
      borderWidth: 1,
      borderColor: 'rgba(20,19,18,0.09)',
      shadowColor: '#443F37',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    chipActive: {
      backgroundColor: colors.ink,
      borderColor: colors.ink,
    },
    chipEmoji: { fontSize: 13 },
    chipText: {
      color: colors.ink,
      fontFamily: 'Nunito_600SemiBold',
      fontSize: 13,
    },
    chipTextActive: { color: '#FFFFFF' },
    mapTools: {
      position: 'absolute',
      right: 18,
      zIndex: 3,
    },
    mapTool: {
      width: 46,
      height: 46,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 23,
      backgroundColor: 'rgba(255,255,255,0.97)',
      borderWidth: 1,
      borderColor: 'rgba(20,19,18,0.08)',
      shadowColor: '#352F27',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.12,
      shadowRadius: 6,
      elevation: 4,
    },
    locationTool: { marginTop: 10 },
    locationError: {
      marginTop: 7,
      color: colors.statusRed,
      fontFamily: 'Nunito_600SemiBold',
      fontSize: 12,
    },
    locationButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
      alignSelf: 'flex-start',
      marginTop: 12,
      paddingHorizontal: 15,
      paddingVertical: 10,
      borderRadius: Theme.borderRadius.full,
      backgroundColor: colors.ink,
    },
    locationButtonText: {
      color: '#FFFFFF',
      fontFamily: 'Nunito_700Bold',
      fontSize: 12,
    },
    skillPanel: {
      position: 'absolute',
      left: 18,
      right: 18,
      ...(isDesktop ? { width: 420, right: undefined } : {}),
      zIndex: 4,
      padding: 18,
      borderRadius: 30,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: 'rgba(20,19,18,0.06)',
      shadowColor: '#443F37',
      shadowOffset: { width: 0, height: 7 },
      shadowOpacity: 0.13,
      shadowRadius: 18,
      elevation: 10,
    },
    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    profileDetails: { flex: 1, minWidth: 0 },
    nameAndType: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
    },
    userName: {
      flexShrink: 1,
      color: colors.ink,
      fontFamily: 'Nunito_700Bold',
      fontSize: 15,
    },
    typePill: {
      overflow: 'hidden',
      color: colors.body,
      backgroundColor: colors.softSurface,
      borderRadius: Theme.borderRadius.full,
      paddingHorizontal: 9,
      paddingVertical: 4,
      fontFamily: 'Nunito_600SemiBold',
      fontSize: 10,
    },
    locationText: {
      marginTop: 4,
      color: colors.muted,
      fontFamily: 'Nunito_400Regular',
      fontSize: 12,
    },
    skillTitle: {
      color: colors.ink,
      fontFamily: 'DMSerifDisplay_400Regular',
      fontSize: 26,
      lineHeight: 32,
      marginTop: 14,
    },
    offerSectionTitle: {
      marginTop: 14,
      color: colors.ink,
      fontFamily: 'Nunito_700Bold',
      fontSize: 13,
    },
    offerList: { maxHeight: 180, marginTop: 4 },
    offerRow: {
      minHeight: 54,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      paddingVertical: 8,
    },
    offerDetails: { flex: 1, minWidth: 0 },
    offerTitle: { color: colors.ink, fontFamily: 'Nunito_700Bold', fontSize: 13 },
    offerCategory: { color: colors.muted, fontFamily: 'Nunito_400Regular', fontSize: 11 },
    offerSwapButton: {
      borderRadius: Theme.borderRadius.full,
      backgroundColor: colors.ink,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    offerSwapButtonText: { color: colors.white, fontFamily: 'Nunito_700Bold', fontSize: 11 },
    skillDescription: {
      color: colors.muted,
      fontFamily: 'Nunito_400Regular',
      fontSize: 13,
      lineHeight: 19,
      marginTop: 4,
    },
    panelDivider: {
      height: 1,
      marginTop: 14,
      marginBottom: 13,
      backgroundColor: colors.border,
    },
    skillFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    categoryBadge: {
      overflow: 'hidden',
      color: colors.body,
      backgroundColor: colors.softSurface,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 10,
      paddingVertical: 8,
      fontFamily: 'Nunito_600SemiBold',
      fontSize: 13,
    },
    swapButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 17,
      paddingVertical: 12,
      borderRadius: Theme.borderRadius.full,
      backgroundColor: colors.ink,
    },
    swapButtonText: {
      color: '#FFFFFF',
      fontFamily: 'Nunito_700Bold',
      fontSize: 13,
    },
    emptyPanel: {
      position: 'absolute',
      left: 18,
      right: 18,
      ...(isDesktop ? { width: 420, right: undefined } : {}),
      zIndex: 4,
      padding: 22,
      borderRadius: 24,
      backgroundColor: colors.surface,
    },
    emptyTitle: {
      color: colors.ink,
      fontFamily: 'DMSerifDisplay_400Regular',
      fontSize: 22,
    },
    emptyText: {
      marginTop: 4,
      color: colors.muted,
      fontFamily: 'Nunito_400Regular',
      fontSize: 13,
    },
    listPanel: {
      position: 'absolute',
      left: 18,
      right: 18,
      ...(isDesktop ? { width: 420, right: undefined } : {}),
      maxHeight: '48%',
      zIndex: 5,
      padding: 18,
      borderRadius: 26,
      backgroundColor: colors.surface,
      shadowColor: '#443F37',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.14,
      shadowRadius: 16,
      elevation: 9,
    },
    panelHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    panelTitle: {
      color: colors.ink,
      fontFamily: 'DMSerifDisplay_400Regular',
      fontSize: 22,
    },
    listItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    listItemText: { flex: 1 },
    listItemTitle: {
      color: colors.ink,
      fontFamily: 'Nunito_700Bold',
      fontSize: 14,
    },
    listItemSubtitle: {
      marginTop: 2,
      color: colors.muted,
      fontFamily: 'Nunito_400Regular',
      fontSize: 12,
    },
  });
