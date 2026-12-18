import {
  calculateCheckoutAmounts,
  calculateDeliveryDistanceKm,
  calculateDeliveryEstimate,
} from '../src/Users/utils/checkoutPricing';

const deliverySettings = {
  baseCharge: 40,
  freeDeliveryMinimum: 1000,
  perKmCharge: 5,
  maxDeliveryDistance: 25,
  expressDelivery: true,
  expressCharge: 30,
  storeLatitude: 0,
  storeLongitude: 0,
};

describe('checkout pricing', () => {
  it('calculates the great-circle distance used for delivery', () => {
    expect(
      calculateDeliveryDistanceKm(
        { latitude: 0, longitude: 0 },
        { latitude: 0, longitude: 1 },
      ),
    ).toBeCloseTo(111.195, 2);
  });

  it('requires a customer location when distance-based delivery is enabled', () => {
    const estimate = calculateDeliveryEstimate(
      deliverySettings,
      500,
      null,
    );

    expect(estimate.missingCustomerLocation).toBe(true);
    expect(estimate.deliveryCharge).toBeNull();
  });

  it('waives base, distance, and express charges at the free-delivery minimum', () => {
    const estimate = calculateDeliveryEstimate(
      deliverySettings,
      1000,
      { latitude: 0, longitude: 0.1 },
      true,
    );

    expect(estimate.freeDelivery).toBe(true);
    expect(estimate.deliveryCharge).toBe(0);
    expect(estimate.distanceCharge).toBe(0);
    expect(estimate.expressCharge).toBe(0);
  });

  it('blocks delivery beyond the configured radius', () => {
    const estimate = calculateDeliveryEstimate(
      deliverySettings,
      500,
      { latitude: 0, longitude: 1 },
    );

    expect(estimate.outsideDeliveryRange).toBe(true);
    expect(estimate.deliveryCharge).toBeNull();
  });

  it('does not add inclusive GST twice and adds exclusive GST once', () => {
    expect(
      calculateCheckoutAmounts(
        { enabled: true, rate: 18, mode: 'Tax Inclusive' },
        118,
        0,
      ),
    ).toEqual({ taxAmount: 18, orderTotal: 118 });
    expect(
      calculateCheckoutAmounts(
        { enabled: true, rate: 18, mode: 'Tax Exclusive' },
        100,
        20,
      ),
    ).toEqual({ taxAmount: 18, orderTotal: 138 });
  });
});
