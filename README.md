# Programme 5/3/1

Application web autonome pour suivre le programme **5/3/1 Beginners** (3 jours),
avec assistance, blessures, supersets, records et partage.

- `index.html` : l'application (déployable telle quelle).
- `programme-531.html` : copie de travail / sauvegarde.
- `config.js` : configuration Supabase.
- `supabase.js` : client cloud (auth, sync, partage).
- `supabase/schema.sql` : schéma de base de données.
- `manifest.webmanifest`, `sw.js`, `icon.svg` : installation PWA et hors-ligne.
- `netlify.toml`, `.github/workflows/pages.yml` : déploiement.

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

L'app fonctionne sans serveur et sans cloud : ouvre `index.html` dans un
navigateur. Les données sont dans `localStorage`.

Pour tester le cloud et le service worker, sers le dossier en HTTP :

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

- Le badge `v2.0` dans l'en-tête confirme que tu utilises la version avec
  supersets, comptes et partage.
- Le service worker met en cache l'app ; pour forcer une mise à jour, change la
  version `CACHE` dans `sw.js`.
- L'import JSON ignore les clés dangereuses (`__proto__`, `constructor`,
  `prototype`).
