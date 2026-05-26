Visevar Cup — Setup Firebase (rapido)

Passaggi per mettere in funzione il sistema real-time localmente:

1) Creare progetto Firebase e app web
   - Console: https://console.firebase.google.com/
   - Aggiungi app web e copia i valori nella `firebase-config.js` del progetto.

2) Abilitare Authentication (Email/Password)
   - Console -> Authentication -> Metodi di accesso -> Email/Password -> attiva
   - Console -> Authentication -> Utenti -> Aggiungi utente admin (email + password)

3) Regole Firestore
   - Ho aggiornato `firestore.rules` per richiedere il custom claim `admin` per le scritture.
   - Pubblica le regole dalla Console o usa `firebase deploy --only firestore:rules`.

4) Service account (per gli script di amministrazione locali)
   - Console -> Project Settings -> Service Accounts -> Generate new private key
   - Salva `serviceAccountKey.json` nella cartella del progetto (NON committarla)

5) Impostare custom claim `admin` per l'utente admin
   - Installa dipendenze:
     ```bash
     npm install
     npm install firebase-admin
     ```
   - Esegui lo script:
     ```bash
     node set-admin-claim.js admin@tuodominio.com
     ```
   - L'utente dovrà fare logout/login per aggiornare il token client-side.

6) Popolare Firestore con esempi (opzionale)
   - Esegui:
     ```bash
     node populate_firestore.js
     ```

7) Avvia sito in locale
   - Nella cartella del progetto:
     ```powershell
     py -3 -m http.server 8000
     ```
   - Apri: http://localhost:8000

8) Test realtime
   - Apri il sito in due finestre; accedi come admin in una e premi `+1` su un match.
   - L'altra finestra dovrebbe aggiornarsi immediatamente.

Note di sicurezza:
- La `firebase-config.js` può rimanere pubblica (API keys client-side)
- NON committare `serviceAccountKey.json` nel repo
- Le regole Firestore sono l'ultimo livello di difesa: assicurati che siano pubblicate

Se vuoi, posso creare anche un `package.json` minimale per eseguire gli script con `npm run`.
