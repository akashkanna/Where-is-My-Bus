import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.whereismybus.app',
  appName: 'Where is my bus',
  webDir: 'user-driver/dist',
  android: {
    path: 'user-driver/android',
  },
  server: {
    cleartext: true,
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
