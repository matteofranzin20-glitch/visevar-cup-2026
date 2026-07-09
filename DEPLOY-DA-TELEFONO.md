# Visevar Cup — Modifiche e deploy dal telefono

Con questa configurazione puoi usare **Cursor sul telefono** come se fossi al computer: l'agente modifica il codice, fa commit e pubblica su Firebase.

**Sito live:** https://visevar-cup.web.app

---

## Cosa puoi fare dal telefono

Apri l'app **Cursor** → avvia un **Cloud Agent** su questo repo → scrivi in italiano cosa vuoi. Esempi:

- *«Cambia il colore dell'header in rosso e fai il deploy»*
- *«Aggiungi una squadra alla classifica e pubblica su Firebase»*
- *«Correggi il bug del login admin e deploya solo hosting»*
- *«Aggiorna le regole Firestore e fai deploy»*

L'agente farà tutto nel cloud: modifica file, `git push`, `npm run deploy`.

---

## Setup iniziale (una volta sola, ~10 minuti)

### 1. Attiva Firebase Hosting

1. Vai su https://console.firebase.google.com/ → progetto **visevar-cup**
2. **Build** → **Hosting** → **Inizia**
3. Segui la procedura guidata (puoi saltare il deploy manuale: lo farà l'agente)

### 2. Domini autorizzati per il login admin

1. **Authentication** → **Impostazioni** → **Domini autorizzati**
2. Verifica che ci siano:
   - `visevar-cup.web.app`
   - `visevar-cup.firebaseapp.com`
   - `localhost` (per test locali)

### 3. Genera il token di deploy (da PC, una volta)

Sul computer, nella cartella del progetto:

```bash
npx firebase-tools login:ci
```

- Si apre il browser → accedi con Google
- Copia il **token** lungo che viene stampato nel terminale
- Conservalo in modo sicuro (è come una password)

### 4. Aggiungi il token in Cursor

1. Apri **Cursor** (desktop o web)
2. Vai su **Cloud** → **Environments** (o impostazioni ambiente del repo)
3. Aggiungi un **secret**:
   - Nome: `FIREBASE_TOKEN`
   - Valore: il token copiato al passo 3

Opzionale:
- Nome: `FIREBASE_PROJECT` → Valore: `visevar-cup`

### 5. Primo deploy di prova

Da Cursor (telefono o PC), chiedi all'agente:

> *«Fai il primo deploy su Firebase hosting»*

Oppure da terminale:

```bash
npm install
npm run deploy:hosting
```

Apri https://visevar-cup.web.app e verifica che il sito funzioni.

---

## Uso quotidiano dal telefono

```
1. Apri Cursor sul telefono
2. Avvia Cloud Agent su visevar-cup-2026
3. Descrivi la modifica + "e fai il deploy"
4. Aspetta 1-2 minuti
5. Ricarica https://visevar-cup.web.app
```

### Comandi deploy (li esegue l'agente)

| Comando | Cosa pubblica |
|---------|---------------|
| `npm run deploy:hosting` | Solo sito web (HTML, CSS, JS) — il più usato |
| `npm run deploy:rules` | Solo regole Firestore |
| `npm run deploy` | Tutto (hosting + regole) |

---

## Cosa è già configurato nel repo

| File | Funzione |
|------|----------|
| `firebase.json` | Config Hosting + Firestore rules |
| `.firebaserc` | Progetto `visevar-cup` |
| `.gitignore` | Esclude `serviceAccountKey.json` e segreti |
| `package.json` | Script `deploy`, `deploy:hosting`, `deploy:rules` |

---

## Sicurezza

- **Mai** committare `serviceAccountKey.json`
- Il token `FIREBASE_TOKEN` va solo nei secret di Cursor, non nel codice
- Le password admin non vanno nei file JS — usa Firebase Auth

---

## Problemi comuni

| Problema | Soluzione |
|----------|-----------|
| Deploy fallisce con "not logged in" | Aggiungi/aggiorna `FIREBASE_TOKEN` nei secret Cursor |
| Login admin non funziona sul sito live | Controlla domini autorizzati in Firebase Auth |
| Modifiche non visibili | Hard refresh (svuota cache) o aspetta 1 minuto |
| Errore "Hosting not set up" | Completa setup Hosting in Firebase Console |

---

## URL utili

- Sito: https://visevar-cup.web.app
- Console Firebase: https://console.firebase.google.com/project/visevar-cup
- Repo: https://github.com/matteofranzin20-glitch/visevar-cup-2026
