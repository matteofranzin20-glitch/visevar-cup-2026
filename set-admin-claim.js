// set-admin-claim.js
// Usa questo script per impostare il custom claim `admin` su un utente
// Requisiti:
// 1) Scarica serviceAccountKey.json da Firebase Console -> Project Settings -> Service Accounts
// 2) Metti serviceAccountKey.json nella stessa cartella di questo script
// 3) Esegui: node set-admin-claim.js admin@example.com

const admin = require('firebase-admin');
const fs = require('fs');

if (process.argv.length < 3) {
  console.error('Usage: node set-admin-claim.js <email>');
  process.exit(1);
}

const targetEmail = process.argv[2];

if (!fs.existsSync('./serviceAccountKey.json')) {
  console.error('serviceAccountKey.json not found. Scarica dalla Firebase Console -> Service Accounts');
  process.exit(1);
}

const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: serviceAccount.project_id
});

(async () => {
  try {
    const user = await admin.auth().getUserByEmail(targetEmail);
    await admin.auth().setCustomUserClaims(user.uid, { admin: true });
    console.log(`✅ Claim 'admin' impostato per ${targetEmail}`);
    console.log('Nota: l' + "'" + 'utente dovrà eseguire il logout/login per aggiornare il token client-side.');
    process.exit(0);
  } catch (err) {
    console.error('Errore:', err.message || err);
    process.exit(1);
  }
})();
