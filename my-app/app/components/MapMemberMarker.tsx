import { StyleSheet, Text, View } from 'react-native';
import Avatar from './Avatar';
import { Colors } from '../../src/constants/Colors';

type MapMemberMarkerProps = {
  name: string;
  initials: string;
  avatar: string | null;
  distance?: string | null;
  selected?: boolean;
};

export default function MapMemberMarker({
  name,
  initials,
  avatar,
  distance,
  selected = false,
}: MapMemberMarkerProps) {
  return (
    <View style={styles.anchor}>
      <View style={[styles.pill, selected && styles.selectedPill]}>
        <Avatar initials={initials} imageUri={avatar ?? undefined} size={30} />
        <View style={styles.details}>
          <Text
            numberOfLines={1}
            style={[styles.name, selected && styles.selectedName]}
          >
            {name}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.distance, selected && styles.selectedDistance]}
          >
            {distance ? `${distance} away` : 'Approximate location'}
          </Text>
        </View>
      </View>
      <View style={[styles.pointer, selected && styles.selectedPointer]} />
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    alignItems: 'center',
  },
  pill: {
    maxWidth: 190,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(20,19,18,0.12)',
    backgroundColor: Colors.surface,
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 5,
  },
  selectedPill: {
    borderColor: Colors.white,
    backgroundColor: Colors.ink,
    shadowOpacity: 0.28,
    elevation: 8,
  },
  details: {
    maxWidth: 132,
    flexShrink: 1,
  },
  name: {
    color: Colors.ink,
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    lineHeight: 15,
  },
  selectedName: {
    color: Colors.white,
  },
  distance: {
    marginTop: 1,
    color: Colors.muted,
    fontFamily: 'Nunito_400Regular',
    fontSize: 10,
    lineHeight: 13,
  },
  selectedDistance: {
    color: 'rgba(255,255,255,0.76)',
  },
  pointer: {
    width: 0,
    height: 0,
    marginTop: -1,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: Colors.surface,
  },
  selectedPointer: {
    borderTopColor: Colors.ink,
  },
});
