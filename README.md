# Programme 5/3/1

Application web pour suivre le programme **5/3/1 Beginners** (3 jours par
semaine) : séance du jour avec les charges et les disques, minuteur de repos,
assistance, blessures, records, plusieurs athlètes. Elle s'installe sur
l'écran d'accueil du téléphone et marche hors ligne.

En ligne : <https://misterkadrix.github.io/programme-531/>

- `index.html` : la page (charge les fichiers ci-dessous, sans étape de build).
- `app.js` : l'application (React 18, sans JSX) ; `app.css` : ses compléments.
- `design/` : le système de design « 5/3/1 Beginners » (composants, styles,
  jetons). `design/bundle.js` expose `window.Programme531`.
- `vendor/` : React 18.3.1 et ReactDOM (licence MIT) ; `fonts/` : Barlow et
  Barlow Condensed (licence OFL). Tout est servi depuis le site, sans CDN.
- `manifest.webmanifest`, `sw.js`, `icon*.png`, `icon.svg` : installation et
  hors ligne.
- `config.js`, `supabase.js`, `supabase/schema.sql` : compte et partage
  (facultatifs, désactivés tant que `config.js` est vide).
- `netlify.toml`, `.github/workflows/pages.yml` : déploiement.

## Écrans

- **Séance** (ouvert par défaut) : la séance du jour, une série par ligne, la
  charge en grand, les disques par côté d'une barre de 20 kg, une case par
  série. Cocher une série lance le minuteur (réglable). La série max (5+, 3+,
  1+) note les reps faites et affiche le 1RM estimé ; elle s'ajoute aux
  records. Puis l'assistance du jour avec le compteur de reps par famille.
- **Cycle** : les 3 semaines et la décharge facultative ; toucher un jour
  l'ouvre dans Séance. « Fin de cycle » montre les nouvelles charges de base
  avant de valider (annulable).
- **Records** : 1RM estimé par mouvement, meilleures charges de 1 à 15 reps,
  ajout à la main, historique.
- **Réglages** : 1RM et charge de base, arrondi, progression, durées de repos,
  blessures, variantes.
- **Menu** (⋯) : athlètes, partage, compte, sauvegarde et chargement d'un
  fichier, impression, thème.

Les données restent dans le navigateur (`localStorage`, clé
`programme531.v1`, même format que la version 2, avec en plus les séries
cochées, le jour en cours et les durées de repos).

## Règles de calcul (intangibles)

Ces règles viennent de l'Excel `FOR K3 BEGINNERS` et ne doivent pas être
modifiées :

- TM = 90 % du 1RM, arrondi au pas choisi (2,5 kg par défaut).
- Échauffement : 40 % × 5, 50 % × 5, 60 % × 3.
- Semaine 1 : 65 % × 5, 75 % × 5, 85 % × 5+.
- Semaine 2 : 70 % × 3, 80 % × 3, 90 % × 3+.
- Semaine 3 : 75 % × 5, 85 % × 3, 95 % × 1+.
- Deload : 40/50/60 % × 5.
- FSL : 5 × 5 à la charge de la première série.
- Progression : +2,5 à 5 kg squat/deadlift, +1,25 à 2,5 kg bench/press.
- E1RM = charge × reps × 0,0333 + charge (1 rep = charge).

Les supersets ne concernent que l'assistance. Le cloud ne fait que stocker et
transmettre les mêmes données.

## Utilisation locale

L'app fonctionne sans cloud. Pour la tester avec le service worker, sers le
dossier en HTTP :

```bash
python3 -m http.server 8000
# puis http://localhost:8000/
```

## Configurer Supabase

1. Crée un projet sur <https://supabase.com>.
2. Dans **SQL Editor**, exécute `supabase/schema.sql`.
3. Dans **Project Settings → API**, copie :
   - `Project URL` → `SUPABASE_URL`
   - `anon public` → `SUPABASE_ANON_KEY`
4. Colle-les dans `config.js`.
5. Dans **Authentication → URL Configuration** :
   - **Site URL** : l'URL de ton site (ex. `https://ton-user.github.io/ton-repo/`).
   - **Redirect URLs** : la même URL, plus `http://localhost:8000/` pour le
     développement.
6. Dans **Authentication → Providers → Email**, active le magic link.

La clé `anon` est publique : ne mets **jamais** la clé `service_role` dans le
client. La sécurité repose sur les politiques RLS de `schema.sql`.

## Déployer sur GitHub Pages

1. Pousse le dossier dans un dépôt GitHub.
2. **Settings → Pages → Source** : choisis **GitHub Actions**.
3. Le workflow `.github/workflows/pages.yml` publie le site à chaque push sur
   `main`.
4. L'URL est `https://<user>.github.io/<repo>/`.
5. Ajoute cette URL dans les **Redirect URLs** Supabase.

## Déployer sur Netlify

- **Option A** : glisse le dossier sur <https://app.netlify.com/drop>.
- **Option B** : connecte le dépôt GitHub ; `netlify.toml` publie la racine.
- Ajoute l'URL Netlify dans les **Redirect URLs** Supabase.

## Partager un programme

1. Connecte-toi via **Compte** (magic link).
2. Clique sur **Partager**.
3. Choisis d'inclure ou non les blessures et records.
4. Copie le lien ou utilise le partage natif du téléphone.

Le destinataire ouvre le lien, voit le programme en lecture seule, puis peut
l'importer dans ses athlètes ou télécharger le JSON. Le partage est un snapshot
figé : il ne change pas quand tu modifies ton programme. Tu peux le révoquer
depuis le bouton « Révoquer » du dialogue de partage, ou depuis Supabase
(`delete from public.shares where token = '...'`).

## Sécurité

- RLS activée sur `profiles`, `athletes` et `shares`.
- Lecture publique uniquement via `get_shared_program(token)`.
- Tokens de partage aléatoires (22 caractères).
- CSP et en-têtes de sécurité dans `netlify.toml`.
- Les données restent locales si le cloud n'est pas configuré.

## Notes

- La version est affichée en bas de l'écran Réglages (`APP_VERSION` dans
  `app.js`).
- Le service worker garde l'app en cache et la met à jour en arrière-plan :
  à chaque publication, change `CACHE` dans `sw.js` (et `APP_VERSION`) pour
  que les téléphones prennent la nouvelle version au lancement suivant.
- `supabase.js` n'est chargé que si `config.js` est rempli.
- L'import JSON ignore les clés dangereuses (`__proto__`, `constructor`,
  `prototype`).
