import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GoogleMapCanvas from '../components/GoogleMapCanvas';
import { Theme } from '../src/constants/Theme';
import { useAuthContext } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import {
  getSkillMapLocation,
  removeSkillMapLocation,
  saveSkillMapLocation,
} from '../src/firebase/skillMapLocations';
import type { SkillMapLocation } from '../src/types';
import type { MapCoordinates } from '../src/hooks/useMapLocation';
import { useResponsiveLayout } from '../src/hooks/useResponsiveLayout';

export default function ServiceAreaScreen() {
  const { firebaseUser } = useAuthContext();
  const { colors } = useTheme();
  const { isWideScreen } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const userId = firebaseUser?.uid ?? null;
  const [savedArea, setSavedArea] = useState<SkillMapLocation | null>(null);
  const [selectedArea, setSelectedArea] = useState<MapCoordinates | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!userId) {
      setLoading(false);
      setError('Sign in to manage your offer map area.');
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError(null);
    void getSkillMapLocation(userId)
      .then((area) => {
        if (!active) return;
        setSavedArea(area);
        setSelectedArea(area);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : 'Could not load your saved map area.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const saveArea = async () => {
    if (!userId || !selectedArea) return;
    try {
      setSaving(true);
      setError(null);
      const area = await saveSkillMapLocation(userId, selectedArea);
      setSavedArea(area);
      router.back();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not publish your service area.');
    } finally {
      setSaving(false);
    }
  };

  const stopShowingOffers = async () => {
    if (!userId) return;
    try {
      setSaving(true);
      setError(null);
      await removeSkillMapLocation(userId);
      setSavedArea(null);
      setSelectedArea(null);
      router.back();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : 'Could not remove your offer map area.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <GoogleMapCanvas
        initialMapCenter={savedArea}
        serviceAreaSelection={selectedArea}
        onChooseServiceArea={loading ? undefined : setSelectedArea}
      />

      <View
        style={[
          styles.header,
          isWideScreen && styles.desktopHeader,
          { top: insets.top + 10 },
        ]}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
        </TouchableOpacity>
        <View style={[styles.headerTitle, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.ink }]}>Offer map area</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>Choose an approximate point</Text>
        </View>
      </View>

      <View
        style={[
          styles.panel,
          isWideScreen && styles.desktopPanel,
          { bottom: insets.bottom + 16, backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.panelTitle, { color: colors.ink }]}>
          {savedArea ? 'Update your public area' : 'Show your offers on the map'}
        </Text>
        <Text style={[styles.panelDescription, { color: colors.muted }]}>
          Tap the map to choose one area for your offers. We round it to an approximate location. It stays visible while you are logged out; live location sharing remains separate.
        </Text>
        {selectedArea && (
          <Text style={[styles.selectedLabel, { color: colors.accent }]}>
            Approximate area selected
          </Text>
        )}
        {error && <Text style={[styles.error, { color: colors.statusRed }]}>{error}</Text>}

        <TouchableOpacity
          accessibilityRole="button"
          disabled={!selectedArea || loading || saving}
          onPress={() => void saveArea()}
          style={[
            styles.primaryButton,
            { backgroundColor: colors.ink },
            (!selectedArea || loading || saving) && styles.disabledButton,
          ]}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={[styles.primaryButtonText, { color: colors.white }]}>
              {savedArea ? 'Save area' : 'Publish offers on map'}
            </Text>
          )}
        </TouchableOpacity>

        {savedArea && (
          <TouchableOpacity
            accessibilityRole="button"
            disabled={loading || saving}
            onPress={() => void stopShowingOffers()}
            style={[styles.removeButton, { borderColor: colors.border }]}
          >
            <Text style={[styles.removeButtonText, { color: colors.body }]}>Stop showing offers on map</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    position: 'absolute',
    left: Theme.spacing.md,
    right: Theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  desktopHeader: {
    right: undefined,
    width: 500,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  title: { fontFamily: 'Nunito_700Bold', fontSize: 14 },
  subtitle: { fontFamily: 'Nunito_400Regular', fontSize: 11 },
  panel: {
    position: 'absolute',
    left: Theme.spacing.md,
    right: Theme.spacing.md,
    padding: Theme.spacing.md,
    borderWidth: 1,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 8,
  },
  desktopPanel: {
    right: undefined,
    width: 440,
  },
  panelTitle: { fontFamily: 'Nunito_700Bold', fontSize: 16 },
  panelDescription: {
    marginTop: 6,
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  selectedLabel: {
    marginTop: 8,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
  },
  error: {
    marginTop: 8,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
  },
  primaryButton: {
    minHeight: 46,
    marginTop: 12,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: { opacity: 0.5 },
  primaryButtonText: { fontFamily: 'Nunito_700Bold', fontSize: 13 },
  removeButton: {
    minHeight: 42,
    marginTop: 8,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButtonText: { fontFamily: 'Nunito_600SemiBold', fontSize: 12 },
});
