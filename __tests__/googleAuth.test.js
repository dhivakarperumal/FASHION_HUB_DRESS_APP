import { beforeEach, expect, jest, test } from '@jest/globals';
import {
  GoogleSignin,
  isSuccessResponse,
} from '@react-native-google-signin/google-signin';
import { signInWithGoogle } from '../src/Auth/googleAuth';

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(),
    signOut: jest.fn(),
    signIn: jest.fn(),
  },
  isErrorWithCode: jest.fn(),
  isSuccessResponse: jest.fn(),
  statusCodes: {},
}));

beforeEach(() => {
  jest.clearAllMocks();
  GoogleSignin.hasPlayServices.mockResolvedValue(true);
  GoogleSignin.signOut.mockResolvedValue(null);
  GoogleSignin.signIn.mockResolvedValue({ data: {} });
  isSuccessResponse.mockReturnValue(true);
});

test('clears the previous Google account before showing account selection', async () => {
  GoogleSignin.signIn.mockResolvedValue({
    data: {
      idToken: 'google-id-token',
      user: {
        id: 'google-user',
        name: 'Google User',
        email: 'google@example.com',
        photo: null,
      },
    },
  });

  await signInWithGoogle();

  expect(GoogleSignin.signOut).toHaveBeenCalledTimes(1);
  expect(GoogleSignin.signOut.mock.invocationCallOrder[0])
    .toBeLessThan(GoogleSignin.signIn.mock.invocationCallOrder[0]);
});
