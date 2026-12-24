# Privacy Protector — Deswartha Group

**Tagline:** Your Privacy, Our Priority.  
**Copyright:** © Deswartha Group

Privacy Protector is a zero-knowledge password manager built with React, TypeScript, Tailwind CSS, Framer Motion (`motion/react`), Express, Firebase Authentication & Firestore Security Rules, Web Crypto API (`AES-256-GCM`), and `Argon2id` (`@noble/hashes`).

## Zero-Knowledge Security Architecture

1. **Key Hierarchy**:
   - A 256-bit random **Data Encryption Key (DEK)** is generated client-side via `crypto.getRandomValues`.
   - Your **Master Vault Password** derives a 256-bit **Key Encryption Key (KEK)** using **Argon2id** (`m=32768`, `t=3`, `p=1`) and wraps the DEK with **AES-256-GCM**.
   - A 256-bit **Recovery Key** wraps an offline backup copy of the DEK so you can recover your vault if you forget your Master Password.
   - An optional **6-Digit PIN** is never the sole protection: it is combined with a device-bound secret stored in IndexedDB (`src/lib/localSecureStorage.ts`), rate-limited to 5 attempts, and automatically wiped on lockout.
2. **Client-Side Encryption**:
   - Vault items (passwords, usernames, emails, phones, item PINs, notes, custom fields), Secure Notes, and Password History versions are encrypted on your device before transmission.
3. **100% Local AI Security Center**:
   - Password strength scoring, weak password detection, reuse fingerprinting, and 90-day age checks execute strictly in-memory (`src/shared/securityAnalyzer.ts`). Plaintext passwords are never sent to external AI APIs.

## Project Structure

- `src/shared/` — Shared pure TypeScript modules (crypto, CSPRNG password generator, local security analyzer, validation, i18n EN/ID, types) reused across web and mobile.
- `src/components/` — Modular responsive UI components (AuthPortal, AppShell, Dashboard, My Vault, Generator, AI Security Center, Secure Notes, Password History, Device Management, Backup & Recovery, Emergency Access, Activity History, Settings).
- `src/lib/` — Firebase SDK initialization (`firebase.ts`), Firestore repository (`vaultRepository.ts`), and IndexedDB device-bound key store (`localSecureStorage.ts`).
- `server.ts` — Express server hosting Vite middleware and rate-limited OTP endpoints (`/api/otp/status`, `/api/otp/send`, `/api/otp/verify`).
- `firestore.rules` & `firebase-blueprint.json` — Hardened owner-only Firestore rules and schema IR.
- `database/migrations/001_initial_schema.sql` — Portable PostgreSQL/Supabase migration SQL with constraints, indexes, and RLS policies.
- `mobile/` — React Native / Expo shared-code mobile workspace using `expo-secure-store` and `expo-local-authentication`.

## Setup & Installation

```bash
npm install
npm run dev
```

### Enabling Email/Password & Optional OTP Providers

1. **Firebase Sign-In Methods**: **Google** and **Email/Password** sign-in and registration are supported. Ensure both providers are enabled in the Firebase Console under Authentication → Sign-in method.
2. **WhatsApp / Email OTP**: Set `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `WHATSAPP_OTP_TEMPLATE_NAME` (or `SMTP_*`) in environment secrets. When unconfigured, the app transparently reports that the provider is not configured and never generates fake OTPs.

## Running Tests

```bash
npx --yes tsx --test src/shared/shared.test.ts
npx --yes tsx --test firestore.rules.test.ts
```
