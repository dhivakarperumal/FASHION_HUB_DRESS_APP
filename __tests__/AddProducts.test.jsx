import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Image, TextInput } from 'react-native';
import { beforeEach, jest, expect, test } from '@jest/globals';
import { launchImageLibrary } from 'react-native-image-picker';
import api from '../src/api';
import AddProducts from '../src/Admin/Products/AddProducts';

jest.mock('../src/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

beforeEach(() => {
  api.get.mockReset();
  api.post.mockReset();
  api.put.mockReset();
  launchImageLibrary.mockReset();
});

test('loads category options and submits a product with uploaded images', async () => {
  api.get.mockImplementation((path) => {
    if (path === '/products/options') {
      return Promise.resolve({
        data: {
          genders: ['Women'],
          discountTypes: ['Percentage'],
          platformFee: 2,
        },
      });
    }
    return Promise.resolve({
      data: [{
        id: 'shirts',
        cname: 'Shirts',
        subcategories: ['Casual'],
      }],
    });
  });
  api.post.mockImplementation((path) => (
    path === '/products/images'
      ? Promise.resolve({ data: { urls: ['1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg'] } })
      : Promise.resolve({ data: { id: 'product-1' } })
  ));
  launchImageLibrary.mockResolvedValue({
    assets: Array.from({ length: 5 }, (_, index) => ({
      uri: `file:///dress-${index}.jpg`,
      fileName: `dress-${index}.jpg`,
      type: 'image/jpeg',
    })),
  });

  let renderer;
  try {
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(<AddProducts onNavigate={jest.fn()} />);
    });
    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(api.get).toHaveBeenCalledWith('/products/options');
    const genderButton = renderer.root.findByProps({ accessibilityLabel: 'Gender' });
    await ReactTestRenderer.act(async () => genderButton.props.onPress());
    const genderOption = renderer.root.findByProps({ accessibilityLabel: 'Choose Women' });
    await ReactTestRenderer.act(async () => genderOption.props.onPress());
    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(api.get).toHaveBeenCalledWith('/products/categories', {
      params: { gender: 'Women' },
    });

    const nameInput = renderer.root.findAllByType(TextInput)
      .find((input) => input.props.accessibilityLabel === 'Product name');
    const mrpInput = renderer.root.findAllByType(TextInput)
      .find((input) => input.props.accessibilityLabel === 'Retailer MRP (₹)');
    ReactTestRenderer.act(() => {
      nameInput.props.onChangeText('Cotton casual shirt');
      mrpInput.props.onChangeText('1200');
    });

    const sellingPriceInput = renderer.root.findAllByType(TextInput)
      .find((input) => input.props.accessibilityLabel === 'Selling price (₹)');
    expect(sellingPriceInput.props.value).toBe('');
    ReactTestRenderer.act(() => {
      sellingPriceInput.props.onChangeText('900');
    });
    const offerInput = renderer.root.findAllByType(TextInput)
      .find((input) => input.props.accessibilityLabel === 'Discount (%)');
    expect(offerInput.props.value).toBe('25');

    const photoButton = renderer.root.findByProps({
      accessibilityLabel: 'Choose five product photos',
    });
    await ReactTestRenderer.act(async () => photoButton.props.onPress());
    expect(api.post).toHaveBeenCalledWith(
      '/products/images',
      expect.any(FormData),
      expect.objectContaining({ headers: { 'Content-Type': 'multipart/form-data' } }),
    );

    const saveButton = renderer.root.findAllByProps({ accessibilityLabel: 'Save product' })
      .find((node) => typeof node.props.onPress === 'function');
    await ReactTestRenderer.act(async () => saveButton.props.onPress());
    const savedProduct = api.post.mock.calls.find(([path]) => path === '/products')?.[1];
    expect(savedProduct).toEqual(expect.objectContaining({
      name: 'Cotton casual shirt',
      gender: 'Women',
      category: 'Shirts',
      subcategory: 'Casual',
      mrp: 1200,
      offer: 25,
      sellingPrice: 900,
      images: ['1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg'],
    }));
  } finally {
    if (renderer) {
      ReactTestRenderer.act(() => renderer.unmount());
    }
  }
}, 15000);

test('loads existing product details and updates that product', async () => {
  api.get.mockImplementation((path) => {
    if (path === '/products/options') {
      return Promise.resolve({
        data: { genders: ['Women'], discountTypes: ['Percentage'], platformFee: 2 },
      });
    }
    if (path === '/products/product-42') {
      return Promise.resolve({
        data: {
          id: 'product-42',
          name: 'Existing cotton shirt',
          gender: 'Women',
          categoryId: 'shirts',
          category: 'Shirts',
          subcategory: 'Casual',
          mrp: 1200,
          sellingPrice: 900,
          discountType: 'Percentage',
          offer: 25,
          images: ['existing-1.jpg', 'existing-2.jpg'],
          stock: 7,
          description: {
            about: 'Soft cotton',
            product_details: { Fabric: 'Linen' },
          },
        },
      });
    }
    return Promise.resolve({
      data: [{
        id: 'shirts',
        cname: 'Shirts',
        subcategories: ['Casual'],
      }],
    });
  });
  api.put.mockResolvedValue({ data: { id: 'product-42' } });

  let renderer;
  try {
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <AddProducts
          onNavigate={jest.fn()}
          product={{ id: 'product-42', name: 'Existing cotton shirt' }}
        />,
      );
    });
    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(api.get).toHaveBeenCalledWith('/products/product-42');
    const nameInput = renderer.root.findAllByType(TextInput)
      .find((input) => input.props.accessibilityLabel === 'Product name');
    expect(nameInput.props.value).toBe('Existing cotton shirt');
    expect(renderer.root.findAllByType(Image).map((image) => image.props.source.uri))
      .toContain('existing-1.jpg');
    const removeOldPhoto = renderer.root.findByProps({
      accessibilityLabel: 'Remove product photo 1',
    });
    ReactTestRenderer.act(() => removeOldPhoto.props.onPress());

    const saveButton = renderer.root.findAllByProps({ accessibilityLabel: 'Save product' })
      .find((node) => typeof node.props.onPress === 'function');
    await ReactTestRenderer.act(async () => saveButton.props.onPress());
    expect(api.put).toHaveBeenCalledWith('/products/product-42', expect.objectContaining({
      name: 'Existing cotton shirt',
      mrp: 1200,
      images: ['existing-2.jpg'],
    }));
    expect(api.post).not.toHaveBeenCalledWith('/products', expect.anything());
  } finally {
    if (renderer) {
      ReactTestRenderer.act(() => renderer.unmount());
    }
  }
}, 15000);
