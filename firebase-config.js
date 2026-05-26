// Firebase configuration
// Sostituisci i valori seguenti con i dati della tua Console Firebase
// (Project settings -> SDK setup -> Config)
const firebaseConfig = {
  apiKey: "REPLACE_API_KEY",
  authDomain: "REPLACE_PROJECT.firebaseapp.com",
  projectId: "visevar-cup",
  storageBucket: "REPLACE_PROJECT.appspot.com",
  messagingSenderId: "REPLACE_SENDER_ID",
  appId: "REPLACE_APP_ID"
};

// Usa la compat layer (includi i CDN script in index.html)
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// Esponi globali per gli script nel browser
window.db = db;
window.auth = auth;

/*
  NOTE:
  - Rimpiazza i valori con quelli del tuo progetto Firebase.
  - Se preferisci usare i moduli moderne, posso convertire tutto a v9+ modular.
*/
// Configurazione Firebase del progetto Visevar Cup
const firebaseConfig = {
  apiKey: "AIzaSyAOTf4bl-7Y-aRl44enXmyfgoxrwgBI2X4",
  authDomain: "visevar-cup.firebaseapp.com",
  projectId: "visevar-cup",
  storageBucket: "visevar-cup.firebasestorage.app",
  messagingSenderId: "56122243232",
  appId: "1:56122243232:web:7ef952e0c33607d0c771c5"
};

// Inizializza Firebase
firebase.initializeApp(firebaseConfig);

// Esporta i riferimenti per usarli in main.js
const db = firebase.firestore();
const auth = firebase.auth();
