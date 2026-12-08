// Configuration Supabase.
//
// 1. Crée un projet sur https://supabase.com
// 2. Ouvre « SQL Editor » et exécute le contenu de supabase/schema.sql
// 3. Dans « Project Settings → API », copie l'URL du projet et la clé
//    « anon public » ci-dessous.
// 4. Dans « Authentication → URL Configuration », ajoute l'URL de ton site
//    (ex. https://ton-user.github.io/ton-repo/) dans « Site URL » et
//    « Redirect URLs ».
//
// La clé « anon » est publique par conception : la sécurité repose sur les
// politiques RLS du fichier schema.sql. Ne mets jamais la clé « service_role »
// dans ce fichier.
window.APP_CONFIG = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
};
