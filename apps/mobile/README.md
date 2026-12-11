# SocietyOS Mobile App

React Native mobile application for iOS and Android built with Expo SDK 56 and expo-router.

## Features

- **Authentication**: Login and registration screens
- **Dashboard**: Quick access to all features
- **Payments**: View and pay maintenance dues
- **Complaints**: Create and track society complaints
- **Announcements**: View society announcements

## Getting Started

```bash
cd apps/mobile
npm install
npm start              # Start development server
npm run android        # Run on Android (requires Android Studio/emulator)
npm run ios            # Run on iOS simulator
```

## Development

The app uses expo-router for navigation. Screens are located in `src/app/`:

- `index.tsx` - Entry point, redirects based on auth state
- `login.tsx` - User login
- `register.tsx` - User registration with invite support
- `dashboard.tsx` - Main menu
- `payments.tsx` - Payment history
- `complaints.tsx` - Complaint management
- `announcements.tsx` - Society announcements

## Connecting to API

The app connects to the backend API at `http://10.0.2.2:3000/api/v1` for Android emulator.
Update the `API_BASE_URL` in `src/contexts/AuthContext.tsx` for your environment.

## Building for Production

```bash
# Android
npx expo export --platform android

# iOS
npx expo export --platform ios
```