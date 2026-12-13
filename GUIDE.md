# Sira (Bamako): installation and admin guide

## Install (once, on a computer)
1. Supabase: create a free project at supabase.com. Under Authentication, add your user (email, password), copy its UID and turn off new sign-ups.
2. In the SQL Editor, replace UID_ADMIN in `base.sql` and run it. (Skip if already done.)
3. Put the project URL and the public anon/publishable key in `config.js`. Never the secret key.
4. Map: install `pmtiles` (github.com/protomaps/go-pmtiles), pick a date at maps.protomaps.com/builds, then run
   `pmtiles extract https://build.protomaps.com/YYYYMMDD.pmtiles mali.pmtiles --bbox=-8.15,12.50,-7.85,12.75`
5. Roads: `python preparer_routes.py` creates `routes.json`.
6. Places: `python preparer_lieux.py` creates `lieux.json` from OpenStreetMap. To add Overture places first:
   `pip install overturemaps` then `overturemaps download --bbox=-8.15,12.50,-7.85,12.75 -f geojson --type=place -o overture.geojson`
7. Upload the whole folder to an HTTPS host.

## Bambara voice
1. Open `https://your-site/voix.html`, preferably in Chrome on Android, with a native speaker.
2. Record the six phrases and put the files, with the same names, in `audio/bm/`.
3. Change `sira-v3` in `sw.js` (for example to `sira-v4`) and upload again.

## Install on a phone
Android: open the site in Chrome, tap "Installer" (or menu, "Add to Home screen").
iPhone: open in Safari, Share, "Add to Home Screen".
Then open the app, download the map, allow location and choose a voice.

## Daily admin
Open `https://your-site/admin.html` and sign in (needs Internet).
- "En attente": check the location, fix the name, then publish or reject. Watch for duplicates and personal information.
- "Publiés": correct a name ("Publier") or remove a place.
- "Refusés": restore a place if needed.
Refresh the map and `routes.json` every few months; users tap "Mettre à jour la carte".
Free Supabase projects can pause after inactivity, so check the dashboard.

## Test before sharing
Airplane mode: map, position, route and voice work. Add a place offline, close the app, reconnect, and check that it arrives in admin.

## Sources and licences (keep these credits visible)
OpenStreetMap contributors (ODbL). Overture Maps places (CDLA Permissive 2.0, Apache 2.0, CC0; check the attribution page at docs.overturemaps.org). Sentinel-2 cloudless 2016 by EOX (Creative Commons, attribution shown on the map).
Do not copy data or imagery from Google Maps. Get legal advice before redistributing a database that mixes sources.
