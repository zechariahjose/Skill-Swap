import Constants from 'expo-constants';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import type { SharedMapLocation } from '../../src/types';
import type { MapCoordinates } from '../../src/hooks/useMapLocation';
import { getApproximateDistanceLabel } from '../../src/utils/location';
import MapMemberMarker from './MapMemberMarker';

const INITIAL_REGION = {
  latitude: 10.3157,
  longitude: 123.8854,
  latitudeDelta: 0.16,
  longitudeDelta: 0.16,
};
const LOCAL_REGION_DELTA = 0.04;

type GoogleMapCanvasProps = {
  currentLocation?: MapCoordinates | null;
  autoCenterOnLocation?: boolean;
  sharedLocations?: SharedMapLocation[];
  showApproximateDistance?: boolean;
  selectedUserId?: string | null;
  onSelectLocation?: (userId: string) => void;
};

export default function GoogleMapCanvas({
  currentLocation = null,
  autoCenterOnLocation = false,
  sharedLocations = [],
  showApproximateDistance = true,
  selectedUserId = null,
  onSelectLocation,
}: GoogleMapCanvasProps) {
  const { colors } = useTheme();
  const mapRef = useRef<MapView | null>(null);
  const centeredOnUser = useRef(false);
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const mapsConfigured =
    Constants.expoConfig?.extra?.googleMapsConfigured?.[platform] === true;

  useEffect(() => {
    if (!autoCenterOnLocation || !currentLocation) {
      centeredOnUser.current = false;
      return;
    }

    if (!centeredOnUser.current) {
      centeredOnUser.current = true;
      mapRef.current?.animateToRegion(
        {
          ...currentLocation,
          latitudeDelta: LOCAL_REGION_DELTA,
          longitudeDelta: LOCAL_REGION_DELTA,
        },
        500
      );
    }
  }, [autoCenterOnLocation, currentLocation]);

  if (!mapsConfigured) {
    return (
      <View style={[styles.unavailable, { backgroundColor: '#EEECE6' }]}>
        <Text style={[styles.title, { color: colors.ink }]}>Google Maps needs a platform API key</Text>
        <Text style={[styles.description, { color: colors.muted }]}>
          Configure GOOGLE_MAPS_ANDROID_API_KEY or GOOGLE_MAPS_IOS_API_KEY and rebuild the native app.
        </Text>
      </View>
    );
  }

  return (
    <MapView
      key={`${autoCenterOnLocation ? 'active' : 'inactive'}-${currentLocation ? 'located' : 'world'}`}
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      provider={PROVIDER_GOOGLE}
      initialRegion={
        currentLocation && autoCenterOnLocation
          ? {
              ...currentLocation,
              latitudeDelta: LOCAL_REGION_DELTA,
              longitudeDelta: LOCAL_REGION_DELTA,
            }
          : INITIAL_REGION
      }
      showsCompass
      showsScale
      toolbarEnabled
      accessibilityLabel="Interactive Google map"
    >
      {currentLocation && (
        <Marker
          coordinate={currentLocation}
          title="Your location"
          description="Your precise location stays on this device."
          anchor={{ x: 0.5, y: 0.5 }}
        >
          <View style={styles.currentLocationMarker}>
            <View style={[styles.currentLocationDot, { backgroundColor: colors.accent }]} />
          </View>
        </Marker>
      )}
      {sharedLocations.map((location) => (
        <Marker
          key={location.uid}
          coordinate={{ latitude: location.latitude, longitude: location.longitude }}
          title={location.name}
          description={
            showApproximateDistance && currentLocation
              ? `Approximate location · ${getApproximateDistanceLabel(currentLocation, location)} away`
              : 'Approximate location'
          }
          anchor={{ x: 0.5, y: 1 }}
          zIndex={selectedUserId === location.uid ? 2 : 1}
          onPress={() => onSelectLocation?.(location.uid)}
        >
          <MapMemberMarker
            name={location.name}
            initials={location.initials}
            avatar={location.avatar}
            distance={
              showApproximateDistance && currentLocation
                ? getApproximateDistanceLabel(currentLocation, location)
                : null
            }
            selected={selectedUserId === location.uid}
          />
        </Marker>
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  unavailable: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  title: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 17,
    textAlign: 'center',
  },
  description: {
    marginTop: 8,
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  currentLocationMarker: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: 'rgba(74,70,65,0.18)',
  },
  currentLocationDot: {
    width: 12,
    height: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 6,
  },
});
