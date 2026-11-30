import Constants from 'expo-constants';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import type { MapCoordinates } from '../../src/hooks/useMapLocation';

export default function GoogleMapCanvas({ location }: { location: MapCoordinates }) {
  const { colors } = useTheme();
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const mapsConfigured =
    Constants.expoConfig?.extra?.googleMapsConfigured?.[platform] === true;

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
      style={StyleSheet.absoluteFill}
      provider={PROVIDER_GOOGLE}
      initialRegion={{
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      }}
      showsCompass
      showsScale
      showsUserLocation
      toolbarEnabled
      accessibilityLabel="Interactive Google map"
    />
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
});
