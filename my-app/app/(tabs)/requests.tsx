import { useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import EmptyState from '../../components/EmptyState';
import SwapRequestCard from '../../components/SwapRequestCard';
import { Theme } from '../../src/constants/Theme';
import { useAuthContext } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import {
  seedDemoIncomingSwapRequests,
  subscribeToSwapRequests,
  updateSwapStatus,
} from '../../src/firebase/firestore';
import { SwapRequest } from '../../src/types';

type ViewMode = 'incoming' | 'outgoing';

export default function RequestsScreen() {
  const { userProfile } = useAuthContext();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [incoming, setIncoming] = useState<SwapRequest[]>([]);
  const [outgoing, setOutgoing] = useState<SwapRequest[]>([]);
  const [mode, setMode] = useState<ViewMode>('incoming');
  const [refreshing, setRefreshing] = useState(false);

  const numColumns = width >= 1280 ? 2 : 1;
  const styles = getStyles(colors, width >= 960, numColumns);

  useEffect(() => {
    if (!userProfile) return;
    seedDemoIncomingSwapRequests(userProfile);
    const unsubscribe = subscribeToSwapRequests(userProfile.uid, (newIncoming, newOutgoing) => {
      setIncoming(newIncoming);
      setOutgoing(newOutgoing);
      setRefreshing(false);
    });
    return unsubscribe;
  }, [userProfile]);

  const handleRefresh = () => {
    setRefreshing(true);
    // subscribeToSwapRequests will call back and set refreshing false
    // but as a safety net, reset after 2s
    setTimeout(() => setRefreshing(false), 2000);
  };

  const data = mode === 'incoming' ? incoming : outgoing;

  return (
    <View style={styles.screen}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>
          Your Swaps <Text style={styles.pageCount}>({data.length})</Text>
        </Text>

        <View style={[styles.segmentTrack, { backgroundColor: colors.softSurface, borderColor: colors.border }]}> 
          <Pressable
            onPress={() => setMode('incoming')}
            style={[styles.segment, mode === 'incoming' && styles.segmentActive, { backgroundColor: mode === 'incoming' ? colors.surface : 'transparent' }]}
          >
            <Text style={[styles.segmentText, mode === 'incoming' && styles.segmentTextActive]}>
              Incoming
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode('outgoing')}
            style={[styles.segment, mode === 'outgoing' && styles.segmentActive, { backgroundColor: mode === 'outgoing' ? colors.surface : 'transparent' }]}
          >
            <Text style={[styles.segmentText, mode === 'outgoing' && styles.segmentTextActive]}>
              Outgoing
            </Text>
          </Pressable>
        </View>
      </View>

      {data.length === 0 ? (
        <EmptyState
          emoji="↔"
          title={mode === 'incoming' ? 'No requests yet' : 'Nothing sent yet'}
          subtitle={
            mode === 'incoming'
              ? 'When someone wants your skill, it shows up here.'
              : 'Browse the Skill Board and send your first request.'
          }
        />
      ) : (
        <FlatList
          key={`swap-requests-${numColumns}`}
          data={data}
          numColumns={numColumns}
          columnWrapperStyle={numColumns > 1 ? styles.cardRow : undefined}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.cardPad}>
              <SwapRequestCard
                request={item}
                mode={mode}
                currentUserId={userProfile?.uid}
                onAccept={(id) => updateSwapStatus(id, 'accepted')}
                onReject={(id) => updateSwapStatus(id, 'rejected')}
                onComplete={(id) => updateSwapStatus(id, 'completed')}
              />
            </View>
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accent}
            />
          }
        />
      )}
    </View>
  );
}

const getStyles = (
  colors: typeof import('../../src/constants/Colors').Colors,
  isDesktop: boolean,
  numColumns: number
) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    pageHeader: {
      width: '100%',
      maxWidth: 1080,
      alignSelf: 'center',
      paddingTop: isDesktop ? 32 : 60,
      paddingHorizontal: Theme.spacing.lg,
      paddingBottom: 16,
      gap: 14,
    },
    pageTitle: {
      fontFamily: 'DMSerifDisplay_400Regular',
      fontSize: 28,
      color: colors.ink,
      letterSpacing: -0.5,
    },
    pageCount: {
      fontFamily: 'Nunito_400Regular',
      fontSize: 13,
      color: colors.muted,
    },
    segmentTrack: {
      flexDirection: 'row',
      width: isDesktop ? 420 : undefined,
      maxWidth: '100%',
      borderRadius: Theme.borderRadius.full,
      borderWidth: 1,
      padding: 4,
    },
    segment: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      height: 34,
      borderRadius: Theme.borderRadius.full,
    },
    segmentActive: {
      borderWidth: 1,
      borderColor: colors.border,
    },
    segmentText: {
      fontFamily: 'Nunito_700Bold',
      fontSize: 13,
      color: colors.muted,
    },
    segmentTextActive: {
      color: colors.ink,
    },
    cardPad: {
      flex: numColumns > 1 ? 1 : undefined,
      paddingHorizontal: isDesktop ? 10 : Theme.spacing.lg,
    },
    cardRow: { gap: 12 },
    listContent: {
      width: '100%',
      maxWidth: 1100,
      alignSelf: 'center',
      paddingHorizontal: isDesktop ? 18 : 0,
      paddingTop: 4,
      paddingBottom: 90,
    },
  });
