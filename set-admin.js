/**
 * set-admin.js
 * Script per assegnare il custom claim `admin` a un utente Firebase Auth.
 * Requisiti:
 * - Scaricare `serviceAccountKey.json` da Firebase Console -> Impostazioni -> Account di servizio
 * - Eseguire `npm install firebase-admin`
 * - Avere l'utente (email) già creato in Firebase Authentication
 */

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'visevar-cup'
});

// Email target: assicurati che l'utente esista in Firebase Auth
const adminEmail = 'matteoopus@gmail.com';

async function setAdminClaim(email) {
  try {
    const user = await admin.auth().getUserByEmail(email);
    await admin.auth().setCustomUserClaims(user.uid, { admin: true });
    console.log('--- SUCCESSO! ---');
    console.log(`L'utente ${email} è ora un Admin.`);
    console.log('Effettua il logout/login nel frontend per ricevere il nuovo token.');
    process.exit(0);
  } catch (error) {
    console.error('Errore durante l\'impostazione:', error && error.message ? error.message : error);
    process.exit(1);
  }
}

setAdminClaim(adminEmail);
