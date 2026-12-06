import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

interface EReaderFocusNativeModule {
  isSupported(): boolean;
  hasDndAccess(): boolean;
  openDndSettings(): boolean;
  enableFocusDnd(): { supported: boolean; granted: boolean; active: boolean };
  restoreDnd(): boolean;
}

const nativeFocus =
  requireOptionalNativeModule<EReaderFocusNativeModule>('EReaderFocus') ??
  requireOptionalNativeModule<EReaderFocusNativeModule>('ReadoraFocus');

export interface FocusDndStatus {
  nativeAvailable: boolean;
  supported: boolean;
  granted: boolean;
  active: boolean;
}

/**
 * Inspect whether the Android OS Do Not Disturb shield is supported & granted.
 * In Expo Go or Web (where the custom native module isn't linked), degrades safely.
 */
export function getFocusDndStatus(): FocusDndStatus {
  if (Platform.OS !== 'android' || !nativeFocus) {
    return {
      nativeAvailable: false,
      supported: false,
      granted: false,
      active: false,
    };
  }

  try {
    const supported = nativeFocus.isSupported();
    const granted = supported ? nativeFocus.hasDndAccess() : false;
    return {
      nativeAvailable: true,
      supported,
      granted,
      active: false,
    };
  } catch {
    return {
      nativeAvailable: false,
      supported: false,
      granted: false,
      active: false,
    };
  }
}

/**
 * Enable OS-level Do Not Disturb while reading in ReadOra.
 * Stores the previous interruption filter natively so it can be restored cleanly on exit.
 */
export function activateFocusDnd(): FocusDndStatus {
  if (Platform.OS !== 'android' || !nativeFocus) {
    return {
      nativeAvailable: false,
      supported: false,
      granted: false,
      active: false,
    };
  }

  try {
    const res = nativeFocus.enableFocusDnd();
    return {
      nativeAvailable: true,
      supported: Boolean(res?.supported),
      granted: Boolean(res?.granted),
      active: Boolean(res?.active),
    };
  } catch {
    return {
      nativeAvailable: false,
      supported: false,
      granted: false,
      active: false,
    };
  }
}

/**
 * Restore the user's original notification interruption filter when leaving the reader.
 */
export function deactivateFocusDnd(): void {
  if (Platform.OS !== 'android' || !nativeFocus) return;
  try {
    nativeFocus.restoreDnd();
  } catch {
    // ignore restore errors
  }
}

/**
 * Open Android System Settings -> Do Not Disturb Access so the user can grant
 * ReadOra permission to automatically silence notifications during reading sessions.
 */
export function openFocusDndSettings(): boolean {
  if (Platform.OS !== 'android' || !nativeFocus) return false;
  try {
    return Boolean(nativeFocus.openDndSettings());
  } catch {
    return false;
  }
}

