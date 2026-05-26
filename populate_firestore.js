// populate_firestore.js
// Popola Firestore con dati d'esempio per `partite` e `classifica`.
// Requisiti: serviceAccountKey.json nella stessa cartella.
// Esegui: node populate_firestore.js

const admin = require('firebase-admin');
const fs = require('fs');

if (!fs.existsSync('./serviceAccountKey.json')) {
  console.error('serviceAccountKey.json not found. Scarica dalla Firebase Console -> Service Accounts');
  process.exit(1);
}

const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: serviceAccount.project_id
});

const db = admin.firestore();

async function seed() {
  console.log('Popolazione dati esempio...');

  const partite = [
    {
      id: 'match1', squadraA: 'Falchi FC', squadraB: 'Leoni United', golA: 0, golB: 0, stato: 'Programmata'
    },
    {
      id: 'match2', squadraA: 'Aquila Stars', squadraB: 'Toro Runners', golA: 1, golB: 2, stato: 'Live'
    }
  ];

  const classifica = [
    { squadra: 'Leoni United', punti: 3, giornate: 1, vittorie: 1, pareggi: 0, sconfitte: 0 },
    { squadra: 'Falchi FC', punti: 0, giornate: 1, vittorie: 0, pareggi: 0, sconfitte: 1 }
  ];

  const batch = db.batch();

  partite.forEach(p => {
    const ref = db.collection('partite').doc(p.id);
    batch.set(ref, p);
  });

  classifica.forEach((c, i) => {
    const id = `team_${i+1}`;
    const ref = db.collection('classifica').doc(id);
    batch.set(ref, c);
  });

  await batch.commit();
  console.log('✅ Dati di esempio inseriti in Firestore.');
}

seed().catch(err => {
  console.error('Errore durante la popolazione:', err);
  process.exit(1);
});
