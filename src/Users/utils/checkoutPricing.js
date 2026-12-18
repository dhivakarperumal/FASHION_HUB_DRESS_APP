const EARTH_RADIUS_KM = 6371.0088;

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function formatCheckoutCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function calculateDeliveryDistanceKm(origin, destination) {
  const coordinates = [
    [origin?.latitude, -90, 90],
    [origin?.longitude, -180, 180],
    [destination?.latitude, -90, 90],
    [destination?.longitude, -180, 180],
  ];
  if (
    coordinates.some(
      ([value, min, max]) =>
        value == null ||
        value === '' ||
        !Number.isFinite(Number(value)) ||
        Number(value) < min ||
        Number(value) > max,
    )
  ) {
    throw new RangeError('Delivery coordinates are invalid.');
  }

  const toRadians = degrees => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(
    Number(destination.latitude) - Number(origin.latitude),
  );
  const longitudeDifference = toRadians(
    Number(destination.longitude) - Number(origin.longitude),
  );
  const originLatitude = toRadians(Number(origin.latitude));
  const destinationLatitude = toRadians(Number(destination.latitude));
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(originLatitude) *
      Math.cos(destinationLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;

  return (
    2 *
    EARTH_RADIUS_KM *
    Math.asin(Math.sqrt(Math.min(1, haversine)))
  );
}

export function calculateDeliveryEstimate(
  settings,
  subtotal,
  customerLocation,
  expressSelected = false,
) {
  if (!settings) {
    return {
      distanceKm: null,
      distanceCharge: null,
      baseCharge: null,
      expressCharge: null,
      freeDelivery: false,
      deliveryCharge: null,
      outsideDeliveryRange: false,
      missingStoreLocation: false,
      missingCustomerLocation: false,
    };
  }

  const hasStoreLocation =
    settings.storeLatitude != null && settings.storeLongitude != null;
  const distanceKm =
    hasStoreLocation && customerLocation
      ? calculateDeliveryDistanceKm(
          {
            latitude: settings.storeLatitude,
            longitude: settings.storeLongitude,
          },
          customerLocation,
        )
      : null;
  const requiresLocation =
    settings.perKmCharge > 0 || settings.maxDeliveryDistance > 0;
  const outsideDeliveryRange =
    distanceKm !== null &&
    settings.maxDeliveryDistance > 0 &&
    distanceKm > settings.maxDeliveryDistance;
  const missingStoreLocation = requiresLocation && !hasStoreLocation;
  const missingCustomerLocation =
    requiresLocation && hasStoreLocation && !customerLocation;
  const freeDelivery =
    settings.freeDeliveryMinimum > 0 &&
    subtotal >= settings.freeDeliveryMinimum;
  const distanceCharge =
    distanceKm === null || freeDelivery
      ? 0
      : roundMoney(distanceKm * settings.perKmCharge);
  const baseCharge = freeDelivery ? 0 : settings.baseCharge;
  const expressCharge =
    expressSelected && settings.expressDelivery && !freeDelivery
      ? settings.expressCharge
      : 0;
  const unavailable =
    outsideDeliveryRange || missingStoreLocation || missingCustomerLocation;

  return {
    distanceKm: distanceKm === null ? null : roundMoney(distanceKm),
    distanceCharge: roundMoney(distanceCharge),
    baseCharge: roundMoney(baseCharge),
    expressCharge: roundMoney(expressCharge),
    freeDelivery,
    deliveryCharge: unavailable
      ? null
      : roundMoney(baseCharge + distanceCharge + expressCharge),
    outsideDeliveryRange,
    missingStoreLocation,
    missingCustomerLocation,
  };
}

export function calculateCheckoutAmounts(
  taxSettings,
  discountedSubtotal,
  deliveryCharge,
) {
  if (!taxSettings || deliveryCharge == null) {
    return { taxAmount: null, orderTotal: null };
  }

  const rate = taxSettings.enabled ? Number(taxSettings.rate) : 0;
  const taxAmount = roundMoney(
    taxSettings.mode === 'Tax Inclusive'
      ? (discountedSubtotal * rate) / (100 + rate)
      : (discountedSubtotal * rate) / 100,
  );
  const orderTotal = roundMoney(
    (taxSettings.mode === 'Tax Inclusive'
      ? discountedSubtotal
      : discountedSubtotal + taxAmount) + deliveryCharge,
  );

  return { taxAmount, orderTotal };
}
