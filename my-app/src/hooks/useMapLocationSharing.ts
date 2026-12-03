import { useEffect, useRef, useState } from 'react';
import { User, SharedMapLocation } from '../types';
import { clearMapLocation, publishMapLocation, subscribeToMapLocations } from '../firebase/mapLocations';
import type { MapCoordinates } from './useMapLocation';
import type { LocationPrivacyPreferences } from './useLocationPrivacySettings';

type MapLocationSharingInput = {
  userId: string | null;
  userProfile: User | null;
  location: MapCoordinates | null;
  preferences: LocationPrivacyPreferences;
  preferencesLoading: boolean;
  focused: boolean;
};

export function canShareMapLocation({
  userId,
  userProfile,
  location,
  preferences,
  preferencesLoading,
  focused,
}: MapLocationSharingInput) {
  return (
    focused &&
    !preferencesLoading &&
    preferences.locationAccessEnabled &&
    preferences.showMeOnMap &&
    preferences.shareLocationConsent &&
    !preferences.pauseDiscovery &&
    preferences.visibility !== 'Only me' &&
    userId !== null &&
    userProfile?.uid === userId &&
    location !== null
  );
}

const syncIntervalMs = 60_000;

export function useMapLocationSharing({
  userId,
  userProfile,
  location,
  preferences,
  preferencesLoading,
  focused,
}: MapLocationSharingInput) {
  const [locations, setLocations] = useState<SharedMapLocation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const latestInput = useRef<MapLocationSharingInput>({
    userId,
    userProfile,
    location,
    preferences,
    preferencesLoading,
    focused,
  });
  latestInput.current = {
    userId,
    userProfile,
    location,
    preferences,
    preferencesLoading,
    focused,
  };
  const syncRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!focused || !userId) {
      setLocations([]);
      setError(null);
      return;
    }

    let active = true;
    let clearedWhileHidden = false;
    let pendingSync = Promise.resolve();
    const sync = () => {
      const current = latestInput.current;
      pendingSync = pendingSync
        .catch(() => undefined)
        .then(async () => {
          if (!active || current.userId !== userId) return;
          const profile = current.userProfile;
          const position = current.location;
          const visibility = current.preferences.visibility;
          const canShare = canShareMapLocation(current);

          if (!canShare || !profile || !position || visibility === 'Only me') {
            if (clearedWhileHidden) return;
            clearedWhileHidden = true;
            await clearMapLocation(userId);
            return;
          }

          clearedWhileHidden = false;
          setError(null);
          await publishMapLocation(profile, position, visibility);
        })
        .catch((syncError: unknown) => {
          if (active) {
            setError(
              syncError instanceof Error
                ? syncError.message
                : 'Could not update your shared map location.'
            );
          }
        });
    };

    syncRef.current = sync;
    let unsubscribeLocations: (() => void) | undefined;
    try {
      unsubscribeLocations = subscribeToMapLocations(
        userId,
        setLocations,
        (subscriptionError) => setError(subscriptionError.message)
      );
    } catch (subscriptionError) {
      setError(
        subscriptionError instanceof Error
          ? subscriptionError.message
          : 'Could not subscribe to shared map locations.'
      );
    }

    sync();
    const timer = setInterval(sync, syncIntervalMs);

    return () => {
      active = false;
      clearInterval(timer);
      unsubscribeLocations?.();
      syncRef.current = () => {};
      pendingSync = pendingSync
        .catch(() => undefined)
        .then(() => clearMapLocation(userId))
        .catch((cleanupError: unknown) => {
          console.error('Could not clear the shared map location:', cleanupError);
        });
    };
  }, [focused, userId]);

  useEffect(() => {
    if (focused) syncRef.current();
  }, [
    focused,
    location?.latitude,
    location?.longitude,
    preferences.locationAccessEnabled,
    preferences.showMeOnMap,
    preferences.pauseDiscovery,
    preferences.visibility,
    preferencesLoading,
    userId,
    userProfile,
  ]);

  return { locations, error };
}
