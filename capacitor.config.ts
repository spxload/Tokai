import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ru.cncatlas.fanuc',
  appName: 'Токарный Атлас ЧПУ',
  webDir: 'dist',
  backgroundColor: '#f4efe3',
  ios: {
    contentInset: 'never',
    backgroundColor: '#f4efe3',
    scrollEnabled: true,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#f4efe3',
  },
  plugins: {
    CapacitorUpdater: {
      // Custom GitHub Releases updater handles checks & live OTA downloads cleanly
      autoUpdate: false,
      statsUrl: '',
      httpsOnly: true,
      resetWhenUpdate: true,
      autoDeleteFailed: true,
      autoDeletePrevious: true,
      appReadyTimeout: 10000,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#f4efe3',
    },
  },
};

export default config;
