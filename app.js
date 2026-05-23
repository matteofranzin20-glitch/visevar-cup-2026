// ============================================================
//  VISEVAR CUP 2026 — Main Application Logic
// ============================================================

let tournamentData = {
  calendario: [],
  classifica: [],
  sponsor: [],
  settings: {}
};

// ── INIT ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  initCountdown();
  setupNavScroll();
  
  await loadData();
  
  renderSponsors();
  renderStandings();
  setupMatchFilters();
  renderMatchCenter(); // Render all initially
  
  // Check for admin token in session storage
  if (typeof window.checkAdminStatus === 'function') {
    window.checkAdminStatus();
  }
});

// ── DATA FETCHING ──────────────────────────────────────────
async function loadData() {
  if (CONFIG.USE_MOCK_DATA || !CONFIG.GAS_ENDPOINT) {
    console.log("Using mock data...");
    tournamentData = getMockData();
    return;
  }

  try {
    const res = await fetch(CONFIG.GAS_ENDPOINT + '?action=all');
    const json = await res.json();
    if (json.success) {
      tournamentData = json.data;
      
      // Handle Settings
      if (tournamentData.settings.Alert_Attivo === 'true' && tournamentData.settings.Alert_Messaggio) {
        const banner = document.getElementById('alert-banner');
        if (banner) {
          banner.textContent = tournamentData.settings.Alert_Messaggio;
          banner.style.display = 'block';
        }
      }
    } else {
      console.error("Error loading data:", json.error);
      tournamentData = getMockData(); // Fallback
    }
  } catch (error) {
    console.error("Fetch failed, using fallback:", error);
    tournamentData = getMockData();
  }
}

// ── COUNTDOWN ──────────────────────────────────────────────
function initCountdown() {
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMins = document.getElementById('cd-mins');
  const cdSecs = document.getElementById('cd-secs');
  const cdMs = document.getElementById('cd-ms'); // Milliseconds

  function update() {
    const now = new Date().getTime();
    const target = CONFIG.TOURNAMENT_START.getTime();
    const diff = target - now;

    if (diff <= 0) {
      if (cdDays) cdDays.textContent = '00';
      if (cdHours) cdHours.textContent = '00';
      if (cdMins) cdMins.textContent = '00';
      if (cdSecs) cdSecs.textContent = '00';
      if (cdMs) cdMs.textContent = '000';
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    const ms = Math.floor(diff % 1000);

    if (cdDays) cdDays.textContent = days.toString().padStart(2, '0');
    if (cdHours) cdHours.textContent = hours.toString().padStart(2, '0');
    if (cdMins) cdMins.textContent = mins.toString().padStart(2, '0');
    if (cdSecs) cdSecs.textContent = secs.toString().padStart(2, '0');
    if (cdMs) cdMs.textContent = ms.toString().padStart(3, '0');

    requestAnimationFrame(update);
  }

  update();
}

// ── NAVBAR SCROLL ──────────────────────────────────────────
function setupNavScroll() {
  const nav = document.querySelector('nav');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  });
}

// ── MATCH CENTER ───────────────────────────────────────────
function setupMatchFilters() {
  const buttons = document.querySelectorAll('.filter-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      buttons.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      const filter = e.target.dataset.filter;
      renderMatchCenter(filter);
    });
  });
}

function renderMatchCenter(filter = 'all') {
  const grid = document.getElementById('matches-grid');
  if (!grid) return;
  grid.innerHTML = '';

  let matches = tournamentData.calendario || [];
  
  // Filter logic
  if (filter !== 'all') {
    if (filter === 'live') {
      matches = matches.filter(m => m.Stato === 'Live');
    } else if (filter === 'today') {
      // Mock today logic - assuming first date in dataset for demo
      const today = matches.length > 0 ? matches[0].Data : '';
      matches = matches.filter(m => m.Data === today);
    }
  }

  matches.forEach(match => {
    const isLive = match.Stato === 'Live';
    const statusClass = isLive ? 'live' : '';
    
    // Admin Edit Button Html (hidden via CSS if not admin)
    const editBtnHtml = `
      <button class="edit-match-btn admin-only" onclick="window.openEditModal(${match.ID})" title="Modifica Partita">
        <i class="fas fa-pen"></i>
      </button>
    `;

    const html = `
      <div class="match-card glass" data-aos="fade-up">
        ${editBtnHtml}
        <div class="match-header">
          <span><i class="far fa-calendar"></i> ${match.Data} - ${match.Ora}</span>
          <span class="match-status ${statusClass}">${match.Stato}</span>
        </div>
        <div class="match-teams">
          <div class="team">
            <div class="team-logo">${match.Team_A.charAt(0)}</div>
            <div class="team-name">${match.Team_A}</div>
          </div>
          <div class="match-score">
            <span class="${isLive ? 'text-danger' : ''}">${match.Score_A !== '' ? match.Score_A : '-'}</span>
            <span class="score-divider">:</span>
            <span class="${isLive ? 'text-danger' : ''}">${match.Score_B !== '' ? match.Score_B : '-'}</span>
          </div>
          <div class="team">
            <div class="team-logo">${match.Team_B.charAt(0)}</div>
            <div class="team-name">${match.Team_B}</div>
          </div>
        </div>
      </div>
    `;
    grid.insertAdjacentHTML('beforeend', html);
  });
  
  // Re-check admin status to show/hide edit buttons newly rendered
  if (typeof window.applyAdminUI === 'function') {
    window.applyAdminUI();
  }
}

// ── STANDINGS ──────────────────────────────────────────────
function renderStandings() {
  const tbody = document.getElementById('standings-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  let teams = tournamentData.classifica || [];
  
  // Sort teams by points, then goal difference
  teams.sort((a, b) => {
    if (b.Punti !== a.Punti) return b.Punti - a.Punti;
    return b.Diff_Reti - a.Diff_Reti;
  });

  teams.forEach((team, index) => {
    const html = `
      <tr data-aos="fade-up" data-aos-delay="${index * 50}">
        <td class="rank">${index + 1}</td>
        <td class="team-col">
          <div style="width: 30px; height: 30px; background: rgba(255,255,255,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center;">
            ${team.Squadra.charAt(0)}
          </div>
          ${team.Squadra}
        </td>
        <td>${team.Giocate}</td>
        <td>${team.Vinte}</td>
        <td>${team.Nulle}</td>
        <td>${team.Perse}</td>
        <td>${team.GF}</td>
        <td>${team.GS}</td>
        <td>${team.Diff_Reti > 0 ? '+'+team.Diff_Reti : team.Diff_Reti}</td>
        <td class="points">${team.Punti}</td>
      </tr>
    `;
    tbody.insertAdjacentHTML('beforeend', html);
  });
}

// ── SPONSORS ───────────────────────────────────────────────
function renderSponsors() {
  const track = document.getElementById('sponsor-track');
  if (!track) return;
  
  let sponsors = tournamentData.sponsor || [];
  if (sponsors.length === 0) return;

  // Create infinite scroll effect by duplicating elements
  let sponsorHtml = '';
  sponsors.forEach(s => {
    sponsorHtml += `<div class="sponsor-item"><img src="${s.Link_Immagine}" alt="${s.Nome}" title="${s.Nome}"></div>`;
  });

  track.innerHTML = `
    <div class="sponsor-scroll">
      ${sponsorHtml}
      ${sponsorHtml}
      ${sponsorHtml}
    </div>
  `;
}

// ── FALLBACK MOCK DATA ─────────────────────────────────────
function getMockData() {
  return {
    calendario: [
      { ID: 1, Data: '22/06/2026', Ora: '10:00', Team_A: 'Falchi FC', Team_B: 'Leoni United', Score_A: 2, Score_B: 1, Stato: 'Finita' },
      { ID: 2, Data: '22/06/2026', Ora: '12:00', Team_A: 'Aquile SC', Team_B: 'Draghi CF', Score_A: 0, Score_B: 0, Stato: 'Live' },
      { ID: 3, Data: '22/06/2026', Ora: '14:00', Team_A: 'Tigri AC', Team_B: 'Orsi FC', Score_A: '', Score_B: '', Stato: 'Programmata' },
      { ID: 4, Data: '22/06/2026', Ora: '16:00', Team_A: 'Volpi United', Team_B: 'Lupi SC', Score_A: '', Score_B: '', Stato: 'Programmata' },
    ],
    classifica: [
      { Squadra: 'Falchi FC', Giocate: 1, Vinte: 1, Nulle: 0, Perse: 0, GF: 2, GS: 1, Diff_Reti: 1, Punti: 3 },
      { Squadra: 'Aquile SC', Giocate: 1, Vinte: 0, Nulle: 1, Perse: 0, GF: 0, GS: 0, Diff_Reti: 0, Punti: 1 },
      { Squadra: 'Draghi CF', Giocate: 1, Vinte: 0, Nulle: 1, Perse: 0, GF: 0, GS: 0, Diff_Reti: 0, Punti: 1 },
      { Squadra: 'Leoni United', Giocate: 1, Vinte: 0, Nulle: 0, Perse: 1, GF: 1, GS: 2, Diff_Reti: -1, Punti: 0 },
      { Squadra: 'Tigri AC', Giocate: 0, Vinte: 0, Nulle: 0, Perse: 0, GF: 0, GS: 0, Diff_Reti: 0, Punti: 0 },
      { Squadra: 'Orsi FC', Giocate: 0, Vinte: 0, Nulle: 0, Perse: 0, GF: 0, GS: 0, Diff_Reti: 0, Punti: 0 },
      { Squadra: 'Volpi United', Giocate: 0, Vinte: 0, Nulle: 0, Perse: 0, GF: 0, GS: 0, Diff_Reti: 0, Punti: 0 },
      { Squadra: 'Lupi SC', Giocate: 0, Vinte: 0, Nulle: 0, Perse: 0, GF: 0, GS: 0, Diff_Reti: 0, Punti: 0 },
    ],
    sponsor: [
      { Nome: 'Main', Link_Immagine: 'https://placehold.co/200x80/005dc7/ffffff?text=MAIN+SPONSOR' },
      { Nome: 'Gold', Link_Immagine: 'https://placehold.co/200x80/c5a059/ffffff?text=GOLD+PARTNER' },
      { Nome: 'Silver 1', Link_Immagine: 'https://placehold.co/180x70/444/ffffff?text=SILVER+1' },
      { Nome: 'Silver 2', Link_Immagine: 'https://placehold.co/180x70/444/ffffff?text=SILVER+2' },
    ],
    settings: {
      Alert_Attivo: 'true',
      Alert_Messaggio: '🏆 Benvenuti alla Visevar Cup 2026 (Modalità Demo Offline)'
    }
  };
}
