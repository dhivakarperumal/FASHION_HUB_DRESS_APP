import {
  getProductImageUri,
  getProductSizes,
  getProductVariants,
  getVariantAvailableStock,
} from '../src/Users/utils/catalog';

describe('product option catalog helpers', () => {
  test('uses HTTPS for backend images returned with an HTTP URL', () => {
    expect(
      getProductImageUri({
        images: ['http://qdress.qtechx.com/uploads/products/dress.png'],
      }),
    ).toBe('https://qdress.qtechx.com/uploads/products/dress.png');
  });

  test('normalizes color and size options from public product data', () => {
    const product = {
      colors: 'Navy, Rose',
      available_sizes: 'S, M, L',
    };

    expect(getProductVariants(product).map(variant => variant.colorName)).toEqual([
      'Navy',
      'Rose',
    ]);
    expect(getProductSizes(getProductVariants(product)[0], product)).toEqual([
      'S',
      'M',
      'L',
    ]);
  });

  test('uses the selected size stock and caps it at the product total', () => {
    const product = { total_stock: 6 };
    const variant = { sizesStock: { S: 3, M: 10 } };

    expect(getVariantAvailableStock(product, variant, 's')).toBe(3);
    expect(getVariantAvailableStock(product, variant, 'M')).toBe(6);
  });

  test('preserves sold-out and unknown inventory states', () => {
    expect(
      getVariantAvailableStock(
        { total_stock: 12 },
        { sizesStock: { S: 0 }, stock: 7 },
        'S',
      ),
    ).toBe(0);
    expect(getVariantAvailableStock({}, { colorName: 'Navy' }, 'Free Size')).toBe(
      null,
    );
  });
});
