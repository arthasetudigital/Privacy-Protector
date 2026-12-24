export interface CloudAccountPresence {
  hasAccountDoc: boolean;
  hasSecurityDoc: boolean;
}

export type SignInGateDecision =
  | { action: 'allow-app' }
  | { action: 'allow-register-setup' }
  | { action: 'reject'; deleteAuthUser: boolean };

export function isActiveCloudAccount(presence: CloudAccountPresence): boolean {
  return presence.hasAccountDoc && presence.hasSecurityDoc;
}

/**
 * Decides whether a freshly authenticated Firebase Auth user may enter the app,
 * finish registration setup, or must be rejected and signed out.
 */
export function evaluateSignInGate(input: {
  intent: 'login' | 'register' | 'resume';
  presence: CloudAccountPresence;
  isNewAuthUser: boolean;
  allowSetupForUid: boolean;
}): SignInGateDecision {
  if (isActiveCloudAccount(input.presence)) {
    return { action: 'allow-app' };
  }
  if (input.intent === 'register' || input.allowSetupForUid) {
    return { action: 'allow-register-setup' };
  }
  return {
    action: 'reject',
    // Delete brand-new bare Auth records created accidentally via Google on the Login tab.
    deleteAuthUser: input.intent === 'login' && input.isNewAuthUser,
  };
}

/**
 * Returns true when an authenticated user on Login or session resume has no Firestore
 * account/security documents left, yet still carries an active emailRegistry marker —
 * proving it was previously registered and deleted before the permanent blocklist existed.
 */
export function shouldSelfHealDeletedAccount(input: {
  intent: 'login' | 'register' | 'resume';
  presence: CloudAccountPresence;
  hasEmailRegistryEntry: boolean | null;
  allowSetupForUid: boolean;
}): boolean {
  if (input.intent === 'register' || input.allowSetupForUid) {
    return false;
  }
  if (input.presence.hasAccountDoc || input.presence.hasSecurityDoc) {
    return false;
  }
  return input.hasEmailRegistryEntry === true;
}

