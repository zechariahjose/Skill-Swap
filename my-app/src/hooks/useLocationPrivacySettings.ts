import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type LocationVisibility = 'Everyone' | 'Connections' | 'Only me';

export type LocationPrivacyPreferences = {
  locationAccessEnabled: boolean;
  showMeOnMap: boolean;
  shareLocationConsent: boolean;
  showApproximateDistance: boolean;
  visibility: LocationVisibility;
  pauseDiscovery: boolean;
};

const defaultPreferences: LocationPrivacyPreferences = {
  locationAccessEnabled: true,
  showMeOnMap: false,
  shareLocationConsent: false,
  showApproximateDistance: true,
  visibility: 'Everyone',
  pauseDiscovery: false,
};

type SettingsState = {
  userId: string | null;
  preferences: LocationPrivacyPreferences;
  loading: boolean;
  saving: boolean;
  error: string | null;
};

const initialState: SettingsState = {
  userId: null,
  preferences: defaultPreferences,
  loading: true,
  saving: false,
  error: null,
};

function storageKey(userId: string) {
  return `@skillswap/location-privacy-settings:${userId}`;
}

function isLocationVisibility(value: unknown): value is LocationVisibility {
  return value === 'Everyone' || value === 'Connections' || value === 'Only me';
}

function parsePreferences(value: string): LocationPrivacyPreferences {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Stored settings are invalid.');
  }

  const candidate = parsed as Record<string, unknown>;
  if (
    (candidate.locationAccessEnabled !== undefined &&
      typeof candidate.locationAccessEnabled !== 'boolean') ||
    typeof candidate.showMeOnMap !== 'boolean' ||
    (candidate.shareLocationConsent !== undefined &&
      typeof candidate.shareLocationConsent !== 'boolean') ||
    typeof candidate.showApproximateDistance !== 'boolean' ||
    typeof candidate.pauseDiscovery !== 'boolean' ||
    !isLocationVisibility(candidate.visibility)
  ) {
    throw new Error('Stored settings are invalid.');
  }

  return {
    locationAccessEnabled: candidate.locationAccessEnabled !== false,
    showMeOnMap:
      candidate.shareLocationConsent === true && candidate.showMeOnMap === true,
    shareLocationConsent: candidate.shareLocationConsent === true,
    showApproximateDistance: candidate.showApproximateDistance,
    visibility: candidate.visibility,
    pauseDiscovery: candidate.pauseDiscovery,
  };
}

export async function getLocationAccessEnabled(userId: string): Promise<boolean> {
  const stored = await AsyncStorage.getItem(storageKey(userId));
  return stored ? parsePreferences(stored).locationAccessEnabled : defaultPreferences.locationAccessEnabled;
}

export function useLocationPrivacySettings(userId: string | null, enabled: boolean) {
  const [state, setState] = useState<SettingsState>(initialState);
  const currentUserId = useRef(userId);
  currentUserId.current = userId;

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    setState({
      userId,
      preferences: defaultPreferences,
      loading: Boolean(userId),
      saving: false,
      error: null,
    });

    if (!userId) {
      setState({
        userId: null,
        preferences: defaultPreferences,
        loading: false,
        saving: false,
        error: 'Sign in to manage location privacy settings.',
      });
      return () => {
        active = false;
      };
    }

    const loadPreferences = async () => {
      try {
        const stored = await AsyncStorage.getItem(storageKey(userId));
        if (!active) return;
        setState({
          userId,
          preferences: stored ? parsePreferences(stored) : defaultPreferences,
          loading: false,
          saving: false,
          error: null,
        });
      } catch {
        if (!active) return;
        setState({
          userId,
          preferences: defaultPreferences,
          loading: false,
          saving: false,
          error: 'Could not load location privacy settings. Close and reopen Settings to try again.',
        });
      }
    };

    void loadPreferences();
    return () => {
      active = false;
    };
  }, [enabled, userId]);

  const updatePreferences = useCallback(async (changes: Partial<LocationPrivacyPreferences>) => {
    if (!enabled || !userId || state.userId !== userId || state.loading || state.saving) return false;

    const previous = state.preferences;
    const next = {
      ...previous,
      ...changes,
      ...(changes.showMeOnMap === true ? { shareLocationConsent: true } : {}),
    };
    setState({ ...state, preferences: next, saving: true, error: null });
    try {
      await AsyncStorage.setItem(storageKey(userId), JSON.stringify(next));
      if (currentUserId.current === userId) {
        setState((current) =>
          current.userId === userId ? { ...current, saving: false } : current
        );
      }
      return true;
    } catch {
      if (currentUserId.current === userId) {
        setState((current) =>
          current.userId === userId
            ? {
                ...current,
                preferences: previous,
                saving: false,
                error: 'Could not save this setting. Please try again.',
              }
            : current
        );
      }
      return false;
    }
  }, [enabled, state, userId]);

  const currentState = state.userId === userId
    ? state
    : { ...initialState, userId };

  return { ...currentState, updatePreferences };
}
