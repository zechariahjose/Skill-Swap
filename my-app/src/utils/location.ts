import type { SharedMapLocation } from '../types';
import type { MapCoordinates } from '../hooks/useMapLocation';

export function getApproximateDistanceLabel(
  currentLocation: MapCoordinates,
  sharedLocation: SharedMapLocation
) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitude1 = radians(currentLocation.latitude);
  const latitude2 = radians(sharedLocation.latitude);
  const deltaLatitude = latitude2 - latitude1;
  const deltaLongitude = radians(sharedLocation.longitude - currentLocation.longitude);
  const distance =
    6371 *
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin(deltaLatitude / 2) ** 2 +
          Math.cos(latitude1) * Math.cos(latitude2) * Math.sin(deltaLongitude / 2) ** 2
      )
    );
  return distance < 1 ? 'less than 1 km' : `about ${Math.round(distance)} km`;
}
