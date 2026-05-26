// main.js - realtime listeners, auth UI and admin controls
// Assumes `firebase`, `db`, and `auth` are available (see firebase-config.js)

const matchesList = document.getElementById('matches-list');
const adminLock = document.getElementById('admin-lock');
const loginModal = document.getElementById('login-modal');
const loginForm = document.getElementById('login-form');
const closeLogin = document.getElementById('close-login');

let isAdmin = false;

function renderEmpty() {
  matchesList.innerHTML = '<div class="text-slate-400">Nessuna partita disponibile.</div>';
}

function renderMatch(data) {
  const golA = data.golA || 0;
  const golB = data.golB || 0;
  matchesList.innerHTML = `
    <div class="p-4 rounded-xl bg-slate-900/50 flex items-center justify-between">
      <div>
        <div class="text-sm text-slate-400">Partita</div>
        <div class="flex items-center gap-6 mt-3">
          <div class="text-lg font-semibold">${data.squadraA}</div>
          <div class="score-pill inline-flex items-center justify-center rounded-full bg-slate-800 px-4 py-2 text-2xl" id="scoreA">${golA}</div>
          <div class="text-lg font-semibold">${data.squadraB}</div>
          <div class="score-pill inline-flex items-center justify-center rounded-full bg-slate-800 px-4 py-2 text-2xl" id="scoreB">${golB}</div>
        </div>
      </div>
      <div id="admin-controls" class="flex flex-col gap-2"></div>
    </div>
  `;
  updateAdminControls();
}

// Admin UI handlers that should work even if Firebase isn't initialized
adminLock.addEventListener('click', () => {
  if (loginModal) loginModal.classList.remove('hidden');
});
closeLogin.addEventListener('click', () => {
  if (loginModal) loginModal.classList.add('hidden');
});
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  if (typeof auth === 'undefined') {
    alert('Firebase Auth non è inizializzato. Controlla firebase-config.js');
    return;
  }
  try {
    await auth.signInWithEmailAndPassword(email, password);
    if (loginModal) loginModal.classList.add('hidden');
  } catch (err) {
    alert('Login fallito: ' + (err && err.message ? err.message : err));
  }
});

// Admin controls and helper functions
function updateAdminControls() {
  const controls = document.getElementById('admin-controls');
  if (!controls) return;
  controls.innerHTML = '';
  if (!isAdmin) return;
  const btnA = document.createElement('button');
  btnA.className = 'rounded-full bg-emerald-600 px-4 py-2 text-white font-semibold';
  btnA.innerText = '+1';
  btnA.onclick = () => aggiungiGol('A');

  const btnB = document.createElement('button');
  btnB.className = 'rounded-full bg-rose-600 px-4 py-2 text-white font-semibold';
  btnB.innerText = '+1';
  btnB.onclick = () => aggiungiGol('B');

  controls.appendChild(btnA);
  controls.appendChild(btnB);
}

function aggiungiGol(squadra) {
  if (typeof db === 'undefined') {
    console.error('Firestore non è inizializzato.');
    return;
  }
  const docRef = db.collection('partite').doc('partita1');
  if (squadra === 'A') {
    docRef.update({ golA: firebase.firestore.FieldValue.increment(1) }).catch(console.error);
  } else {
    docRef.update({ golB: firebase.firestore.FieldValue.increment(1) }).catch(console.error);
  }
}

// Firebase-dependent initialization (wrapped to avoid top-level crashes)
try {
  if (typeof db !== 'undefined' && db) {
    const partitaRef = db.collection('partite').doc('partita1');
    partitaRef.onSnapshot((doc) => {
      if (!doc.exists) {
        renderEmpty();
        return;
      }
      renderMatch(doc.data());
    });
  } else {
    console.warn('db non trovato: assicurati che firebase-config.js sia caricato correttamente');
    renderEmpty();
  }

  if (typeof auth !== 'undefined' && auth) {
    auth.onAuthStateChanged(async (user) => {
      if (!user) {
        isAdmin = false;
        if (adminLock && adminLock.querySelector) adminLock.querySelector('#lock-icon').textContent = '🔒';
        document.getElementById('admin-status').classList.add('hidden');
        updateAdminControls();
        return;
      }
      try {
        const token = await user.getIdTokenResult(true);
        isAdmin = !!(token.claims && token.claims.admin === true);
        if (adminLock && adminLock.querySelector) adminLock.querySelector('#lock-icon').textContent = isAdmin ? '🔓' : '🔒';
        document.getElementById('admin-status').classList.toggle('hidden', !isAdmin);
        updateAdminControls();
      } catch (err) {
        console.error('Errore token:', err);
      }
    });
  } else {
    console.warn('auth non trovato: il login non funzionerà finché firebase auth non è inizializzato');
  }
} catch (e) {
  console.error('Errore inizializzazione main.js:', e);
}

// --- Admin panel: create/manage matches (exposed globally for inline handlers) ---
// These functions assume `db` and `auth` are initialized.

if (typeof auth !== 'undefined' && auth) {
  auth.onAuthStateChanged(async (user) => {
    const adminDashboard = document.getElementById('admin-dashboard');
    if (!adminDashboard) return;
    if (user) {
      try {
        const token = await user.getIdTokenResult();
        if (token.claims && token.claims.admin) {
          adminDashboard.classList.remove('hidden');
          caricaPartiteAdmin();
        } else {
          adminDashboard.classList.add('hidden');
        }
      } catch (err) {
        console.error('Errore controllo claim admin:', err);
        adminDashboard.classList.add('hidden');
      }
    } else {
      adminDashboard.classList.add('hidden');
    }
  });
}

window.creaPartita = function() {
  const sA = document.getElementById('newSquadraA').value.trim();
  const sB = document.getElementById('newSquadraB').value.trim();
  if (!sA || !sB) return alert('Inserisci i nomi delle squadre!');
  if (typeof db === 'undefined') return alert('Firestore non inizializzato.');

  db.collection('partite').add({
    squadraA: sA,
    squadraB: sB,
    golA: 0,
    golB: 0,
    stato: 'live',
    data: firebase.firestore.FieldValue.serverTimestamp()
  }).then(() => {
    alert('Partita creata!');
    document.getElementById('newSquadraA').value = '';
    document.getElementById('newSquadraB').value = '';
  }).catch(err => { console.error(err); alert('Errore creazione partita'); });
};

function caricaPartiteAdmin() {
  if (typeof db === 'undefined') return;
  db.collection('partite').where('stato', '==', 'live')
    .onSnapshot((snapshot) => {
      const container = document.getElementById('admin-matches-list');
      if (!container) return;
      container.innerHTML = '';
      snapshot.forEach((doc) => {
        const p = doc.data();
        const id = doc.id;
        const row = document.createElement('div');
        row.className = 'border-b p-2 flex justify-between items-center';
        row.innerHTML = `
          <span class="text-slate-200">${p.squadraA} ${p.golA} - ${p.golB} ${p.squadraB}</span>
          <div class="flex gap-2">
            <button class="bg-crest-blue text-white px-2 rounded" onclick="cambiaGol('${id}', 'golA', 1)">+1 A</button>
            <button class="bg-crest-red text-white px-2 rounded" onclick="cambiaGol('${id}', 'golB', 1)">+1 B</button>
            <button class="bg-slate-800 text-white px-2 rounded" onclick="chiudiPartita('${id}')">Finita</button>
          </div>
        `;
        container.appendChild(row);
      });
    }, (err) => console.error('Errore snapshot admin:', err));
}

window.cambiaGol = function(id, squadra, valore) {
  if (typeof db === 'undefined') return console.error('Firestore non inizializzato');
  const update = {};
  update[squadra] = firebase.firestore.FieldValue.increment(valore);
  db.collection('partite').doc(id).update(update).catch(console.error);
};

window.chiudiPartita = async function(id) {
  if (typeof db === 'undefined') return console.error('Firestore non inizializzato');
  try {
    const doc = await db.collection('partite').doc(id).get();
    if (!doc.exists) return alert('Partita non trovata');
    const p = doc.data();
    let puntiA = 0, puntiB = 0;
    if (p.golA > p.golB) puntiA = 3;
    else if (p.golA < p.golB) puntiB = 3;
    else { puntiA = 1; puntiB = 1; }

    // Marca come finita
    await db.collection('partite').doc(id).update({ stato: 'finita' });

    // Esempio base: qui potresti aggiornare la collezione `classifica`
    alert(`Partita finita! Assegnati ${puntiA} punti a ${p.squadraA} e ${puntiB} a ${p.squadraB}`);
  } catch (err) {
    console.error('Errore chiusura partita:', err);
    alert('Errore durante la chiusura della partita');
  }
};
let auth;
let db;
const matchesList = document.getElementById('matches-list');
const standingsBody = document.getElementById('standings-body');
const loginModal = document.getElementById('login-modal');
const adminLock = document.getElementById('admin-lock');
const adminStatus = document.getElementById('admin-status');
const closeLogin = document.getElementById('close-login');
const toast = document.getElementById('toast');
let isAdmin = false;
let previousMatchState = {};

function showLogin() {
  loginModal.classList.remove('hidden');
  loginModal.classList.add('flex');
}

function hideLogin() {
  loginModal.classList.add('hidden');
  loginModal.classList.remove('flex');
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove('hidden');
  toast.classList.add('toast-animate');
  setTimeout(() => {
    toast.classList.add('hidden');
    toast.classList.remove('toast-animate');
  }, 1300);
}

function setAdminMode(enabled) {
  isAdmin = enabled;
  if (enabled) {
    adminStatus.classList.remove('hidden');
    document.body.classList.add('admin-active');
  } else {
    adminStatus.classList.add('hidden');
    document.body.classList.remove('admin-active');
  }
  renderMatches(currentMatches || []);
}

closeLogin.addEventListener('click', hideLogin);
adminLock.addEventListener('click', () => {
  if (!isAdmin) showLogin();
});

const loginForm = document.getElementById('login-form');
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value.trim();
  try {
    await auth.signInWithEmailAndPassword(email, password);
    hideLogin();
    showToast('Accesso admin attivato');
  } catch (error) {
    alert('Errore login: ' + error.message);
  }
});

const logoutButton = document.createElement('button');
logoutButton.textContent = 'Esci Admin';
logoutButton.className = 'hidden fixed top-6 right-6 rounded-full border border-white/10 bg-slate-900/90 px-4 py-2 text-sm text-slate-100 hover:bg-slate-800';
logoutButton.addEventListener('click', async () => {
  await auth.signOut();
  showToast('Logout effettuato');
});
document.body.appendChild(logoutButton);

let currentMatches = [];
let currentStandings = [];

function renderMatches(matches) {
  currentMatches = matches;
  matchesList.innerHTML = '';
  if (matches.length === 0) {
    matchesList.innerHTML = '<div class="rounded-3xl border border-slate-800 bg-slate-950/60 p-8 text-center text-slate-400">Nessuna partita disponibile.</div>';
    return;
  }

  matches.forEach((match, index) => {
    const scoreA = typeof match.golA === 'number' ? match.golA : 0;
    const scoreB = typeof match.golB === 'number' ? match.golB : 0;
    const matchCard = document.createElement('article');
    matchCard.className = 'glass-card p-5 rounded-3xl border border-slate-800 shadow-xl shadow-slate-950/20';
    matchCard.innerHTML = `
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p class="text-sm uppercase tracking-[0.35em] text-brand-300">${match.stato || 'Programmata'}</p>
          <h3 class="mt-3 text-2xl font-semibold">${match.squadraA} <span class="text-slate-400">vs</span> ${match.squadraB}</h3>
          <p class="mt-2 text-slate-400 text-sm">ID: ${match.id || match.docId || match.matchId || index + 1}</p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <div class="inline-flex items-center gap-3 rounded-full bg-slate-900/90 px-4 py-3 shadow-inner shadow-slate-950/20">
            <span class="text-xl font-semibold">${scoreA}</span>
            <span class="text-slate-400">:</span>
            <span class="text-xl font-semibold">${scoreB}</span>
          </div>
          ${isAdmin ? `
            <div class="flex flex-wrap gap-2">
              <button class="admin-action-btn rounded-2xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400 transition" data-match-id="${match.docId || match.id}" data-team="golA">+1 ${match.squadraA}</button>
              <button class="admin-action-btn rounded-2xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400 transition" data-match-id="${match.docId || match.id}" data-team="golB">+1 ${match.squadraB}</button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
    matchesList.appendChild(matchCard);
  });

  if (isAdmin) {
    document.querySelectorAll('.admin-action-btn').forEach(button => {
      button.addEventListener('click', async () => {
        const matchId = button.dataset.matchId;
        const teamField = button.dataset.team;
        await updateMatchScore(matchId, teamField);
      });
    });
  }
}

function renderStandings(standings) {
  currentStandings = standings;
  standingsBody.innerHTML = '';
  if (standings.length === 0) {
    standingsBody.innerHTML = '<tr><td colspan="7" class="py-6 text-center text-slate-400">Classifica non disponibile</td></tr>';
    return;
  }
  standings.forEach((row, index) => {
    const tr = document.createElement('tr');
    tr.className = index % 2 === 0 ? 'bg-slate-950/60' : '';
    tr.innerHTML = `
      <td class="py-4 pr-6 font-semibold">${index + 1}</td>
      <td class="py-4 pr-6">${row.squadra}</td>
      <td class="py-4 pr-6">${row.giornate ?? row.giocate ?? 0}</td>
      <td class="py-4 pr-6">${row.vittorie ?? 0}</td>
      <td class="py-4 pr-6">${row.pareggi ?? 0}</td>
      <td class="py-4 pr-6">${row.sconfitte ?? 0}</td>
      <td class="py-4 pr-6 font-semibold">${row.punti ?? 0}</td>
    `;
    standingsBody.appendChild(tr);
  });
}

async function updateMatchScore(matchId, field) {
  try {
    const matchRef = db.collection('partite').doc(matchId);
    await matchRef.update({ [field]: firebase.firestore.FieldValue.increment(1) });
    showToast('GOOOL!');
  } catch (error) {
    alert('Impossibile aggiornare il punteggio: ' + error.message);
  }
}

function computeChangeToast(newMatches) {
  newMatches.forEach(match => {
    const previous = previousMatchState[match.docId || match.id];
    if (previous && (previous.golA !== match.golA || previous.golB !== match.golB)) {
      showToast('GOOOL!');
    }
    previousMatchState[match.docId || match.id] = { golA: match.golA, golB: match.golB };
  });
}

function authStateChanged(user) {
  const enabled = !!user;
  setAdminMode(enabled);
  logoutButton.classList.toggle('hidden', !enabled);
  adminLock.innerHTML = enabled ? '🔓 Admin' : '🔒 Admin';
}

function startListeners() {
  db.collection('partite').orderBy('stato', 'desc').onSnapshot(snapshot => {
    const matches = [];
    snapshot.forEach(doc => {
      matches.push({ docId: doc.id, ...doc.data() });
    });
    computeChangeToast(matches);
    renderMatches(matches);
  }, error => {
    console.error('Firestore match listener error:', error);
  });

  db.collection('classifica').orderBy('punti', 'desc').onSnapshot(snapshot => {
    const standings = [];
    snapshot.forEach(doc => {
      standings.push({ id: doc.id, ...doc.data() });
    });
    renderStandings(standings);
  }, error => {
    console.error('Firestore standings listener error:', error);
  });
}

window.addEventListener('DOMContentLoaded', () => {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  auth = firebase.auth();
  db = firebase.firestore();
  auth.onAuthStateChanged(authStateChanged);
  startListeners();
});
