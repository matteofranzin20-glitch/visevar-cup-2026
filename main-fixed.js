// main-fixed.js - admin login and realtime match panel

let auth;
let db;
let isAdmin = false;

const loginModal = document.getElementById('login-modal');
const adminLock = document.getElementById('admin-lock');
const closeLogin = document.getElementById('close-login');
const loginForm = document.getElementById('login-form');
const adminStatus = document.getElementById('admin-status');
const adminDashboard = document.getElementById('admin-dashboard');
const matchesList = document.getElementById('matches-list');
const scheduledList = document.getElementById('scheduled-list');
const finishedList = document.getElementById('finished-list');
const standingsBody = document.getElementById('standings-body');
const toast = document.getElementById('toast');

function showLogin() {
  if (!loginModal) return;
  loginModal.classList.remove('hidden');
  loginModal.classList.add('flex');
}

function hideLogin() {
  if (!loginModal) return;
  loginModal.classList.add('hidden');
  loginModal.classList.remove('flex');
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove('hidden');
  toast.classList.add('toast-animate');
  setTimeout(() => {
    toast.classList.add('hidden');
    toast.classList.remove('toast-animate');
  }, 1300);
}

function renderMatchCards(container, matches) {
  if (!container) return;
  if (!matches || matches.length === 0) {
    container.innerHTML = '<div class="rounded-3xl border border-slate-800 bg-slate-950/60 p-6 text-center text-slate-400">Nessuna partita.</div>';
    return;
  }
  container.innerHTML = matches.map(match => `
    <div class="glass-card p-5 rounded-3xl border border-slate-800 shadow-xl shadow-slate-950/20">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p class="text-sm uppercase tracking-[0.35em] text-brand-300">${match.stato || 'Programmata'}</p>
          <h3 class="mt-3 text-xl font-semibold">${match.squadraA} <span class="text-slate-400">vs</span> ${match.squadraB}</h3>
        </div>
        <div class="inline-flex items-center gap-3 rounded-full bg-slate-900/90 px-4 py-3 shadow-inner shadow-slate-950/20">
          <span class="text-lg font-semibold">${match.golA ?? 0}</span>
          <span class="text-slate-400">:</span>
          <span class="text-lg font-semibold">${match.golB ?? 0}</span>
        </div>
      </div>
    </div>
  `).join('');
}

function renderStandings(rows) {
  if (!standingsBody) return;
  standingsBody.innerHTML = '';
  if (!rows || rows.length === 0) {
    standingsBody.innerHTML = '<tr><td colspan="10" class="py-6 text-center text-slate-400">Classifica non disponibile</td></tr>';
    return;
  }
  rows.forEach((row, index) => {
    const tr = document.createElement('tr');
    tr.className = index % 2 === 0 ? 'bg-slate-950/60' : '';
    tr.innerHTML = `
      <td class="py-4 pr-6 font-semibold">${index + 1}</td>
      <td class="py-4 pr-6">${row.squadra || 'Squadra'}</td>
      <td class="py-4 pr-6">${row.giornate ?? row.giocate ?? 0}</td>
      <td class="py-4 pr-6">${row.vittorie ?? 0}</td>
      <td class="py-4 pr-6">${row.pareggi ?? 0}</td>
      <td class="py-4 pr-6">${row.sconfitte ?? 0}</td>
      <td class="py-4 pr-6">${row.gf ?? row.GF ?? 0}</td>
      <td class="py-4 pr-6">${row.gs ?? row.GS ?? 0}</td>
      <td class="py-4 pr-6">${row.dr ?? row.differenza ?? 0}</td>
      <td class="py-4 pr-6 font-semibold">${row.punti ?? 0}</td>
    `;
    standingsBody.appendChild(tr);
  });
}

async function updateMatchScore(matchId, field) {
  if (!db) return;
  try {
    await db.collection('partite').doc(matchId).update({ [field]: firebase.firestore.FieldValue.increment(1) });
    showToast('GOOOL!');
  } catch (error) {
    alert('Impossibile aggiornare il punteggio: ' + error.message);
  }
}

async function closeMatch(matchId) {
  if (!db) return;
  try {
    const snap = await db.collection('partite').doc(matchId).get();
    if (!snap.exists) return alert('Partita non trovata');
    await db.collection('partite').doc(matchId).update({ stato: 'finita' });
    showToast('Partita chiusa');
  } catch (error) {
    console.error('Errore closeMatch:', error);
    alert('Errore chiudendo la partita');
  }
}

window.creaPartita = async function() {
  if (!db) return alert('Firestore non è inizializzato');
  const sA = document.getElementById('newSquadraA').value.trim();
  const sB = document.getElementById('newSquadraB').value.trim();
  if (!sA || !sB) return alert('Inserisci i nomi delle squadre!');
  try {
    await db.collection('partite').add({
      squadraA: sA,
      squadraB: sB,
      golA: 0,
      golB: 0,
      stato: 'live',
      data: firebase.firestore.FieldValue.serverTimestamp()
    });
    document.getElementById('newSquadraA').value = '';
    document.getElementById('newSquadraB').value = '';
    showToast('Partita creata!');
  } catch (error) {
    console.error('Errore creando partita:', error);
    alert('Errore creazione partita');
  }
};

function updateDashboardVisibility(user) {
  if (!adminDashboard) return;
  if (!user) {
    adminDashboard.classList.add('hidden');
    adminStatus.classList.add('hidden');
    return;
  }
  user.getIdTokenResult().then(token => {
    const adminClaim = !!token.claims.admin;
    isAdmin = adminClaim;
    adminStatus.classList.toggle('hidden', !adminClaim);
    adminDashboard.classList.toggle('hidden', !adminClaim);
    if (adminClaim) loadAdminLiveMatches();
  }).catch(error => {
    console.error('Errore token admin:', error);
    adminDashboard.classList.add('hidden');
    adminStatus.classList.add('hidden');
  });
}

function loadAdminLiveMatches() {
  if (!db) return;
  const container = document.getElementById('admin-matches-list');
  if (!container) return;
  db.collection('partite').where('stato', '==', 'live').onSnapshot(snapshot => {
    container.innerHTML = '';
    snapshot.forEach(doc => {
      const data = doc.data();
      const item = document.createElement('div');
      item.className = 'border-b p-2 flex justify-between items-center';
      item.innerHTML = `
        <span class="text-slate-200">${data.squadraA} ${data.golA} - ${data.golB} ${data.squadraB}</span>
        <div class="flex gap-2">
          <button class="bg-crest-blue text-white px-2 rounded" onclick="updateMatchScore('${doc.id}', 'golA')">+1 A</button>
          <button class="bg-crest-red text-white px-2 rounded" onclick="updateMatchScore('${doc.id}', 'golB')">+1 B</button>
          <button class="bg-slate-800 text-white px-2 rounded" onclick="closeMatch('${doc.id}')">Finita</button>
        </div>
      `;
      container.appendChild(item);
    });
  }, err => console.error('Errore snapshot admin live matches:', err));
}

function startListeners() {
  if (!db) return;
  db.collection('partite').orderBy('data').onSnapshot(snapshot => {
    const live = [];
    const scheduled = [];
    const finished = [];
    snapshot.forEach(doc => {
      const data = { docId: doc.id, ...doc.data() };
      if (data.stato === 'live') live.push(data);
      else if (data.stato === 'programmata') scheduled.push(data);
      else if (data.stato === 'finita') finished.push(data);
      else scheduled.push(data);
    });
    renderMatchCards(matchesList, live);
    renderMatchCards(scheduledList, scheduled);
    renderMatchCards(finishedList, finished);
  }, error => console.error('Firestore match listener error:', error));

  db.collection('classifica').orderBy('punti', 'desc').onSnapshot(snapshot => {
    const standings = [];
    snapshot.forEach(doc => standings.push({ id: doc.id, ...doc.data() }));
    renderStandings(standings);
  }, error => console.error('Firestore standings listener error:', error));
}

window.addEventListener('DOMContentLoaded', () => {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  auth = firebase.auth();
  db = firebase.firestore();

  adminLock.addEventListener('click', showLogin);
  closeLogin.addEventListener('click', hideLogin);

  loginForm.addEventListener('submit', async event => {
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

  auth.onAuthStateChanged(user => {
    updateDashboardVisibility(user);
  });

  startListeners();
});"""

path.write_text(content, encoding='utf-8')
