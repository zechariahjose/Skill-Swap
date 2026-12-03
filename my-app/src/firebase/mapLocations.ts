import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import { UserConnection, User, SharedMapLocation } from '../types';
import { getUserConnectionRecords } from './firestore';
import { db, isFirebaseConfigured } from './config';

type Coordinates = { latitude: number; longitude: number };
type LocationVisibility = 'Everyone' | 'Connections';

const publishIntervalMs = 5 * 60 * 1000;
const staleLocationMs = 15 * 60 * 1000;
const lastPublished = new Map<string, { key: string; updatedAt: number }>();

function requireFirestore() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Location sharing requires Firebase to be configured.');
  }
  return db;
}

function approximateCoordinate(value: number) {
  return Math.round(value * 100) / 100;
}

function locationDocument(
  user: Pick<User, 'uid' | 'name' | 'initials' | 'avatar'>,
  coordinates: Coordinates
) {
  return {
    uid: user.uid,
    name: user.name,
    initials: user.initials,
    avatar: user.avatar ?? null,
    latitude: approximateCoordinate(coordinates.latitude),
    longitude: approximateCoordinate(coordinates.longitude),
    active: true,
    updatedAt: serverTimestamp(),
  };
}

function acceptedConnections(
  connections: UserConnection[],
  userId: string
) {
  return connections.filter(
    (connection) =>
      connection.status === 'accepted' &&
      (connection.fromUserId === userId || connection.toUserId === userId)
  );
}

async function removeConnectionLocations(
  userId: string,
  connections: UserConnection[]
) {
  const firestore = requireFirestore();
  await Promise.all(
    connections
      .filter(
        (connection) =>
          connection.fromUserId === userId || connection.toUserId === userId
      )
      .map((connection) =>
      deleteDoc(doc(firestore, 'connections', connection.id, 'map_locations', userId))
      )
  );
}

export async function publishMapLocation(
  user: Pick<User, 'uid' | 'name' | 'initials' | 'avatar'>,
  coordinates: Coordinates,
  visibility: LocationVisibility
) {
  const firestore = requireFirestore();
  const roundedLatitude = approximateCoordinate(coordinates.latitude);
  const roundedLongitude = approximateCoordinate(coordinates.longitude);
  const key = `${visibility}:${roundedLatitude}:${roundedLongitude}`;
  const previous = lastPublished.get(user.uid);
  if (
    previous?.key === key &&
    Date.now() - previous.updatedAt < publishIntervalMs
  ) {
    return;
  }

  const connectionRecords = await getUserConnectionRecords(user.uid);
  const connections = acceptedConnections(connectionRecords, user.uid);
  const data = locationDocument(user, coordinates);
  if (visibility === 'Everyone') {
    await setDoc(doc(firestore, 'map_locations_public', user.uid), data);
    await removeConnectionLocations(user.uid, connectionRecords);
  } else {
    await deleteDoc(doc(firestore, 'map_locations_public', user.uid));
    await Promise.all(
      connections.map((connection) =>
        setDoc(
          doc(firestore, 'connections', connection.id, 'map_locations', user.uid),
          data
        )
      )
    );
  }
  lastPublished.set(user.uid, { key, updatedAt: Date.now() });
}

export async function clearMapLocation(userId: string) {
  const firestore = requireFirestore();
  lastPublished.delete(userId);
  const connections = await getUserConnectionRecords(userId);
  await Promise.all([
    deleteDoc(doc(firestore, 'map_locations_public', userId)),
    removeConnectionLocations(userId, connections),
  ]);
}

function parseLocation(
  uid: string,
  data: Record<string, unknown>
): SharedMapLocation | null {
  const timestamp = data.updatedAt;
  const updatedAt =
    timestamp instanceof Timestamp
      ? timestamp.toDate()
      : timestamp instanceof Date
        ? timestamp
        : null;
  if (
    typeof data.name !== 'string' ||
    typeof data.initials !== 'string' ||
    typeof data.latitude !== 'number' ||
    typeof data.longitude !== 'number' ||
    !updatedAt ||
    Date.now() - updatedAt.getTime() > staleLocationMs
  ) {
    return null;
  }

  return {
    uid,
    name: data.name,
    initials: data.initials,
    avatar: typeof data.avatar === 'string' ? data.avatar : null,
    latitude: data.latitude,
    longitude: data.longitude,
    updatedAt,
  };
}

export function subscribeToMapLocations(
  userId: string,
  onLocations: (locations: SharedMapLocation[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = requireFirestore();
  let active = true;
  const publicLocations = new Map<string, SharedMapLocation>();
  const connectedLocations = new Map<string, Map<string, SharedMapLocation>>();
  const connectionUnsubscribers: Unsubscribe[] = [];

  const emit = () => {
    if (!active) return;
    const allLocations = new Map(publicLocations);
    connectedLocations.forEach((locations) => {
      locations.forEach((location, uid) => allLocations.set(uid, location));
    });
    onLocations([...allLocations.values()].filter((location) => location.uid !== userId));
  };

  const publicUnsubscribe = onSnapshot(
    query(collection(firestore, 'map_locations_public'), where('active', '==', true)),
    (snapshot) => {
      publicLocations.clear();
      snapshot.docs.forEach((locationDoc) => {
        const location = parseLocation(locationDoc.id, locationDoc.data());
        if (location) publicLocations.set(location.uid, location);
      });
      emit();
    },
    onError
  );

  const expiryTimer = setInterval(emit, 60_000);
  void getUserConnectionRecords(userId)
    .then((connections) => {
      if (!active) return;
      acceptedConnections(connections, userId).forEach((connection) => {
        const unsubscribe = onSnapshot(
          query(
            collection(firestore, 'connections', connection.id, 'map_locations'),
            where('active', '==', true)
          ),
          (snapshot) => {
            const locations = new Map<string, SharedMapLocation>();
            snapshot.docs.forEach((locationDoc) => {
              const location = parseLocation(locationDoc.id, locationDoc.data());
              if (location) locations.set(location.uid, location);
            });
            connectedLocations.set(connection.id, locations);
            emit();
          },
          onError
        );
        connectionUnsubscribers.push(unsubscribe);
      });
    })
    .catch((error: unknown) => {
      if (active) {
        onError(error instanceof Error ? error : new Error('Could not load map connections.'));
      }
    });

  return () => {
    active = false;
    clearInterval(expiryTimer);
    publicUnsubscribe();
    connectionUnsubscribers.forEach((unsubscribe) => unsubscribe());
  };
}
