const reactNativePreset = require('@react-native/jest-preset');

module.exports = {
  preset: '@react-native/jest-preset',
  transform: {
    ...reactNativePreset.transform,
    '^.+\\.(js|jsx|mjs|ts|tsx)$': require.resolve('babel-jest'),
  },
  moduleNameMapper: {
    '\\.css$': '<rootDir>/jest.styleMock.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(\\.pnpm/([^\\/]+/)?node_modules/)?((jest-)?react-native|@react-native(-community)?|@react-native-async-storage|react-native-css-interop|lucide-react-native)[\\/]|\\.store/((jest-)?react-native(-npm-[^\\/]+|-(?:virtual|patch|file|portal|link|exec|workspace)-[0-9a-f]+)|@react-native(-community)?(?:-[^-\\/]+)*(-npm-[^\\/]+|-(?:virtual|patch|file|portal|link|exec|workspace)-[0-9a-f]+))/package/)',
  ],
};
