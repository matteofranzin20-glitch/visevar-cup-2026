// Configurazione Firebase — progetto Visevar Cup
const firebaseConfig = {
  apiKey: "AIzaSyAOTf4bl-7Y-aRl44enXmyfgoxrwgBI2X4",
  authDomain: "visevar-cup.firebaseapp.com",
  projectId: "visevar-cup",
  storageBucket: "visevar-cup.firebasestorage.app",
  messagingSenderId: "56122243232",
  appId: "1:56122243232:web:7ef952e0c33607d0c771c5"
};

firebase.initializeApp(firebaseConfig);

const db = firebase.firestore();
const auth = firebase.auth();

window.db = db;
window.auth = auth;
window.firebaseConfig = firebaseConfig;
