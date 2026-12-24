import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const DEK_PIN_WRAP_KEY = 'pp_pin_wrapped_dek_v1';
const PIN_ATTEMPTS_KEY = 'pp_pin_attempts_v1';

export async function savePinWrappedKeyNative(serializedBundle: string): Promise<void> {
  await SecureStore.setItemAsync(DEK_PIN_WRAP_KEY, serializedBundle, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function readPinWrappedKeyNative(): Promise<string | null> {
  return SecureStore.getItemAsync(DEK_PIN_WRAP_KEY);
}

export async function clearPinWrappedKeyNative(): Promise<void> {
  await SecureStore.deleteItemAsync(DEK_PIN_WRAP_KEY);
  await SecureStore.deleteItemAsync(PIN_ATTEMPTS_KEY);
}

export async function promptBiometricUnlockNative(promptMessage: string): Promise<boolean> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();
  if (!hasHardware || !isEnrolled) return false;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    fallbackLabel: 'Use Master Password',
    disableDeviceFallback: false,
  });
  return result.success;
}
