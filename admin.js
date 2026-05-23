// ============================================================
//  VISEVAR CUP 2026 — Admin Logic (Google Identity)
// ============================================================

let adminToken = sessionStorage.getItem('visevar_admin_token');
let currentEditMatchId = null;

// ── GOOGLE IDENTITY INIT ──────────────────────────────────
window.onload = function () {
  if (CONFIG.GOOGLE_CLIENT_ID) {
    google.accounts.id.initialize({
      client_id: CONFIG.GOOGLE_CLIENT_ID,
      callback: handleCredentialResponse
    });
  }
  
  // Attach modal close events
  document.getElementById('close-modal').addEventListener('click', closeEditModal);
  document.getElementById('edit-match-form').addEventListener('submit', handleFormSubmit);
  document.getElementById('add-match-form').addEventListener('submit', handleAddMatchSubmit);
  document.getElementById('add-sponsor-form').addEventListener('submit', handleAddSponsorSubmit);
  
  // Initialize UI if already logged in (simulated or real)
  checkAdminStatus();
};

function handleCredentialResponse(response) {
  // Decode JWT to get email
  const payload = JSON.parse(atob(response.credential.split('.')[1]));
  const email = payload.email.toLowerCase();

  if (CONFIG.ADMIN_EMAILS.includes(email)) {
    const pwd = prompt("Inserisci la password admin per continuare:");
    if (pwd === CONFIG.ADMIN_PASSWORD) {
      adminToken = response.credential;
      sessionStorage.setItem('visevar_admin_token', adminToken);
      sessionStorage.setItem('visevar_admin_pwd', pwd);
      alert(`Accesso Admin effettuato come: ${email}`);
      checkAdminStatus();
    } else {
      alert("Password errata.");
    }
  } else {
    alert(`Accesso negato. L'email ${email} non è tra gli amministratori.`);
  }
}

// Simulated Admin Login (if Google Client ID is missing, for testing/bypass via secret click)
window.simulateAdminLogin = function() {
  const email = prompt("Inserisci l'email admin per accedere:");
  if (email && CONFIG.ADMIN_EMAILS.includes(email.toLowerCase())) {
    const pwd = prompt("Inserisci la password admin per continuare:");
    if (pwd === CONFIG.ADMIN_PASSWORD) {
      // We create a fake token just for local UI. Server still needs real JWT for security.
      // Modifica: ora il server (GAS) accetta anche il token simulato se la password è corretta.
      adminToken = "simulated_token_" + email;
      sessionStorage.setItem('visevar_admin_token', adminToken);
      sessionStorage.setItem('visevar_admin_pwd', pwd);
      alert(`Accesso simulato attivato per ${email}.`);
      checkAdminStatus();
    } else {
      alert("Password errata.");
    }
  } else {
    alert("Email non autorizzata.");
  }
};

// ── ADMIN UI TOGGLE ───────────────────────────────────────
window.checkAdminStatus = function() {
  if (adminToken) {
    document.getElementById('admin-login-btn').style.display = 'none';
    document.getElementById('admin-badge').style.display = 'flex';
    applyAdminUI();
  } else {
    document.getElementById('admin-login-btn').style.display = 'block';
    document.getElementById('admin-badge').style.display = 'none';
  }
};

window.applyAdminUI = function() {
  if (!adminToken) return;
  const editBtns = document.querySelectorAll('.admin-only');
  editBtns.forEach(btn => btn.style.display = 'flex');
};

// ── EDIT MODAL ────────────────────────────────────────────
window.openEditModal = function(matchId) {
  currentEditMatchId = matchId;
  const match = tournamentData.calendario.find(m => m.ID == matchId);
  if (!match) return;

  document.getElementById('modal-match-title').textContent = `${match.Team_A} vs ${match.Team_B}`;
  document.getElementById('edit-score-a').value = match.Score_A;
  document.getElementById('edit-score-b').value = match.Score_B;
  document.getElementById('edit-status').value = match.Stato;

  document.getElementById('edit-modal').classList.add('active');
};

function closeEditModal() {
  document.getElementById('edit-modal').classList.remove('active');
  currentEditMatchId = null;
}

// ── HANDLE SAVE (POST TO GAS) ─────────────────────────────
async function handleFormSubmit(e) {
  e.preventDefault();
  
  if (!adminToken) {
    alert("Errore: Non sei autenticato come admin.");
    return;
  }

  const scoreA = document.getElementById('edit-score-a').value;
  const scoreB = document.getElementById('edit-score-b').value;
  const status = document.getElementById('edit-status').value;
  const btn = document.querySelector('.btn-save');

  const payload = {
    token: adminToken,
    password: sessionStorage.getItem('visevar_admin_pwd'),
    action: 'update_match',
    id: currentEditMatchId,
    score_a: scoreA,
    score_b: scoreB,
    stato: status
  };

  btn.textContent = 'Salvataggio...';
  btn.disabled = true;

  try {
    if (CONFIG.USE_MOCK_DATA) {
      // Simulate network request
      await new Promise(r => setTimeout(r, 1000));
      // Update local mock data
      const matchIndex = tournamentData.calendario.findIndex(m => m.ID == currentEditMatchId);
      if (matchIndex !== -1) {
        tournamentData.calendario[matchIndex].Score_A = scoreA;
        tournamentData.calendario[matchIndex].Score_B = scoreB;
        tournamentData.calendario[matchIndex].Stato = status;
      }
      alert("✅ Salvato in locale (Mock Data). Ricarica i filtri per vedere le modifiche. La classifica locale NON si aggiorna in mock mode.");
    } else {
      // Real network request to GAS
      const res = await fetch(CONFIG.GAS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      
      if (json.success) {
        alert("✅ Risultato aggiornato sul server e classifica ricalcolata!");
        // Reload fresh data from server
        await loadData(); 
      } else {
        alert("❌ Errore durante il salvataggio: " + json.error);
      }
    }
  } catch (err) {
    alert("❌ Errore di connessione: " + err.message);
  } finally {
    btn.textContent = 'Salva Modifiche';
    btn.disabled = false;
    closeEditModal();
    // Re-render UI
    renderMatchCenter();
    renderStandings();
  }
}

// ── ADD MATCH MODAL ───────────────────────────────────────
window.openAddMatchModal = function() {
  document.getElementById('add-match-form').reset();
  document.getElementById('add-match-modal').classList.add('active');
};

window.closeAddMatchModal = function() {
  document.getElementById('add-match-modal').classList.remove('active');
};

async function handleAddMatchSubmit(e) {
  e.preventDefault();
  if (!adminToken) return alert("Errore: Non sei autenticato come admin.");

  const payload = {
    token: adminToken,
    password: sessionStorage.getItem('visevar_admin_pwd'),
    action: 'add_match',
    data: document.getElementById('add-match-date').value,
    ora: document.getElementById('add-match-time').value,
    teamA: document.getElementById('add-match-teamA').value,
    teamB: document.getElementById('add-match-teamB').value
  };

  const btn = document.querySelector('#add-match-form .btn-save');
  btn.textContent = 'Creazione...';
  btn.disabled = true;

  try {
    if (CONFIG.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 500));
      tournamentData.calendario.push({
        ID: Date.now(), Data: payload.data, Ora: payload.ora,
        Team_A: payload.teamA, Logo_A: payload.logoA,
        Team_B: payload.teamB, Logo_B: payload.logoB,
        Score_A: '', Score_B: '', Stato: 'Programmata'
      });
      alert("✅ Partita aggiunta in locale (Mock Data).");
    } else {
      const res = await fetch(CONFIG.GAS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.success) {
        alert("✅ Partita creata con successo!");
        await loadData();
      } else {
        alert("❌ Errore: " + json.error);
      }
    }
  } catch (err) {
    alert("❌ Errore di connessione: " + err.message);
  } finally {
    btn.textContent = 'Crea Partita';
    btn.disabled = false;
    closeAddMatchModal();
    renderMatchCenter();
  }
}

// ── ADD SPONSOR MODAL ─────────────────────────────────────
window.openAddSponsorModal = function() {
  document.getElementById('add-sponsor-form').reset();
  document.getElementById('add-sponsor-modal').classList.add('active');
};

window.closeAddSponsorModal = function() {
  document.getElementById('add-sponsor-modal').classList.remove('active');
};

async function handleAddSponsorSubmit(e) {
  e.preventDefault();
  if (!adminToken) return alert("Errore: Non sei autenticato come admin.");

  const payload = {
    token: adminToken,
    password: sessionStorage.getItem('visevar_admin_pwd'),
    action: 'add_sponsor',
    nome: document.getElementById('add-sponsor-name').value,
    logo: document.getElementById('add-sponsor-logo').value,
    livello: document.getElementById('add-sponsor-level').value
  };

  const btn = document.querySelector('#add-sponsor-form .btn-save');
  btn.textContent = 'Aggiunta...';
  btn.disabled = true;

  try {
    if (CONFIG.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 500));
      tournamentData.sponsor.push({
        Nome: payload.nome, Link_Immagine: payload.logo, Livello: payload.livello
      });
      alert("✅ Sponsor aggiunto in locale (Mock Data).");
    } else {
      const res = await fetch(CONFIG.GAS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.success) {
        alert("✅ Sponsor aggiunto con successo!");
        await loadData();
      } else {
        alert("❌ Errore: " + json.error);
      }
    }
  } catch (err) {
    alert("❌ Errore di connessione: " + err.message);
  } finally {
    btn.textContent = 'Aggiungi Sponsor';
    btn.disabled = false;
    closeAddSponsorModal();
    renderSponsors();
  }
}
