import { GoogleSignin } from '@react-native-google-signin/google-signin';

export const GOOGLE_WEB_CLIENT_ID =
  '178343509419-ncnkl3knrk34gq7lcmtvei61ipe2rb8a.apps.googleusercontent.com';

export function initializeGoogleSignIn() {
  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    offlineAccess: false,
    forceCodeForRefreshToken: false,
    profileImageSize: 120,
  });
}
