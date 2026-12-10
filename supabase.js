// Client Supabase minimal pour l'application 5/3/1.
// Chargé en module : l'app reste utilisable hors-ligne si ce fichier ou le CDN
// ne répond pas.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cfg = window.APP_CONFIG || {};
const enabled = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
const sb = enabled
  ? createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'implicit',
      },
    })
  : null;

const listeners = new Set();
let currentUser = null;

function randomToken(n) {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return [...bytes].map(b => b.toString(36).padStart(2, '0')).join('').slice(0, n);
}

const Cloud = {
  enabled,
  sb,
  get user() { return currentUser; },

  async init() {
    if (!enabled) return;
    const { data } = await sb.auth.getSession();
    currentUser = data.session?.user || null;
    sb.auth.onAuthStateChange((event, session) => {
      currentUser = session?.user || null;
      listeners.forEach(fn => { try { fn(currentUser, event); } catch (e) { console.warn(e); } });
    });
  },

  onChange(fn) { listeners.add(fn); },

  // Envoie un e-mail avec un code à 6 chiffres (et un lien, utile sur ordinateur).
  // Sur iPhone, le lien ouvrirait Safari et non l'app installée : on entre le code.
  async signIn(email) {
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: location.origin + location.pathname },
    });
    if (error) throw error;
  },

  async verify(email, code) {
    const { data, error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' });
    if (error) throw error;
    currentUser = data.user || data.session?.user || currentUser;
    return currentUser;
  },

  async signOut() {
    await sb.auth.signOut();
    currentUser = null;
  },

  async pull() {
    const { data, error } = await sb.from('athletes').select('client_id, data, updated_at');
    if (error) throw error;
    return data || [];
  },

  async push(profile) {
    if (!currentUser) throw new Error('non connecté');
    const { error } = await sb.from('athletes').upsert({
      owner_id: currentUser.id,
      client_id: profile.id,
      name: profile.name,
      data: profile,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'owner_id,client_id' });
    if (error) throw error;
  },

  async remove(clientId) {
    const { error } = await sb.from('athletes').delete().eq('client_id', clientId);
    if (error) throw error;
  },

  async createShare(profile, includePrivate) {
    if (!currentUser) throw new Error('non connecté');
    const snap = JSON.parse(JSON.stringify(profile));
    if (!includePrivate) {
      delete snap.injuries;
      delete snap.log;
      delete snap.prManual;
      delete snap.amrap;
    }
    const token = randomToken(22);
    const { error } = await sb.from('shares').insert({
      token,
      owner_id: currentUser.id,
      name: profile.name,
      snapshot: snap,
      mode: 'copy',
    });
    if (error) throw error;
    return token;
  },

  async getShared(token) {
    const { data, error } = await sb.rpc('get_shared_program', { p_token: token });
    if (error) throw error;
    return Array.isArray(data) ? data[0] : data;
  },

  async revokeShare(token) {
    const { error } = await sb.from('shares').delete().eq('token', token);
    if (error) throw error;
  },
};

window.Cloud = Cloud;
window.dispatchEvent(new Event('cloud-ready'));
