import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import type { SharedMapLocation } from '../../src/types';
import type { MapCoordinates } from '../../src/hooks/useMapLocation';
import { getApproximateDistanceLabel } from '../../src/utils/location';

const INITIAL_CENTER = { lat: 20, lng: 0 };
const LOCAL_ZOOM = 14;
const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY?.trim();

type GoogleMapCanvasProps = {
  currentLocation?: MapCoordinates | null;
  autoCenterOnLocation?: boolean;
  sharedLocations?: SharedMapLocation[];
  showApproximateDistance?: boolean;
  onSelectLocation?: (userId: string) => void;
};

export default function GoogleMapCanvas({
  currentLocation = null,
  autoCenterOnLocation = false,
  sharedLocations = [],
  showApproximateDistance = true,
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
          defaultCenter={
            currentLocation
              ? { lat: currentLocation.latitude, lng: currentLocation.longitude }
              : INITIAL_CENTER
          }
          defaultZoom={currentLocation ? LOCAL_ZOOM : 2}
          disableDefaultUI
          gestureHandling="greedy"
          style={styles.map}
          aria-label="Interactive Google map"
        >
          {currentLocation && (
            <Marker
              position={{ lat: currentLocation.latitude, lng: currentLocation.longitude }}
              title="You — visible only to you"
              label="You"
            />
          )}
          {sharedLocations.map((location) => (
            <Marker
              key={location.uid}
              position={{ lat: location.latitude, lng: location.longitude }}
              title={`${location.name} — approximate location${
                showApproximateDistance && currentLocation
                  ? `, ${getApproximateDistanceLabel(currentLocation, location)} away`
                  : ''
              }`}
              label={location.initials}
              onClick={() => onSelectLocation?.(location.uid)}
            />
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
