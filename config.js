// ============================================================
//  VISEVAR CUP 2026 — Configurazione Centrale
// ============================================================

const CONFIG = {
  // ── GOOGLE APPS SCRIPT ──────────────────────────────────
  // Dopo aver pubblicato il GAS, incolla qui l'URL della Web App
  GAS_ENDPOINT: 'https://script.google.com/macros/s/AKfycbxZP2YmqS_2zknDciFiTWOZizjHKvF7tKBONsaZ98eLmIk2er5fPu-99ivdHKaGoTEgPg/exec',

  // ── ADMIN WHITELIST ──────────────────────────────────────
  // Solo questi utenti vedono i pulsanti di modifica
  ADMIN_EMAILS: [
    'matteofranzin2.0@gmail.com',
  ],
  // NOTE: Never store admin passwords or secrets in client-side files.
  // Admin authentication must be handled via Firebase Auth + custom claims.

  // ── TORNEO ───────────────────────────────────────────────
  TOURNAMENT_NAME: 'Visevar Cup',
  TOURNAMENT_EDITION: '2026',
  // Data e ora di inizio torneo (kick-off ufficiale)
  TOURNAMENT_START: new Date('2026-06-22T10:00:00'),

  // ── REAL-TIME / REFRESH ───────────────────────────────
  REALTIME_POLLING_INTERVAL: 5000,

  // ── DATI MOCK (usati finché GAS non è configurato) ───────
  // Imposta false dopo aver incollato il GAS_ENDPOINT reale
  USE_MOCK_DATA: false,

  // ── SOCIAL ───────────────────────────────────────────────
  SOCIAL: {
    instagram: '#',
    facebook:  '#',
    whatsapp:  '#',
  },
};

// Google Client ID (da Google Cloud Console → Credenziali → OAuth 2.0)
// Necessario solo per il login admin — lascia vuoto se non hai ancora il Client ID
// Istruzioni: https://console.cloud.google.com/apis/credentials
const GOOGLE_CLIENT_ID = '';
