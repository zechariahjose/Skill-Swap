import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import type { SharedMapLocation } from '../../src/types';
import type { MapCoordinates } from '../../src/hooks/useMapLocation';

export default function GoogleMapCanvasFallback(_props: {
  currentLocation?: MapCoordinates | null;
  autoCenterOnLocation?: boolean;
  sharedLocations?: SharedMapLocation[];
  showApproximateDistance?: boolean;
  selectedUserId?: string | null;
  onSelectLocation?: (userId: string) => void;
}) {
  const { colors } = useTheme();

  return (
    <View style={[styles.unavailable, { backgroundColor: '#EEECE6' }]}>
      <Text style={[styles.title, { color: colors.ink }]}>Google Maps is unavailable</Text>
      <Text style={[styles.description, { color: colors.muted }]}>
        Start Expo with a web or native development target.
      </Text>
    </View>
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
