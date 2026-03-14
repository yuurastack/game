import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.stellarush.game',
  appName: 'Stella Rush',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    buildOptions: {
      keystorePath: undefined,
      keystorePassword: undefined,
      keystoreAlias: undefined,
      keystoreAliasPassword: undefined,
    },
  },
  plugins: {
    AdMob: {
      appId: {
        android: 'ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY',
        ios: 'ca-app-pub-XXXXXXXXXXXXXXXX~ZZZZZZZZZZ',
      },
      testingDevices: [],
      initializeForTesting: true,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
}

export default config
