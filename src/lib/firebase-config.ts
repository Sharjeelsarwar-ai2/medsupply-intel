// Firebase web config — MedSupply Intel (PromptWars x TCU).
// Reads the VITE_FIREBASE_* env vars and returns the config object, or
// null when the project is not configured yet. Names only — no secret
// values live here. The values come from `.env` locally (see
// `.env.example`) and from the Vercel dashboard env vars on deploy.
// The Firebase project itself must be created in the Firebase console
// under sharjeelsarwa12@gmail.com (a NEW project for MedSupply Intel
// only — never reuse the Khoon-e-Hayat project). Until it exists, this
// returns null and the app uses the built-in sample data (see
// src/lib/data-source.ts).
//
// Defensive `import.meta.env` access: under `node --test` there is no
// Vite env object, so a bare `import.meta.env.X` would throw. The
// optional chain keeps the pure tests runnable without Vite.

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

/** Firebase web config from env, or null when any value is missing. */
export function firebaseConfig(): FirebaseConfig | null {
  const config: FirebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY ?? "",
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: env.VITE_FIREBASE_PROJECT_ID ?? "",
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
    appId: env.VITE_FIREBASE_APP_ID ?? "",
  };
  return Object.values(config).every((v) => v.length > 0) ? config : null;
}
