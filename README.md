# MindSprint

[Play MindSprint](https://vega4337.github.io/brain-game/) · Eight training games plus RareMind, daily training, local profiles, friendly competitions and optional Firebase services.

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

The checked-in config enables optional accounts for the MindSprint project. Local play does not need a cloud project. Use a **dedicated** project and default Firestore database. Never publish private keys, service account credentials or admin tokens.

1. Register a Web app in Firebase, create Firestore in production mode and enable Google and email/password providers in Authentication. Authorize vega4337.github.io and any other actual hosting domain.
2. From this directory with Firebase CLI authenticated, select the dedicated project using firebase use --add. Review and deploy the included rules using firebase deploy --only firestore:rules. This replaces the selected project's Firestore rules. Confirm in the emulator that a second account cannot read another account's profile or write its scores.
3. Put the Web app's public configuration object into the firebaseConfig export in config.js. Increment the worker version in sw.js and publish. Authentication and Firestore modules load on demand. Sign in from Profile, then explicitly link the intended player. Synced players also appear in the player selector on other signed-in devices. Reopening or returning online retries sync. Sessions merge by ID. Profile edits use the latest change timestamp. Restoring a backup creates independent players, not replacements.
4. Optional push needs a web push certificate in Cloud Messaging. Set vapidKey to the **public** key. Enable the FCM registration API if required. Review billing for scheduled Cloud Functions and Firestore operations before deployment. Use Node 22, run npm install in functions, then firebase deploy --only functions:dailyReminders from the project root. Bump the service worker version on any config change. In the installed app sign in, link the player, choose reminder days/times, and enable push on that device. Disable push before signing out on a shared phone. Sign-out leaves local data intact.
5. Verify with two test accounts, separate browsers, airplane mode, simultaneous new sessions, league join/leave and trusted devices. Check a push both before and after completing a workout. Push uses the time zone when enabled and a 15-minute scheduler. Re-enable after changing time zones. Delivery can be delayed or suppressed by device settings. A workout completed offline cannot suppress a server reminder until synced.

This implementation is sized for a small family. Sync reads the linked histories and the scheduler reads registered devices. Monitor usage before expanding. Only share a league code with trusted people. Anyone signed in with that code can see shared names, scores and player identifiers. Private email and full session history are stored separately. A shared browser is not a privacy boundary. For a public service consider a dedicated origin, anti-abuse measures and incremental sync.

## Languages and tutorials

Use EN / ES in the header. Until a player chooses, Spanish device locales default to Spanish and other locales to English. Choosing a language saves it with that player. Home Screen notifications use the last active language on that installation. Names, scores, challenge seeds, and game identifiers are unchanged.

Each player gets a short walkthrough per game on first launch, including workouts. Existing profiles get one introduction to each game after this upgrade. Leave “Skip this tutorial next time” checked when starting to remember that game. Profile > Reset tutorials clears only this player's tutorial choices. How to play pauses a live round, including countdown and response clocks. The help offer appears once per round after three consecutive errors. Guided practice uses fixed examples and has no scoring or timer. Tutorial choices and language travel with backups and linked profile preferences.

## RareMind

Open RareMind from Home, Games or Family. A direct link ending in #rare opens its menu. Each game has seven prompts. The submarine dives to 20, 80, 240, 600 or 1,000 meters for awards of 10, 30, 60, 85 or 100 points. A miss brings it to the surface. The animation respects reduced motion settings. Timed modes allow 25 seconds per answer. A day and language select the daily set. Family links carry a seed, language and target score. Recipients need the same deck version. Scores are self-reported and a shared link carries no names or typed answers. Daily replays are allowed. RareMind tracks its own results separately from the training index and weekly league.

Unlimited and Relaxed use a new seed, avoid recent questions and adjust estimates using recent answer choices on the device across profiles, including linked history. Repeated deck choices gradually lose points. Daily and Family use fixed deck estimates. Newly judged answers may vary across devices until a verdict is shared. Tiers are estimates, not percentages of global players. The game retains up to 80 completed rounds per profile, including question and matching answer IDs, dates, totals, modes and languages. These records travel in backups and with linked Firebase profile metadata. Free text is omitted.

The offline deck includes 62 topics in two languages. Word rules apply to the primary name in the question language. Three of the seven prompts normally have constraints. Constrained prompts can recur with different rules. Some categories inherit other topics. For example, anything wearable counts as something you could pack. Offline, unknown answers can be retried after reconnecting. Keep topic and answer order stable when extending the data because history uses their indices. Rebuild from the project root with the versions in tools/compile.py using python tools/compile.py. Run node --test tests/*.mjs and update the worker cache version before releasing changes.

### Optional online features

Use the Firebase AI Logic console to enable the Gemini Developer API. In Firebase App Check, register the existing MindSprint web app with the score-based reCAPTCHA Enterprise site key in config.js, restricted to vega4337.github.io. The app initializes App Check on this host before Auth and Firestore and checks for a valid token before sending prompts. The local deck runs independently. Other environments need their own App Check configuration for AI. Never commit a debug token or a legacy secret.

For CLI setup on an unprovisioned project, run the following from the repo root using an authorized account.

    npx -y firebase-tools@latest login
    npx -y firebase-tools@latest init ailogic --project mindsprint-4337

The Gemini option starts enabled. Turn it off in RareMind to keep answer checks on the device. All four modes check the deck and saved scores first. For an unfamiliar answer, online checks try the shared cache for verified accounts, then send the question, spelling condition, language and response to Gemini through Firebase AI Logic. Guests can also use Gemini after App Check succeeds. Avoid entering personal information. Gemini can make mistakes. If service or quota limits prevent a check, the timer stays paused and the player can retry or pass without points. No live web searches are performed.

Select **Weekly questions** to request a batch of seven bonus prompts. The game caches the pack locally by language and week. Loading the pack replaces one slot per solo round during the visit. Monitor model usage, project quotas and verified App Check traffic before broad distribution. No Cloud Functions are required for this feature.

The device and each linked profile retain up to 200 validated positive scores keyed by a digest of the prompt, spelling condition, language and answer. A digest avoids storing typed words but can still be guessed by testing candidate answers. Shared score documents contain just the point tier and creation time. Existing profiles and local checks keep working if sharing is unavailable.

### Share accepted scores across accounts

In [Firestore Rules](https://console.firebase.google.com/project/mindsprint-4337/firestore/rules), check for an existing `rareVerdicts` block. If absent, copy this block immediately below the line `match /databases/{database}/documents {`. Keep all existing player and league rules. Review the diff and select **Publish**. Reload the app after publication.

```
  match /rareVerdicts/{key} {
   function verified() {
    return request.auth != null && request.auth.token.email_verified == true
     && key.matches('^[a-f0-9]{64}$');
   }
   function isValidVerdict() {
    let v = request.resource.data;
    return v.keys().hasOnly(['points','created'])
     && v.keys().hasAll(['points','created'])
     && v.points is int && v.points in [10,30,60,85,100]
     && v.created is timestamp && v.created == request.time;
   }
   allow get: if verified();
   allow create: if verified() && isValidVerdict();
   allow list,update,delete: if false;
  }
```

These prototype rules allow verified users to read one score by its exact ID and create a valid tier once. They deny listing, editing and deleting scores. Review the full active rules before wider release, including any overlapping grants. A signed-in user could submit a made-up tier because Firestore cannot verify a Gemini call. Use this for friendly play only.

### Deck credits

The generated rare-data.js dataset is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The compilation selects and combines original questions, translated names, geographic records and transformed frequency ranks. Frequency data from [wordfreq by Robyn Speer](https://github.com/rspeer/wordfreq) under CC BY-SA 4.0. Geographic data from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) via geonamescache. Localized names from Unicode CLDR via Babel and emoji. See [third-party notices](tools/credits.txt).
