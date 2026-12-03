import { useCallback, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { getLocationAccessEnabled } from './useLocationPrivacySettings';

export type MapCoordinates = {
  latitude: number;
  longitude: number;
};

type MapLocationStatus = 'loading' | 'needs-consent' | 'requesting' | 'denied' | 'ready' | 'error';

type MapLocationState = {
  userId: string | null;
  status: MapLocationStatus;
  location: MapCoordinates | null;
  error: string | null;
};

const initialState: MapLocationState = {
  userId: null,
  status: 'loading',
  location: null,
  error: null,
};

function consentStorageKey(userId: string) {
  return `@skillswap/map-location-consent:${userId}`;
}

export function resetMapLocationConsent(userId: string) {
  return AsyncStorage.removeItem(consentStorageKey(userId));
}

function getLocationErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return `Could not get your location: ${error.message}`;
  }
  return 'Could not get your location. Check that location services are available, then try again.';
}

export function useMapLocation(
  userId: string | null,
  locationAccessEnabled = true,
  screenIsActive = true
) {
  const [state, setState] = useState<MapLocationState>(initialState);
  const [consentRevision, setConsentRevision] = useState(0);
  const currentUserId = useRef(userId);
  currentUserId.current = userId;

  const setStateForUser = useCallback((uid: string | null, next: Omit<MapLocationState, 'userId'>) => {
    if (currentUserId.current === uid) {
      setState({ userId: uid, ...next });
    }
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;
    let refreshTimer: ReturnType<typeof setInterval> | null = null;
    const update = (next: Omit<MapLocationState, 'userId'>) => {
      if (active) setState({ userId, ...next });
    };

    update({ status: 'loading', location: null, error: null });
    if (!userId) {
      update({ status: 'error', location: null, error: 'Sign in to share your location and open the map.' });
      return () => {
        active = false;
      };
    }

    if (!screenIsActive) {
      update({ status: 'loading', location: null, error: null });
      return () => {
        active = false;
      };
    }

    if (!locationAccessEnabled) {
      update({
        status: 'needs-consent',
        location: null,
        error: 'Turn on Location access in Profile Settings to use your location.',
      });
      return () => {
        active = false;
      };
    }

    const loadLocation = async () => {
      try {
        const accessIsEnabled = await getLocationAccessEnabled(userId);
        if (!active) return;
        if (!accessIsEnabled) {
          update({
            status: 'needs-consent',
            location: null,
            error: 'Turn on Location access in Profile Settings to open the map.',
          });
          return;
        }

        const hasConsented = await AsyncStorage.getItem(consentStorageKey(userId));
        if (!active) return;
        if (hasConsented !== 'granted') {
          update({ status: 'needs-consent', location: null, error: null });
          return;
        }

        const permission = await Location.getForegroundPermissionsAsync();
        if (!active) return;
        if (!permission.granted) {
          update({
            status: 'needs-consent',
            location: null,
            error: 'Location access is required. Allow it in your browser or device settings, then try again.',
          });
          return;
        }

        const refreshLocation = async () => {
          try {
            const position = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            if (!active) return;
            update({
              status: 'ready',
              location: {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
              },
              error: null,
            });
          } catch (error) {
            update({
              status: 'error',
              location: null,
              error: getLocationErrorMessage(error),
            });
          }
        };

        await refreshLocation();
        if (active) {
          refreshTimer = setInterval(() => void refreshLocation(), 60_000);
        }
      } catch (error) {
        update({
          status: 'error',
          location: null,
          error: getLocationErrorMessage(error),
        });
      }
    };

    void loadLocation();

    return () => {
      active = false;
      if (refreshTimer) clearInterval(refreshTimer);
    };
  }, [consentRevision, locationAccessEnabled, screenIsActive, userId]));

  const requestLocation = useCallback(async () => {
    if (!userId) {
      setStateForUser(null, {
        status: 'error',
        location: null,
        error: 'Sign in to share your location and open the map.',
      });
      return;
    }

    setStateForUser(userId, { status: 'requesting', location: null, error: null });
    try {
      if (!(await getLocationAccessEnabled(userId))) {
        setStateForUser(userId, {
          status: 'needs-consent',
          location: null,
          error: 'Turn on Location access in Profile Settings to open the map.',
        });
        return;
      }

      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setStateForUser(userId, {
          status: 'denied',
          location: null,
          error: permission.canAskAgain
            ? 'Location permission is required to open the map. Please allow it to continue.'
            : 'Location access is blocked. Enable it in your browser or device settings, then try again.',
        });
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      await AsyncStorage.setItem(consentStorageKey(userId), 'granted');
      setStateForUser(userId, {
        status: 'ready',
        location: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        },
        error: null,
      });
      setConsentRevision((revision) => revision + 1);
    } catch (error) {
      setStateForUser(userId, {
        status: 'error',
        location: null,
        error: getLocationErrorMessage(error),
      });
    }
  }, [setStateForUser, userId]);

  const currentState = state.userId === userId ? state : initialState;
  return { ...currentState, requestLocation };
}
