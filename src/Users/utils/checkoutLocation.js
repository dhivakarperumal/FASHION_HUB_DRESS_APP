import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';

function locationError(message) {
  return new Error(message);
}

async function ensureLocationPermission() {
  if (Platform.OS === 'ios') {
    const status = await Geolocation.requestAuthorization('whenInUse');
    if (status !== 'granted') {
      throw locationError(
        'Allow location access in Settings to use your current location.',
      );
    }
    return;
  }

  const permissions = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
  ]);
  const fine =
    permissions[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] ===
    PermissionsAndroid.RESULTS.GRANTED;
  const coarse =
    permissions[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] ===
    PermissionsAndroid.RESULTS.GRANTED;
  if (!fine && !coarse) {
    throw locationError(
      'Location permission was denied. Allow location access and try again.',
    );
  }
}

export async function getCurrentCoordinates() {
  await ensureLocationPermission();

  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      ({ coords }) => {
        const latitude = Number(coords.latitude);
        const longitude = Number(coords.longitude);
        if (
          !Number.isFinite(latitude) ||
          latitude < -90 ||
          latitude > 90 ||
          !Number.isFinite(longitude) ||
          longitude < -180 ||
          longitude > 180
        ) {
          reject(locationError('Your device returned invalid coordinates.'));
          return;
        }
        resolve({ latitude, longitude });
      },
      error => {
        const messages = {
          1: 'Location permission was denied. Allow location access and try again.',
          2: 'Your location could not be determined. Check device location settings.',
          3: 'Getting your location timed out. Please try again.',
          4: 'Google Play Services is unavailable or needs an update.',
          5: 'Turn on device location services and try again.',
        };
        reject(
          locationError(messages[error.code] || 'Could not get your current location.'),
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
        forceRequestLocation: true,
      },
    );
  });
}

async function requestAddressLookup(url) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'FashionHubDressStudio/1.0',
    },
  });
  if (!response.ok) {
    throw locationError('OpenStreetMap could not look up this address.');
  }
  return response.json();
}

export async function geocodeAddress(address) {
  const queryText = [
    address.street,
    address.city,
    address.state,
    address.pinCode,
    address.country,
  ]
    .map(part => String(part || '').trim())
    .filter(Boolean)
    .join(', ');
  if (!queryText) {
    throw locationError('Enter your delivery address before calculating charges.');
  }

  const query = new URLSearchParams({
    q: queryText,
    format: 'jsonv2',
    limit: '1',
    addressdetails: '1',
  });
  const results = await requestAddressLookup(
    `https://nominatim.openstreetmap.org/search?${query}`,
  );
  const latitude = Number(results?.[0]?.lat);
  const longitude = Number(results?.[0]?.lon);
  if (
    !Array.isArray(results) ||
    !results.length ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw locationError('No matching location was found. Check the address and PIN code.');
  }

  return { latitude, longitude };
}

export async function reverseGeocodeCoordinates({ latitude, longitude }) {
  const query = new URLSearchParams({
    format: 'jsonv2',
    lat: String(latitude),
    lon: String(longitude),
    zoom: '18',
    addressdetails: '1',
  });
  const result = await requestAddressLookup(
    `https://nominatim.openstreetmap.org/reverse?${query}`,
  );
  if (!result?.address || typeof result.address !== 'object') {
    throw locationError('OpenStreetMap found no address for your location.');
  }

  const address = result.address;
  const road =
    address.road ||
    address.residential ||
    address.pedestrian ||
    address.footway ||
    address.path ||
    address.cycleway ||
    address.street ||
    address.unclassified ||
    address.service ||
    '';
  const street = [address.house_number || address.building, road]
    .filter(Boolean)
    .join(' ');
  const fallbackStreet = [
    address.neighbourhood,
    address.suburb,
    address.quarter,
    address.hamlet,
    address.locality,
    address.village,
    address.town,
    address.city,
    result.name,
  ].find(part => typeof part === 'string' && part.trim());

  return {
    street: street || fallbackStreet || result.display_name || '',
    city:
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      '',
    state: address.state || '',
    country: address.country || '',
    pinCode: address.postcode || '',
  };
}
