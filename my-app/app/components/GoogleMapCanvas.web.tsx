import { AdvancedMarker, APIProvider, Map } from '@vis.gl/react-google-maps';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import type { SharedMapLocation } from '../../src/types';
import type { MapCoordinates } from '../../src/hooks/useMapLocation';
import { getApproximateDistanceLabel } from '../../src/utils/location';
import MapMemberMarker from './MapMemberMarker';

const INITIAL_CENTER = { lat: 10.3157, lng: 123.8854 };
const LOCAL_ZOOM = 14;
const CITY_ZOOM = 12;
const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY?.trim();
const mapId = process.env.EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID?.trim() || 'DEMO_MAP_ID';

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

  if (!apiKey) {
    return (
      <View style={[styles.unavailable, { backgroundColor: '#EEECE6' }]}>
        <Text style={[styles.title, { color: colors.ink }]}>Google Maps needs a web API key</Text>
        <Text style={[styles.description, { color: colors.muted }]}>
          Set EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY to a browser-restricted Maps JavaScript API key, then restart Expo.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <APIProvider apiKey={apiKey}>
        <Map
          key={`${autoCenterOnLocation ? 'active' : 'inactive'}-${currentLocation ? 'located' : 'world'}`}
          mapId={mapId}
          defaultCenter={
            currentLocation
              ? { lat: currentLocation.latitude, lng: currentLocation.longitude }
              : INITIAL_CENTER
          }
          defaultZoom={currentLocation ? LOCAL_ZOOM : CITY_ZOOM}
          disableDefaultUI
          gestureHandling="greedy"
          style={styles.map}
          aria-label="Interactive Google map"
        >
          {currentLocation && (
            <AdvancedMarker
              position={{ lat: currentLocation.latitude, lng: currentLocation.longitude }}
              title="Your location — visible only to you"
              zIndex={100}
            >
              <View style={styles.currentLocationMarker}>
                <View style={[styles.currentLocationDot, { backgroundColor: colors.accent }]} />
              </View>
            </AdvancedMarker>
          )}
          {sharedLocations.map((location) => (
            <AdvancedMarker
              key={location.uid}
              position={{ lat: location.latitude, lng: location.longitude }}
              title={`${location.name} — approximate location${
                showApproximateDistance && currentLocation
                  ? `, ${getApproximateDistanceLabel(currentLocation, location)} away`
                  : ''
              }`}
              clickable
              zIndex={selectedUserId === location.uid ? 10 : 1}
              onClick={() => onSelectLocation?.(location.uid)}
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
            </AdvancedMarker>
          ))}
        </Map>
      </APIProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
  },
  map: {
    width: '100%',
    height: '100%',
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
});
