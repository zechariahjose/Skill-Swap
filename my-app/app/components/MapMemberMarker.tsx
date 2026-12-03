import { StyleSheet, Text, View } from 'react-native';
import Avatar from './Avatar';
import { Colors } from '../../src/constants/Colors';

export type MapMarkerDensity = 'compact' | 'standard' | 'detailed';

type MapMemberMarkerProps = {
  title: string;
  subtitle: string;
  initials: string;
  avatar: string | null;
  offerCount?: number;
  density?: MapMarkerDensity;
  selected?: boolean;
};

export default function MapMemberMarker({
  title,
  subtitle,
  initials,
  avatar,
  offerCount,
  density = 'standard',
  selected = false,
}: MapMemberMarkerProps) {
  const compact = density === 'compact' && !selected;
  const detailed = density === 'detailed' || selected;

  return (
    <View style={styles.anchor}>
      {compact ? (
        <View style={styles.compactMarker}>
          <Avatar initials={initials} imageUri={avatar ?? undefined} size={34} />
          {offerCount !== undefined && (
            <View style={styles.compactCount}>
              <Text style={styles.compactCountText}>{offerCount > 9 ? '9+' : offerCount}</Text>
            </View>
          )}
        </View>
      ) : (
        <View
          style={[
            styles.pill,
            detailed && styles.detailedPill,
            selected && styles.selectedPill,
          ]}
        >
          <Avatar
            initials={initials}
            imageUri={avatar ?? undefined}
            size={detailed ? 30 : 26}
          />
          <View style={styles.details}>
            <Text
              numberOfLines={1}
              style={[styles.name, selected && styles.selectedName]}
            >
              {title}
            </Text>
            {detailed && (
              <Text
                numberOfLines={1}
                style={[styles.subtitle, selected && styles.selectedSubtitle]}
              >
                {subtitle}
              </Text>
            )}
          </View>
          {!detailed && offerCount !== undefined && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{offerCount > 9 ? '9+' : offerCount}</Text>
            </View>
          )}
        </View>
      )}
      {!compact && (
        <View style={[styles.pointer, selected && styles.selectedPointer]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    alignItems: 'center',
  },
  pill: {
    maxWidth: 176,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(20,19,18,0.10)',
    backgroundColor: Colors.surface,
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 4,
  },
  detailedPill: {
    maxWidth: 205,
    minHeight: 50,
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  selectedPill: {
    borderColor: Colors.white,
    backgroundColor: Colors.ink,
    shadowOpacity: 0.24,
    elevation: 7,
  },
  compactMarker: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.surface,
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 5,
  },
  compactCount: {
    position: 'absolute',
    top: -4,
    right: -5,
    minWidth: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: Colors.white,
    backgroundColor: Colors.ink,
    paddingHorizontal: 3,
  },
  compactCountText: {
    color: Colors.white,
    fontFamily: 'Nunito_700Bold',
    fontSize: 8,
  },
  details: {
    maxWidth: 138,
    flexShrink: 1,
  },
  countBadge: {
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: Colors.softSurface,
    paddingHorizontal: 4,
  },
  countBadgeText: {
    color: Colors.body,
    fontFamily: 'Nunito_700Bold',
    fontSize: 9,
  },
  name: {
    color: Colors.ink,
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    lineHeight: 15,
    flexShrink: 1,
  },
  selectedName: {
    color: Colors.white,
  },
  subtitle: {
    marginTop: 1,
    color: Colors.muted,
    fontFamily: 'Nunito_400Regular',
    fontSize: 10,
    lineHeight: 13,
  },
  selectedSubtitle: {
    color: 'rgba(255,255,255,0.76)',
  },
  pointer: {
    width: 0,
    height: 0,
    marginTop: -1,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: Colors.surface,
  },
  selectedPointer: {
    borderTopColor: Colors.ink,
  },
});
