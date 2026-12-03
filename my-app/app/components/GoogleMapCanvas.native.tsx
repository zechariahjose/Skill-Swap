import Constants from 'expo-constants';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import type { SharedMapLocation, SkillMapOfferPin } from '../../src/types';
import type { MapCoordinates } from '../../src/hooks/useMapLocation';
import { getApproximateDistanceLabel } from '../../src/utils/location';
import MapMemberMarker, { type MapMarkerDensity } from './MapMemberMarker';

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
  const mapRef = useRef<MapView | null>(null);
  const centeredOnUser = useRef(false);
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const mapsConfigured =
    Constants.expoConfig?.extra?.googleMapsConfigured?.[platform] === true;
  const cameraLocation =
    currentLocation && autoCenterOnLocation ? currentLocation : initialMapCenter;
  const initialMarkerDensity: MapMarkerDensity = cameraLocation ? 'detailed' : 'standard';
  const [markerDensity, setMarkerDensity] = useState<MapMarkerDensity>(initialMarkerDensity);

  useEffect(() => {
    setMarkerDensity(initialMarkerDensity);
  }, [
    autoCenterOnLocation,
    Boolean(currentLocation && autoCenterOnLocation),
    initialMapCenter?.latitude,
    initialMapCenter?.longitude,
  ]);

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
      key={`${autoCenterOnLocation ? 'active' : 'inactive'}-${currentLocation && autoCenterOnLocation ? 'gps' : 'no-gps'}-${initialMapCenter ? `${initialMapCenter.latitude},${initialMapCenter.longitude}` : 'cebu'}`}
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      provider={PROVIDER_GOOGLE}
      initialRegion={
        cameraLocation
          ? {
              ...cameraLocation,
              latitudeDelta: LOCAL_REGION_DELTA,
              longitudeDelta: LOCAL_REGION_DELTA,
            }
          : INITIAL_REGION
      }
      onRegionChangeComplete={(region) => {
        setMarkerDensity(
          region.latitudeDelta >= 0.5
            ? 'compact'
            : region.latitudeDelta >= 0.08
              ? 'standard'
              : 'detailed'
        );
      }}
      onPress={(event) => onChooseServiceArea?.(event.nativeEvent.coordinate)}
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
          zIndex={0}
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
        </Marker>
      ))}
      {skillOfferPins.map((pin) => (
        <Marker
          key={`offer-${pin.uid}`}
          coordinate={{ latitude: pin.latitude, longitude: pin.longitude }}
          title={`${pin.title} · ${pin.name}`}
          description={pin.subtitle}
          anchor={{ x: 0.5, y: 1 }}
          zIndex={selectedOfferUserId === pin.uid ? 3 : 1}
          onPress={() => onSelectOfferArea?.(pin.uid)}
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
        </Marker>
      ))}
      {serviceAreaSelection && (
        <Marker
          coordinate={serviceAreaSelection}
          title="Approximate offer area"
          description="This area is shared with your active offers."
          anchor={{ x: 0.5, y: 1 }}
        >
          <MapMemberMarker
            title="Offer area"
            subtitle="Approximate location"
            initials="MAP"
            avatar={null}
            density={markerDensity}
          />
        </Marker>
      )}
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
