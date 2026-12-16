# MindSprint

[Play MindSprint](https://vega4337.github.io/brain-game/) · Eight games, daily training, local profiles, friendly competitions and optional Firebase services.

## Play

Choose **Start workout** for four personalized rounds and a reaction test. Complete each game to save a checkpoint. Open **Games** for practice. Change adaptive difficulty or create more players in **Profile**. Automatic difficulty starts at Intermediate and adjusts after blocks of three non-challenge plays per game.

**Family league** tracks the best daily challenge score per local player, Monday through Sunday. Pass & play uses two local profiles. Share a result as an image or send a link containing a game, seed, difficulty and target score. Links do not include player contact details. A challenge repeats the same random stream. Results are self-reported and suitable for friendly play only.

**Progress** shows game measures, not medical assessments. The index combines accuracy with latency or completed sequence length, adjusted for difficulty. Each game contributes its latest eight scores to its skill. Overall index weights played skills equally. Classic results retain their old index. Lifetime totals include original aggregate counts even when historical details were already trimmed by v4. The trend plots at most 100 recent plays, with full retained history below.

## Install and protect progress

Open the site online in Safari on iPhone, select Share > Add to Home Screen, turn on Open as Web App, and tap Add. On supported desktops and Android use the browser's install command. Launch once online and check Profile > Install MindSprint for offline status. An update can wait until the next launch or be installed from the update banner.

The first visit on the original browser and origin copies mindSprint_v4 into IndexedDB, leaving the source intact. If changing browsers, phones or moving to a separate Home Screen storage area, open the original browser first and use **Profile > Save backup**. Choose Restore in the new app. Restoring adds local profiles. Backups contain names, email addresses and history for all local players. Keep them private. Device profiles are intended for a trusted, shared browser. Use one tab at a time. Browser storage can be cleared or evicted.

Profile > Workout reminders downloads a recurring calendar file. Import it into a calendar that supports ICS alerts. Replace old events manually. Calendar alerts do not check completion. Push requires the optional backend below.

## Develop

No build step. Serve this directory over HTTPS or localhost, e.g. python3 -m http.server 8080. Run node --test tests/app.test.mjs with Node 22.14+ or 24. Tests use virtual time, not a live browser. For every client release change the cache version in sw.js and include new offline assets. Keep service worker and manifest scope relative to the project path.

Before release check every game on small screens, restart mid-countdown, try the workout pause/resume, and test backup on a fresh profile. Confirm offline reload after a first online visit, cache replacement on upgrade and launch from the Home Screen.

## Optional Firebase deployment

The checked-in config intentionally disables network accounts. Local play does not need a cloud project. Use a **dedicated** project and default Firestore database. Never publish private keys, service account credentials or admin tokens.

1. Register a Web app in Firebase, create Firestore in production mode and enable Google and email/password providers in Authentication. Authorize vega4337.github.io and any other actual hosting domain.
2. From this directory with Firebase CLI authenticated, select the dedicated project using firebase use --add. Review and deploy the included rules using firebase deploy --only firestore:rules. This replaces the selected project's Firestore rules. Confirm in the emulator that a second account cannot read another account's profile or write its scores.
3. Put the Web app's public configuration object into the firebaseConfig export in config.js. Increment the worker version in sw.js and publish. Authentication and Firestore modules load on demand. Sign in from Profile, then explicitly link the intended player. Synced players also appear in the player selector on other signed-in devices. Reopening or returning online retries sync. Sessions merge by ID. Profile edits use the latest change timestamp. Restoring a backup creates independent players, not replacements.
4. Optional push needs a web push certificate in Cloud Messaging. Set vapidKey to the **public** key. Enable the FCM registration API if required. Review billing for scheduled Cloud Functions and Firestore operations before deployment. Use Node 22, run npm install in functions, then firebase deploy --only functions:dailyReminders from the project root. Bump the service worker version on any config change. In the installed app sign in, link the player, choose reminder days/times, and enable push on that device. Disable push before signing out on a shared phone. Sign-out leaves local data intact.
5. Verify with two test accounts, separate browsers, airplane mode, simultaneous new sessions, league join/leave and trusted devices. Check a push both before and after completing a workout. Push uses the time zone when enabled and a 15-minute scheduler. Re-enable after changing time zones. Delivery can be delayed or suppressed by device settings. A workout completed offline cannot suppress a server reminder until synced.

This implementation is sized for a small family. Sync reads the linked histories and the scheduler reads registered devices. Monitor usage before expanding. Only share a league code with trusted people. Anyone signed in with that code can see shared names, scores and player identifiers. Private email and full session history are stored separately. A shared browser is not a privacy boundary. For a public service consider a dedicated origin, anti-abuse measures and incremental sync.

## Languages and tutorials

Use EN / ES in the header. Until a player chooses, Spanish device locales default to Spanish and other locales to English. Choosing a language saves it with that player. Home Screen notifications use the last active language on that installation. Names, scores, challenge seeds, and game identifiers are unchanged.

Each player gets a short walkthrough per game on first launch, including workouts. Existing profiles get one introduction to each game after this upgrade. Leave “Skip this tutorial next time” checked when starting to remember that game. Profile > Reset tutorials clears only this player's tutorial choices. How to play pauses a live round, including countdown and response clocks. The help offer appears once per round after three consecutive errors. Guided practice uses fixed examples and has no scoring or timer. Tutorial choices and language travel with backups and linked profile preferences.
