import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

let initialized = false;

/**
 * Bootstraps native Capacitor shell integrations safely.
 * On web browsers this is a fast no-op.
 * On iOS / Android:
 *  1) Immediately notifies CapacitorUpdater that the JS bundle started cleanly
 *     so Capgo never rolls back a healthy OTA bundle.
 *  2) Applies light drafting-paper StatusBar styling.
 */
export function initNativeShell(): void {
  if (initialized) return;
  initialized = true;

  if (!Capacitor.isNativePlatform()) {
    return;
  }

  // CRITICAL: Call immediately before any network calls so OTA bundle is confirmed healthy.
  void CapacitorUpdater.notifyAppReady().catch(() => {
    // Non-fatal on web/simulator
  });

  // Style native status bar to match #f4efe3 drafting paper
  void StatusBar.setStyle({ style: Style.Light }).catch(() => {});
  if (Capacitor.getPlatform() === 'android') {
    void StatusBar.setBackgroundColor({ color: '#f4efe3' }).catch(() => {});
    void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
  }
}

/**
 * Registers an Android hardware Back button handler.
 * The callback should return true if it handled navigation (e.g. closed a modal
 * or returned to the course map), or false to let the app exit on the root screen.
 */
export function registerNativeBackButton(onBack: () => boolean): () => void {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return () => {};
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  void CapApp.addListener('backButton', () => {
    const handled = onBack();
    if (!handled) {
      void CapApp.exitApp();
    }
  })
    .then((handle) => {
      if (removed) {
        void handle.remove();
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {});

  return () => {
    removed = true;
    if (listenerHandle) {
      void listenerHandle.remove();
      listenerHandle = null;
    }
  };
}
