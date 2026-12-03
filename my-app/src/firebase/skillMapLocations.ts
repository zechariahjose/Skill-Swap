import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import { SkillMapLocation } from '../types';
import { db, isFirebaseConfigured } from './config';

function requireFirestore() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Publishing offers on the map requires Firebase to be configured.');
  }
  return db;
}

function isValidCoordinate(value: number, min: number, max: number) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function roundToApproximateArea(value: number) {
  return Math.round(value * 100) / 100;
}

function parseSkillMapLocation(
  uid: string,
  data: Record<string, unknown>
): SkillMapLocation | null {
  if (
    data.uid !== uid ||
    data.active !== true ||
    typeof data.latitude !== 'number' ||
    !isValidCoordinate(data.latitude, -90, 90) ||
    typeof data.longitude !== 'number' ||
    !isValidCoordinate(data.longitude, -180, 180)
  ) {
    return null;
  }

  return { uid, latitude: data.latitude, longitude: data.longitude };
}

export async function getSkillMapLocation(userId: string): Promise<SkillMapLocation | null> {
  const firestore = requireFirestore();
  const snapshot = await getDoc(doc(firestore, 'skill_map_locations', userId));
  if (!snapshot.exists()) return null;

  const location = parseSkillMapLocation(userId, snapshot.data());
  if (!location) {
    throw new Error('Your saved offer map area is invalid. Remove it and choose a new area.');
  }
  return location;
}

export async function saveSkillMapLocation(
  userId: string,
  coordinates: Pick<SkillMapLocation, 'latitude' | 'longitude'>
): Promise<SkillMapLocation> {
  if (
    !isValidCoordinate(coordinates.latitude, -90, 90) ||
    !isValidCoordinate(coordinates.longitude, -180, 180)
  ) {
    throw new Error('Choose a valid point on the map.');
  }

  const firestore = requireFirestore();
  const location: SkillMapLocation = {
    uid: userId,
    latitude: roundToApproximateArea(coordinates.latitude),
    longitude: roundToApproximateArea(coordinates.longitude),
  };
  await setDoc(doc(firestore, 'skill_map_locations', userId), {
    ...location,
    active: true,
    updatedAt: serverTimestamp(),
  });
  return location;
}

export async function removeSkillMapLocation(userId: string) {
  const firestore = requireFirestore();
  await deleteDoc(doc(firestore, 'skill_map_locations', userId));
}

export function subscribeToSkillMapLocations(
  onLocations: (locations: SkillMapLocation[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = requireFirestore();
  return onSnapshot(
    query(collection(firestore, 'skill_map_locations'), where('active', '==', true)),
    (snapshot) => {
      onLocations(
        snapshot.docs.flatMap((locationDoc) => {
          const location = parseSkillMapLocation(locationDoc.id, locationDoc.data());
          return location ? [location] : [];
        })
      );
    },
    (error) => onError(error)
  );
}
