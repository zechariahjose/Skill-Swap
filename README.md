# Skill Swap

A cross-platform mobile application built with **React Native + Expo** that enables users to exchange skills without using money. Users can share what they know, discover others’ talents, and connect through a collaborative, community-driven marketplace.

Whether it’s tutoring, graphic design, coding, music lessons, or language practice — **Skill Swap** helps people learn and grow together through skill exchange.

---

## Features

- **Skill Exchange System**  
  Create and list skills you can teach or skills you want to learn.
- **User Profiles**  
  Showcase personal information, offered skills, and learning interests.
- **Skill Discovery**  
  Browse available skills shared by other users in the community.
- **Swap Requests**  
  Send, receive, and manage skill exchange requests.
- **Real-Time Sync**  
  Firebase integration enables live updates and seamless data synchronization.
- **Dark / Light Mode**  
  Toggle between themes for a personalized user experience.
- **Cross-Platform Support**  
  Runs smoothly on both Android and iOS using Expo.
- **Admin Panel**  
  Includes development tools for managing users and content.

---


## Prerequisites

- Node.js 22.13 or newer (or another Node.js version supported by Expo SDK 58)
- npm
- A Firebase project for Firebase-backed authentication and data
- Xcode for local iOS builds (macOS only), or EAS Build
- Android Studio for local Android builds, or EAS Build

## Getting Started

From the repository root, enter the Expo app directory and install dependencies:

```bash
cd my-app
npm install
```

Create a local environment file from the example:

```bash
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead. Fill in the Firebase and Google values described below. The `.env` file is ignored by Git; do not commit it.

## Firebase Setup

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Register a **Web app** in Firebase project settings and copy its web app configuration into the `EXPO_PUBLIC_FIREBASE_*` variables in `.env`.
3. In **Build → Authentication → Sign-in method**, enable **Email/Password**. Enable **Google** as well if you want Google sign-in.
4. In **Build → Firestore Database**, create a database and configure security rules before using real user data. Do not deploy permissive test rules to production.

During development, the app falls back to in-memory demo behavior when Firebase configuration is absent. Google sign-in requires valid Firebase configuration and will not work in demo mode.

The app's scoped Firestore rules are in [`my-app/firestore.rules`](./my-app/firestore.rules), with CLI configuration in [`my-app/firebase.json`](./my-app/firebase.json). Replace any broad test rule (especially a catch-all `allow read, write`) with these rules; Firestore combines matching allow clauses, so adding scoped rules without removing a broad allow does not secure the data. From `my-app`, sign in to Firebase CLI and deploy to your project:

```bash
npx firebase-tools deploy --only firestore:rules --project <your-firebase-project-id>
```

The rules allow signed-in access to app data according to ownership/participants and restrict map-location reads to signed-in users who are eligible to see them. Persistent offer areas are readable by signed-in users and can only be created, updated, or removed by their owner. Review the rules against any additional collections you may have added before deploying.

Accounts created with Google must sign in with **Continue with Google**; entering a Google password in the email/password form will not authenticate that account. The email/password form is for accounts created with that sign-in method.

Demo behavior is development-only. Production builds fail at startup if any required `EXPO_PUBLIC_FIREBASE_*` value is missing, rather than silently accepting in-memory accounts.

Live map sharing is opt-in: **Show me on the map** defaults off. When enabled, the app publishes a rounded, approximate location only while the map screen is open, and removes it when sharing stops. **Everyone**, **Connections**, **Only me**, and **Pause location discovery** control who can read the location. Other users' live pins expire from the map after 15 minutes without an update.

While sharing live location, a user's active offers appear at the same approximate location visible to that viewer. Users can separately choose an approximate offer-map area from **Profile > Settings > Manage offer map area** to keep offers visible while offline or logged out; live GPS sharing is not required for saved areas. One saved area is shared across the user's offers, and removing it hides offline offer pins without deleting the skills.

## Google Sign-In Setup

On the web, Google sign-in uses Firebase's popup flow. On iOS and Android, Expo AuthSession obtains a Google ID token which is exchanged with Firebase Authentication. OAuth client IDs are public identifiers, not client secrets. Never put a Google client secret in the app.

1. Use the same Google Cloud project linked to your Firebase project. In **Google Cloud Console → Google Auth Platform**, configure the consent screen and create OAuth client IDs for the platforms you use:
   - **Web application** client ID
   - **iOS** client ID, using the bundle ID `com.skillswap.app`
   - **Android** client ID, using the package name `com.skillswap.app`
   For the web client, add `https://<your-firebase-auth-domain>/__/auth/handler` as an authorized redirect URI. Find the auth domain in your Firebase web app configuration (it is usually `<project-id>.firebaseapp.com`).
2. For Android, add the SHA-1 signing fingerprints for each build certificate you use to the Android app in Firebase project settings. The debug, EAS development, and Play Store signing certificates may have different fingerprints.
3. Put the client IDs in `.env`:

    ```env
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
    EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com
    EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com
    ```

    The web client ID is also used as the token audience for native sign-in. Web sign-in uses Firebase's popup flow and does not use the client ID from `.env` directly. Do not include a client secret.
4. In Firebase Authentication, enable Google and set the support email. Confirm its web OAuth client matches the client created above, and add your development/production site domains (including `localhost` for local development) to Firebase Authentication's **Authorized domains**.
5. Restart Expo after editing environment variables.

> **Expo Go limitation:** Google OAuth redirects for this app require the app's custom URL scheme. Expo Go does not support this OAuth flow. Use a development build on your iPhone or Android device; changing `app.json`, app identifiers, or OAuth settings also requires rebuilding the development app.

## Google Maps Setup

The map uses `react-native-maps` with Google Maps on Android and iOS, and the Google Maps JavaScript API on web. By default, browsing without sharing opens around Cebu City. When the user opts in and their location is available, the map centers and zooms to a neighborhood-scale view. Other opted-in members appear as approximate markers according to their visibility settings. Members with active offers get an offer marker at their live shared location or, when offline, their saved approximate service area. Markers simplify at wider city views and reveal more detail as the map zooms in; web markers also use collision handling to reduce overlap.

Profile > Settings includes device-local location privacy preferences. Location access enables local positioning; sharing requires explicit consent and **Show me on the map**. **Everyone**, **Connections**, **Only me**, and **Pause location discovery** control which shared member markers are visible. These settings are not synced to an account.

1. In Google Cloud Console, enable **Maps SDK for Android**, **Maps SDK for iOS**, and **Maps JavaScript API**.
2. Create separate API keys and restrict them:
   - Android key: Android app restriction for `com.skillswap.app` and the SHA-1 fingerprints for each signing certificate.
   - iOS key: iOS app restriction for bundle ID `com.skillswap.app`.
   - Web key: HTTP referrer restriction to the development and production website origins.
3. Add the keys to local `.env` for development:

   ```env
   GOOGLE_MAPS_ANDROID_API_KEY=your-restricted-android-key
   GOOGLE_MAPS_IOS_API_KEY=your-restricted-ios-key
   EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY=your-restricted-web-key
   EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID=your-web-map-id
   ```

   The web key is necessarily included in the browser bundle; secure it with HTTP referrer and API restrictions. Native keys are also present in app binaries, so restrict them to their app identifiers. The web map uses custom member markers and needs a Map ID. Without one configured, the app uses Google's demo Map ID; configure your own Map ID before launch.
4. For EAS builds, configure all required `EXPO_PUBLIC_FIREBASE_*` and Google OAuth client ID variables in the EAS environment used by the build. These client configuration values are included in the app; do not put server secrets in `EXPO_PUBLIC_` variables.
5. Restart Expo for web. For Android and iOS, create and install a new development or production build after setting the keys; native map configuration is compiled into the app.

## Run the App

Start the Metro development server:

```bash
npx expo start
```

For a development build on a locally configured platform:

```bash
npx expo run:ios
npx expo run:android
```

Local iOS builds require macOS and Xcode. You can also create a development build with EAS Build. After installing it, start Metro and open the project in that development build. To use the native sign-in flow, do not open it in Expo Go.

For web:

```bash
npm run web
```

## Deploy the Web App to Firebase Hosting

The app can be exported as a static Expo Router site and hosted by Firebase Hosting. From `my-app`, build and deploy it to the same Firebase project used by the local `.env` configuration:

```bash
npm run build:web
npx firebase-tools login
npx firebase-tools deploy --only hosting --project <your-firebase-project-id>
```

The export is written to `my-app/dist`, which is ignored by Git. Firebase Hosting serves that directory; this deploy command does not deploy Firestore rules. Configure the deployed `*.web.app` domain in Firebase Authentication's **Authorized domains**. Restrict the Google Maps web API key to the deployed site origin, and ensure the web OAuth client/Firebase auth handler settings match the Firebase setup above. Never put server secrets in Expo `EXPO_PUBLIC_` variables.

