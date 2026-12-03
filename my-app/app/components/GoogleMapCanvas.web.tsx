import { AdvancedMarker, APIProvider, Map } from '@vis.gl/react-google-maps';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import type { SharedMapLocation, SkillMapOfferPin } from '../../src/types';
import type { MapCoordinates } from '../../src/hooks/useMapLocation';
import { getApproximateDistanceLabel } from '../../src/utils/location';
import MapMemberMarker, { type MapMarkerDensity } from './MapMemberMarker';

const INITIAL_CENTER = { lat: 10.3157, lng: 123.8854 };
const LOCAL_ZOOM = 14;
const CITY_ZOOM = 12;
const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY?.trim();
const mapId = process.env.EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID?.trim() || 'DEMO_MAP_ID';

function getMarkerDensity(zoom: number): MapMarkerDensity {
  if (zoom < 11.5) return 'compact';
  if (zoom < 14) return 'standard';
  return 'detailed';
}

type GoogleMapCanvasProps = {
  currentLocation?: MapCoordinates | null;
  autoCenterOnLocation?: boolean;
  initialMapCenter?: MapCoordinates | null;
  serviceAreaSelection?: MapCoordinates | null;
  onChooseServiceArea?: (coordinates: MapCoordinates) => void;
  sharedLocations?: SharedMapLocation[];
  showApproximateDistance?: boolean;
  selectedUserId?: string | null;
  onSelectLocation?: (userId: string) => void;
  skillOfferPins?: SkillMapOfferPin[];
  selectedOfferUserId?: string | null;
  onSelectOfferArea?: (userId: string) => void;
};

export default function GoogleMapCanvas({
  currentLocation = null,
  autoCenterOnLocation = false,
  initialMapCenter = null,
  serviceAreaSelection = null,
  onChooseServiceArea,
  sharedLocations = [],
  showApproximateDistance = true,
  selectedUserId = null,
  onSelectLocation,
  skillOfferPins = [],
  selectedOfferUserId = null,
  onSelectOfferArea,
}: GoogleMapCanvasProps) {
  const { colors } = useTheme();
  const defaultZoom =
    (currentLocation && autoCenterOnLocation) || initialMapCenter
      ? LOCAL_ZOOM
      : CITY_ZOOM;
  const mapKey = `${autoCenterOnLocation ? 'active' : 'inactive'}-${currentLocation && autoCenterOnLocation ? 'located' : 'default'}-${initialMapCenter?.latitude ?? 'cebu'},${initialMapCenter?.longitude ?? 'cebu'}`;
  const [zoomLevel, setZoomLevel] = useState(defaultZoom);
  const markerDensity = getMarkerDensity(zoomLevel);

  useEffect(() => {
    setZoomLevel(defaultZoom);
  }, [defaultZoom, mapKey]);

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
          key={mapKey}
          mapId={mapId}
          defaultCenter={
            currentLocation && autoCenterOnLocation
              ? { lat: currentLocation.latitude, lng: currentLocation.longitude }
              : initialMapCenter
                ? { lat: initialMapCenter.latitude, lng: initialMapCenter.longitude }
                : INITIAL_CENTER
          }
          defaultZoom={defaultZoom}
          onZoomChanged={(event) => setZoomLevel(event.detail.zoom)}
          onClick={(event) => {
            const point = event.detail.latLng;
            if (point) {
              onChooseServiceArea?.({ latitude: point.lat, longitude: point.lng });
            }
          }}
          disableDefaultUI
          gestureHandling="greedy"
          style={styles.map}
          aria-label="Interactive Google map"
        >
          {currentLocation && (
            <AdvancedMarker
              position={{ lat: currentLocation.latitude, lng: currentLocation.longitude }}
              title="Your location — visible only to you"
              zIndex={0}
              collisionBehavior="OPTIONAL_AND_HIDES_LOWER_PRIORITY"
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
              collisionBehavior={
                selectedUserId === location.uid
                  ? 'REQUIRED'
                  : 'OPTIONAL_AND_HIDES_LOWER_PRIORITY'
              }
              onClick={() => onSelectLocation?.(location.uid)}
            >
              <MapMemberMarker
                title={location.name}
                subtitle={
                  showApproximateDistance && currentLocation
                    ? `${getApproximateDistanceLabel(currentLocation, location)} away`
                    : 'Approximate location'
                }
                initials={location.initials}
                avatar={location.avatar}
                density={markerDensity}
                selected={selectedUserId === location.uid}
              />
            </AdvancedMarker>
          ))}
          {skillOfferPins.map((pin) => (
            <AdvancedMarker
              key={`offer-${pin.uid}`}
              position={{ lat: pin.latitude, lng: pin.longitude }}
              title={`${pin.title} — ${pin.name}`}
              clickable
              zIndex={selectedOfferUserId === pin.uid ? 10 : 1}
              collisionBehavior={
                selectedOfferUserId === pin.uid
                  ? 'REQUIRED'
                  : 'OPTIONAL_AND_HIDES_LOWER_PRIORITY'
              }
              onClick={() => onSelectOfferArea?.(pin.uid)}
            >
              <MapMemberMarker
                title={pin.title}
                subtitle={pin.subtitle}
                initials={pin.initials}
                avatar={null}
                offerCount={pin.offerCount}
                density={markerDensity}
                selected={selectedOfferUserId === pin.uid}
              />
            </AdvancedMarker>
          ))}
          {serviceAreaSelection && (
            <AdvancedMarker
              position={{
                lat: serviceAreaSelection.latitude,
                lng: serviceAreaSelection.longitude,
              }}
              title="Approximate offer area"
              zIndex={50}
              collisionBehavior="REQUIRED"
            >
              <MapMemberMarker
                title="Offer area"
                subtitle="Approximate location"
                initials="MAP"
                avatar={null}
                density={markerDensity}
              />
            </AdvancedMarker>
          )}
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
