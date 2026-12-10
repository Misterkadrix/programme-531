/* Programme 5/3/1 Beginners : l'application.
 * Interface : système de design « 5/3/1 Beginners » (design/bundle.js, window.Programme531).
 * Données : localStorage, même clé et même format que la version 2 (les nouveaux champs s'ajoutent).
 * Règles de calcul : celles de l'Excel « FOR K3 BEGINNERS » (README), appliquées par Programme531.calc. */
(function () {
'use strict';

const React = window.React, ReactDOM = window.ReactDOM, DS = window.Programme531;
const h = React.createElement, Fragment = React.Fragment;
const { useState, useEffect, useRef } = React;
const calc = DS.calc;
const NB = ' ';
const APP_VERSION = '3.2.0';

/* 1RM estimé : charge × reps × 0,0333 + charge, et 1 rep = la charge (feuille PR de l'Excel). */
calc.e1rm = (w, r) => (r <= 1 ? w : w * r * 0.0333 + w);

/* ===================== Programme ===================== */
const LIFTS = ['squat', 'bench', 'deadlift', 'press'];
const MAIN = {
  squat:    { id: 'squat',    name: 'Squat',                      group: 'lower', stress: { genou: 2, hanche: 1, dos: 1, cheville: 1 } },
  bench:    { id: 'bench',    name: 'Développé couché',           group: 'upper', stress: { epaule: 2, coude: 1, poignet: 1 } },
  deadlift: { id: 'deadlift', name: 'Soulevé de terre',           group: 'lower', stress: { dos: 2, hanche: 1, genou: 1 } },
  press:    { id: 'press',    name: 'Développé militaire debout', short: 'Développé militaire', group: 'upper', stress: { epaule: 2, dos: 1, coude: 1, poignet: 1 } },
};
const DAYS = [['squat', 'bench'], ['deadlift', 'press'], ['bench', 'squat']];
const WEEKS = calc.WEEKS;
const ASSIST = ['push', 'pull', 'core'];
const FAM = { push: 'push', pull: 'pull', core: 'jambe' };
const FAM_LABEL = { push: 'Push', pull: 'Pull', core: 'Jambe et gainage' };
const HOLD_EQ = 10;
const REST_DEFAULT = { warmup: 60, work: 180, fsl: 120, assistance: 60 };

/* ===================== Zones de blessure ===================== */
const ZONES = {
  genou:    { label: 'Genou',      lat: true },
  hanche:   { label: 'Hanche',     lat: true, f: true },
  cheville: { label: 'Cheville',   lat: true, f: true },
  dos:      { label: 'Bas du dos', lat: false },
  epaule:   { label: 'Épaule',     lat: true, f: true },
  coude:    { label: 'Coude',      lat: true },
  poignet:  { label: 'Poignet',    lat: true },
  nuque:    { label: 'Nuque',      lat: false },
};
const KW = [
  ['genou',    /\b(genou|genoux|rotule|rotulien\w*|menisque\w*|lca|lcp|croise\w*|patell\w*)\b/],
  ['epaule',   /\b(epaule\w*|coiffe|rotateur\w*|sus.?epineux|supra.?epineux|acromio\w*|clavicule|labrum)\b/],
  ['dos',      /\b(dos|lombaire\w*|lombalgie|lumbago|hernie\w*|discale|sciatique|sciatalgie|reins?|vertebr\w*)\b/],
  ['coude',    /\b(coude\w*|epicondyl\w*|epitrochl\w*|tennis.?elbow|golf.?elbow)\b/],
  ['poignet',  /\b(poignet\w*|carpien|scaphoide)\b/],
  ['hanche',   /\b(hanche\w*|psoas|adducteur\w*|pubalgie|aine|piriforme)\b/],
  ['cheville', /\b(cheville\w*|achille|talon|pied\w*)\b/],
  ['nuque',    /\b(nuque|cou|cervical\w*|torticolis)\b/],
];

/* ===================== Bibliothèque d'exercices =====================
   stress : zone → 2 (risque élevé) | 1 (modéré). r : mouvements principaux remplaçables. */
const EXL = [], EX = {};
function ex(id, name, cat, stress, sets, reps, o = {}) {
  EXL.push({ id, name, cat, stress, sets, reps, unit: o.unit || 'reps', remplace: o.r || null, unilat: !!o.u, gear: o.g || '' });
}
// Push
ex('dips', 'Dips', 'push', { epaule: 2, coude: 1, poignet: 1 }, 4, 10, { g: 'Barres parallèles' });
ex('pushups', 'Pompes', 'push', { epaule: 1, poignet: 1 }, 4, 15, { g: 'Poids du corps' });
ex('db_bench', 'Développé couché haltères', 'push', { epaule: 1, coude: 1 }, 4, 10, { r: ['bench'], g: 'Haltères' });
ex('db_incline', 'Développé incliné haltères', 'push', { epaule: 1, coude: 1 }, 4, 10, { g: 'Haltères' });
ex('seated_db_press', 'Développé épaules haltères assis', 'push', { epaule: 2, coude: 1 }, 3, 10, { r: ['press'], g: 'Haltères' });
ex('triceps_pushdown', 'Extension triceps poulie (pushdown)', 'push', { coude: 1 }, 4, 12, { g: 'Poulie' });
ex('skull', 'Barre au front (skull crusher)', 'push', { coude: 2 }, 3, 12, { g: 'Barre EZ' });
ex('overhead_ext', 'Extension triceps au-dessus de la tête', 'push', { coude: 1, epaule: 1 }, 3, 12, { g: 'Haltère ou poulie' });
ex('close_grip', 'Développé couché prise serrée', 'push', { coude: 2, poignet: 1, epaule: 1 }, 4, 8, { r: ['bench'], g: 'Barre' });
ex('landmine', 'Landmine press', 'push', { epaule: 1 }, 3, 10, { r: ['press'], u: true, g: 'Barre (landmine)' });
ex('arnold', 'Arnold press', 'push', { epaule: 2 }, 3, 10, { g: 'Haltères' });
ex('lateral_raise', 'Élévations latérales', 'push', { epaule: 1 }, 3, 15, { g: 'Haltères' });
ex('cable_fly', 'Écarté poulie / pec deck', 'push', { epaule: 1 }, 3, 12, { g: 'Poulie ou machine' });
ex('diamond_pushup', 'Pompes diamant', 'push', { poignet: 1, coude: 1 }, 3, 12, { g: 'Poids du corps' });
ex('pike_pushup', 'Pompes piquées (pike)', 'push', { epaule: 2, poignet: 1 }, 3, 10, { g: 'Poids du corps' });
ex('machine_chest', 'Presse pectoraux machine', 'push', { epaule: 1 }, 4, 10, { r: ['bench'], g: 'Machine' });
// Pull
ex('chinups', 'Tractions supination (chin-ups)', 'pull', { epaule: 1, coude: 1 }, 5, 5, { g: 'Barre fixe' });
ex('pullups', 'Tractions pronation (pull-ups)', 'pull', { epaule: 1, coude: 1 }, 5, 5, { g: 'Barre fixe' });
ex('inverted_row', 'Rowing inversé', 'pull', {}, 4, 10, { g: 'Barre basse' });
ex('db_row', 'Rowing haltère un bras', 'pull', {}, 4, 10, { u: true, g: 'Haltère' });
ex('machine_row', 'Rowing machine', 'pull', {}, 4, 10, { g: 'Machine' });
ex('bb_row', 'Rowing barre', 'pull', { dos: 2 }, 4, 8, { g: 'Barre' });
ex('face_pull', 'Face pull', 'pull', {}, 3, 15, { g: 'Poulie' });
ex('band_pull_apart', 'Band pull-apart', 'pull', {}, 3, 20, { g: 'Élastique' });
ex('lat_pulldown', 'Tirage vertical (lat pulldown)', 'pull', { epaule: 1 }, 4, 10, { g: 'Poulie' });
ex('curls', 'Curl biceps (barre / haltères)', 'pull', { coude: 1, poignet: 1 }, 3, 12, { g: 'Barre ou haltères' });
ex('seated_cable_row', 'Tirage horizontal poulie', 'pull', {}, 4, 10, { g: 'Poulie' });
ex('chest_supported_row', 'Rowing buste appuyé', 'pull', {}, 4, 10, { g: 'Banc et haltères' });
ex('pendlay', 'Rowing Pendlay', 'pull', { dos: 2 }, 5, 5, { g: 'Barre' });
ex('tbar_row', 'Rowing T-bar', 'pull', { dos: 1 }, 4, 8, { g: 'Barre (T-bar)' });
ex('meadows', 'Rowing Meadows', 'pull', { dos: 1 }, 3, 10, { u: true, g: 'Barre (landmine)' });
ex('kroc', 'Kroc row', 'pull', { dos: 1, poignet: 1 }, 2, 20, { u: true, g: 'Haltère' });
ex('straight_arm', 'Pull-over poulie bras tendus', 'pull', { epaule: 1 }, 3, 12, { g: 'Poulie' });
ex('hammer_curl', 'Curl marteau', 'pull', { coude: 1 }, 3, 12, { g: 'Haltères' });
ex('rear_delt', 'Oiseau (arrière d\'épaule)', 'pull', {}, 3, 15, { g: 'Haltères' });
ex('shrugs', 'Shrugs', 'pull', { nuque: 1 }, 3, 12, { g: 'Barre ou haltères' });
// Jambe unilatérale et gainage
ex('crunch', 'Abdos (crunch / sit-up)', 'core', { nuque: 1, dos: 1 }, 3, 15, { g: 'Poids du corps' });
ex('back_raise', 'Back raise (extension lombaire)', 'core', { dos: 1 }, 3, 12, { g: 'Banc à lombaires' });
ex('reverse_hyper', 'Reverse hyperextension', 'core', { dos: 1 }, 3, 12, { g: 'Machine ou banc' });
ex('lunges', 'Fentes avant', 'core', { genou: 2, hanche: 1, cheville: 1 }, 3, 10, { u: true, g: 'Haltères' });
ex('reverse_lunge', 'Fentes arrière', 'core', { genou: 2, hanche: 1 }, 3, 10, { u: true, g: 'Haltères' });
ex('walking_lunge', 'Fentes marchées', 'core', { genou: 2, hanche: 1, cheville: 1 }, 3, 10, { u: true, g: 'Haltères' });
ex('step_ups', 'Step-ups', 'core', { genou: 2, cheville: 1 }, 3, 10, { u: true, g: 'Box et haltères' });
ex('bulgarian', 'Squat bulgare', 'core', { genou: 2, hanche: 1 }, 3, 8, { u: true, g: 'Banc et haltères' });
ex('kb_snatch', 'Arraché kettlebell', 'core', { epaule: 2, dos: 1, poignet: 1 }, 3, 10, { u: true, g: 'Kettlebell' });
ex('kb_swing', 'Kettlebell swing', 'core', { dos: 1, hanche: 1 }, 3, 15, { g: 'Kettlebell' });
ex('plank', 'Gainage (planche)', 'core', { epaule: 1 }, 3, 30, { unit: 'sec', g: 'Poids du corps' });
ex('side_plank', 'Gainage latéral', 'core', { epaule: 1 }, 3, 30, { unit: 'sec', u: true, g: 'Poids du corps' });
ex('ab_wheel', 'Roue abdominale', 'core', { dos: 1, epaule: 1 }, 3, 10, { g: 'Roue' });
ex('hanging_leg_raise', 'Relevé de jambes suspendu', 'core', { epaule: 1 }, 3, 10, { g: 'Barre fixe' });
ex('pallof', 'Pallof press', 'core', {}, 3, 12, { u: true, g: 'Poulie ou élastique' });
ex('dead_bug', 'Dead bug', 'core', {}, 3, 12, { g: 'Poids du corps' });
ex('bird_dog', 'Bird dog', 'core', {}, 3, 12, { g: 'Poids du corps' });
ex('cable_crunch', 'Crunch poulie', 'core', {}, 3, 15, { g: 'Poulie' });
ex('farmer', 'Farmer walk', 'core', { poignet: 1, dos: 1 }, 3, 30, { unit: 'm', g: 'Haltères' });
ex('suitcase', 'Suitcase carry', 'core', { poignet: 1 }, 3, 30, { unit: 'm', u: true, g: 'Haltère' });
ex('hip_thrust', 'Hip thrust barre', 'core', { hanche: 1 }, 3, 10, { r: ['squat', 'deadlift'], g: 'Barre' });
ex('glute_bridge', 'Pont fessier', 'core', {}, 3, 15, { g: 'Poids du corps' });
ex('rdl', 'Soulevé de terre roumain (RDL)', 'core', { dos: 1, hanche: 1 }, 3, 10, { r: ['squat', 'deadlift'], g: 'Barre' });
ex('sl_rdl', 'RDL unilatéral', 'core', { hanche: 1, cheville: 1 }, 3, 10, { u: true, g: 'Haltère' });
ex('nordic', 'Nordic curl', 'core', { genou: 1 }, 3, 5, { g: 'Poids du corps' });
ex('leg_curl', 'Leg curl machine', 'core', { genou: 1 }, 3, 12, { g: 'Machine' });
ex('copenhagen', 'Gainage Copenhague', 'core', { hanche: 1, genou: 1 }, 3, 20, { unit: 'sec', u: true, g: 'Banc' });
ex('cossack', 'Squat cosaque', 'core', { genou: 2, hanche: 2 }, 3, 8, { u: true, g: 'Poids du corps' });
ex('goblet', 'Goblet squat', 'core', { genou: 2, hanche: 1 }, 3, 10, { g: 'Haltère ou kettlebell' });
ex('sled_push', 'Poussée de traîneau', 'core', { genou: 1, cheville: 1 }, 4, 20, { unit: 'm', g: 'Traîneau' });
ex('calf_raise', 'Mollets debout', 'core', { cheville: 2 }, 3, 15, { g: 'Machine ou haltères' });
ex('pull_through', 'Pull-through poulie', 'core', { hanche: 1 }, 3, 12, { r: ['deadlift'], g: 'Poulie' });
// Variantes des mouvements principaux (séries du 5/3/1 uniquement)
ex('box_squat', 'Box squat', 'variant', { genou: 1, hanche: 1, dos: 1 }, 0, 0, { r: ['squat'], g: 'Barre' });
ex('front_squat', 'Front squat', 'variant', { genou: 2, poignet: 1, dos: 1 }, 0, 0, { r: ['squat'], g: 'Barre' });
ex('safety_bar', 'Squat safety bar', 'variant', { genou: 2, hanche: 1, dos: 1 }, 0, 0, { r: ['squat'], g: 'Safety bar' });
ex('leg_press', 'Presse à cuisses', 'variant', { genou: 2, hanche: 1 }, 0, 0, { r: ['squat'], g: 'Machine' });
ex('belt_squat', 'Belt squat', 'variant', { genou: 2, hanche: 1 }, 0, 0, { r: ['squat'], g: 'Machine' });
ex('trap_bar', 'Trap bar deadlift', 'variant', { dos: 1, genou: 1, hanche: 1 }, 0, 0, { r: ['deadlift'], g: 'Trap bar' });
ex('rack_pull', 'Rack pull', 'variant', { dos: 1, hanche: 1 }, 0, 0, { r: ['deadlift'], g: 'Barre' });
ex('sumo', 'Soulevé de terre sumo', 'variant', { hanche: 2, dos: 1, genou: 1 }, 0, 0, { r: ['deadlift'], g: 'Barre' });
ex('floor_press', 'Floor press', 'variant', { epaule: 1, coude: 1, poignet: 1 }, 0, 0, { r: ['bench'], g: 'Barre' });
ex('incline_bench', 'Développé incliné barre', 'variant', { epaule: 2, coude: 1 }, 0, 0, { r: ['bench', 'press'], g: 'Barre' });
ex('push_press', 'Push press', 'variant', { epaule: 2, dos: 1, genou: 1 }, 0, 0, { r: ['press'], g: 'Barre' });
EXL.forEach(e => { EX[e.id] = e; });

// Remplissage automatique : [exercice principal, exercice secondaire] par famille
const AUTO = {
  push: [['dips', 'pushups', 'db_bench', 'db_incline', 'machine_chest', 'landmine', 'close_grip'],
         ['triceps_pushdown', 'overhead_ext', 'lateral_raise', 'diamond_pushup', 'skull', 'cable_fly']],
  pull: [['chinups', 'inverted_row', 'db_row', 'lat_pulldown', 'seated_cable_row', 'chest_supported_row', 'pullups'],
         ['face_pull', 'curls', 'band_pull_apart', 'hammer_curl', 'rear_delt']],
  core: [['bulgarian', 'kb_swing', 'lunges', 'back_raise', 'step_ups', 'sl_rdl', 'hip_thrust', 'reverse_hyper', 'glute_bridge'],
         ['ab_wheel', 'hanging_leg_raise', 'plank', 'pallof', 'dead_bug', 'cable_crunch', 'side_plank', 'bird_dog']],
};

/* ===================== Utilitaires ===================== */
const cx = (...a) => a.filter(Boolean).join(' ');
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fix = n => Math.round(n * 1000) / 1000;
const posNum = v => { const n = parseFloat(String(v).replace(',', '.')); return n > 0 ? n : null; };
const safeKey = k => typeof k === 'string' && k.length > 0 && !['__proto__', 'constructor', 'prototype'].includes(k);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const dateShort = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const dateLong = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const fmt = calc.fmt, kg = calc.kg;
const unitWord = e => (e.unit === 'sec' ? 's' : e.unit === 'm' ? 'm' : '');
const itemTotal = it => (EX[it.ex].unit === 'reps' ? it.sets * it.reps : it.sets * HOLD_EQ);
const plural = (n, one, many) => n + ' ' + (n > 1 ? many : one);

/* ===================== État ===================== */
const KEY = 'programme531.v1';
const emptyDay = () => ({ push: [], pull: [], core: [] });
const emptyLift = () => ({ w: [false, false, false], k: [false, false, false], f: [false, false, false, false, false], reps: null });
function newProfile(name) {
  return {
    id: uid(), name,
    updatedAt: new Date().toISOString(),
    rm: { squat: null, bench: null, deadlift: null, press: null },
    bonus: { squat: 0, bench: 0, deadlift: 0, press: 0 },
    inc: { lower: 5, upper: 2.5 }, rounding: 2.5,
    cycle: 1, week: 1, day: 0, deload: true,
    injuries: [], subs: {}, varRm: {},
    days: [emptyDay(), emptyDay(), emptyDay()],
    amrap: {}, log: [], prManual: {},
    sessions: {}, rest: { ...REST_DEFAULT },
  };
}
const bools = (a, n) => Array.from({ length: n }, (_, i) => !!(Array.isArray(a) && a[i]));
function normProfile(p) {
  const q = newProfile(String(p.name || 'Athlète').slice(0, 60));
  if (p.id && safeKey(String(p.id))) q.id = String(p.id);
  q.updatedAt = String(p.updatedAt || new Date().toISOString());
  for (const l of LIFTS) { q.rm[l] = posNum(p.rm?.[l]); q.bonus[l] = Number(p.bonus?.[l]) || 0; }
  q.inc.lower = [2.5, 5].includes(Number(p.inc?.lower)) ? Number(p.inc.lower) : 5;
  q.inc.upper = [1.25, 2.5].includes(Number(p.inc?.upper)) ? Number(p.inc.upper) : 2.5;
  q.rounding = calc.ROUNDING.includes(Number(p.rounding)) ? Number(p.rounding) : 2.5;
  q.cycle = Math.max(1, parseInt(p.cycle) || 1);
  q.week = [1, 2, 3, 4].includes(+p.week) ? +p.week : 1;
  q.day = [0, 1, 2].includes(+p.day) ? +p.day : 0;
  q.deload = p.deload !== false;
  q.injuries = (Array.isArray(p.injuries) ? p.injuries : []).filter(i => i && ZONES[i.zone]).map(i => ({
    id: String(i.id || uid()), zone: i.zone,
    side: ZONES[i.zone].lat && (i.side === 'G' || i.side === 'D') ? i.side : '',
    sev: i.sev === 'legere' ? 'legere' : 'serieuse',
  }));
  for (const l of LIFTS) {
    const s = p.subs?.[l];
    if (s?.ex === 'skip') q.subs[l] = { ex: 'skip' };
    else if (s && EX[s.ex]?.remplace?.includes(l)) q.subs[l] = { ex: s.ex, bonus: Number(s.bonus) || 0 };
  }
  for (const [k, v] of Object.entries(p.varRm || {})) if (EX[k] && posNum(v)) q.varRm[k] = posNum(v);
  q.days = [0, 1, 2].map(i => {
    const d = (p.days || [])[i] || {}, o = {};
    for (const c of ASSIST) {
      o[c] = (Array.isArray(d[c]) ? d[c] : []).filter(it => it && EX[it.ex]?.cat === c).map(it => ({
        uid: String(it.uid || uid()), ex: it.ex,
        sets: clamp(parseInt(it.sets) || EX[it.ex].sets, 1, 10),
        reps: clamp(parseInt(it.reps) || EX[it.ex].reps, 1, 300),
        ss: typeof it.ss === 'string' && /^[A-H]$/.test(it.ss) ? it.ss : null,
      }));
    }
    return o;
  });
  for (const [k, v] of Object.entries(p.amrap || {})) if (parseInt(v) > 0) q.amrap[k] = parseInt(v);
  q.log = (Array.isArray(p.log) ? p.log : []).filter(e => e && e.key && posNum(e.w) && parseInt(e.r) > 0).map(e => ({
    key: String(e.key), date: String(e.date || today()).slice(0, 10),
    cycle: parseInt(e.cycle) || 1, week: [1, 2, 3, 4].includes(+e.week) ? +e.week : 1, day: clamp(parseInt(e.day) || 0, 0, 2),
    lift: String(e.lift), name: String(e.name || e.lift), w: posNum(e.w), r: parseInt(e.r),
  }));
  for (const [k, rows] of Object.entries(p.prManual || {})) {
    const o = {};
    for (const [r, w] of Object.entries(rows || {})) if (posNum(w) && +r >= 1 && +r <= 15) o[+r] = posNum(w);
    if (Object.keys(o).length && safeKey(k)) q.prManual[k] = o;
  }
  for (const [k, s] of Object.entries(p.sessions || {})) {
    if (!/^\d+-[1-4]-[0-2]$/.test(k) || !s || typeof s !== 'object') continue;
    const o = { lifts: {}, assist: {} };
    for (const l of LIFTS) {
      const x = s.lifts?.[l];
      if (x) o.lifts[l] = { w: bools(x.w, 3), k: bools(x.k, 3), f: bools(x.f, 5), reps: parseInt(x.reps) >= 0 ? parseInt(x.reps) : null };
    }
    for (const [u, a] of Object.entries(s.assist || {})) if (safeKey(u)) o.assist[u] = bools(a, 10);
    if (s.finished) o.finished = true;
    q.sessions[k] = o;
  }
  for (const r of Object.keys(REST_DEFAULT)) {
    const v = parseInt(p.rest?.[r]);
    q.rest[r] = v >= 15 && v <= 600 ? v : REST_DEFAULT[r];
  }
  q.days.forEach(cleanSs);
  return q;
}
function initState() {
  const p = newProfile('Athlète 1');
  return { activeId: p.id, theme: 'dark', profiles: { [p.id]: p } };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s || !s.profiles) return null;
    const profiles = {};
    for (const [id, p] of Object.entries(s.profiles)) if (safeKey(id)) profiles[id] = normProfile({ ...p, id });
    const ids = Object.keys(profiles);
    if (!ids.length) return null;
    const theme = ['dark', 'light', 'auto'].includes(s.theme) ? s.theme : 'dark';
    let sync = null;
    if (s.sync && typeof s.sync.user === 'string' && s.sync.at && typeof s.sync.at === 'object') {
      sync = { user: s.sync.user, at: {} };
      for (const [k, v] of Object.entries(s.sync.at)) if (safeKey(k) && typeof v === 'string') sync.at[k] = v;
    }
    return { activeId: profiles[s.activeId] ? s.activeId : ids[0], theme, profiles, sync };
  } catch (e) { return null; }
}
let state = load() || initState();
const cur = () => state.profiles[state.activeId];
function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* stockage indisponible */ } }

const listeners = new Set();
function commit() {
  const p = cur();
  if (p) p.updatedAt = new Date().toISOString();
  saveLocal();
  scheduleCloudPush();
  listeners.forEach(fn => fn());
}
function refresh() { listeners.forEach(fn => fn()); }
function useStore() {
  const s = useState(0);
  useEffect(() => {
    const f = () => s[1](n => n + 1);
    listeners.add(f);
    return () => listeners.delete(f);
  }, []);
}

/* ===================== Blessures ===================== */
function injLabel(i) {
  const z = ZONES[i.zone];
  if (!z.lat || !i.side) return z.label;
  return z.label + (i.side === 'G' ? ' gauche' : z.f ? ' droite' : ' droit');
}
function lvlFor(stress, inj) {
  let s = stress[inj.zone] || 0;
  if (inj.sev === 'legere') s = s === 2 ? 1 : 0;
  return s;
}
function risk(stress, p = cur()) {
  let lvl = 0; const why = [];
  for (const inj of p.injuries) {
    const s = lvlFor(stress, inj);
    if (s) { why.push([s, injLabel(inj)]); lvl = Math.max(lvl, s); }
  }
  return { lvl, why: why.filter(w => w[0] === lvl).map(w => w[1]) };
}
function riskStatus(r) {
  if (!r.lvl) return undefined;
  return { kind: r.lvl === 2 ? 'interdit' : 'prudence', text: (r.lvl === 2 ? 'Interdit' : 'Prudence') + ' · ' + r.why.join(', ') };
}
function parseInjuries(text) {
  const segs = norm(text).split(/[,;\n+/&.]|\s(?:et|ainsi que|puis|avec|plus)\s/);
  const out = [];
  const push = it => { if (!out.some(o => o.zone === it.zone && o.side === it.side)) out.push(it); };
  let last = null;
  for (const seg of segs) {
    const side = /\b(gauche|gche)\b/.test(seg) ? 'G' : /\b(droit|droite|dte)\b/.test(seg) ? 'D' : '';
    const sev = /\b(leger|legere|legerement|petite?|gene|genant|un peu|faible)\b/.test(seg) ? 'legere' : 'serieuse';
    const zones = KW.filter(([, re]) => re.test(seg)).map(([z]) => z);
    if (zones.length) {
      for (const z of zones) { last = { zone: z, side: ZONES[z].lat ? side : '', sev }; push(last); }
    } else if (last && side && ZONES[last.zone].lat) {
      push({ zone: last.zone, side, sev: sev === 'legere' ? 'legere' : last.sev });
    }
  }
  return out;
}
function addInjuries(found) {
  const p = cur();
  for (const f of found) {
    const same = p.injuries.find(i => i.zone === f.zone && i.side === f.side);
    if (same) same.sev = f.sev;
    else p.injuries.push({ id: uid(), ...f });
  }
  commit();
  const blocked = LIFTS.map(l => slotInfo(l)).filter(s => s.kind !== 'skip' && risk(s.stress).lvl === 2).map(s => s.name);
  const nEx = EXL.filter(e => e.cat !== 'variant' && risk(e.stress).lvl === 2).length;
  UI.toast(found.map(injLabel).join(', ') + ' : ' + (blocked.length ? blocked.join(', ') + (blocked.length > 1 ? ' interdits, ' : ' interdit, ') : '') + plural(nEx, 'exercice interdit', 'exercices interdits'));
}

/* ===================== Calculs 5/3/1 ===================== */
function slotInfo(lift, p = cur()) {
  const sub = p.subs[lift];
  if (sub?.ex === 'skip') return { kind: 'skip', lift, key: lift, name: MAIN[lift].name, stress: {} };
  if (sub && EX[sub.ex]) {
    const e = EX[sub.ex];
    return { kind: 'var', lift, key: e.id, name: e.name, stress: e.stress, rm: p.varRm[e.id] ?? null, bonus: sub.bonus || 0, gear: e.gear };
  }
  return { kind: 'main', lift, key: lift, name: MAIN[lift].name, stress: MAIN[lift].stress, rm: p.rm[lift], bonus: p.bonus[lift] || 0, gear: 'Barre' };
}
/* Noms courts pour les listes : « RDL » pour « Soulevé de terre roumain (RDL) ».
   Une variante prend la place du mouvement qu'elle remplace partout (cycle, records, réglages). */
const shortName = s => (s.kind === 'var' ? (s.name.match(/\(([^)]+)\)\s*$/)?.[1] || s.name) : MAIN[s.lift].short || MAIN[s.lift].name);
const lowerFirst = x => (/^[A-ZÀ-Ý][a-zà-ÿ]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x);
const andList = names => names.map((x, i) => (i ? lowerFirst(x) : x)).join(' et ');
function dayMoves(d, p = cur()) {
  const n = DAYS[d].map(l => slotInfo(l, p)).filter(s => s.kind !== 'skip').map(shortName);
  return n.length ? n.join(' · ') : 'Aucun mouvement principal';
}
function groupLabel(g, p = cur()) {
  const lifts = LIFTS.filter(l => MAIN[l].group === g);
  const n = lifts.map(l => slotInfo(l, p)).filter(s => s.kind !== 'skip').map(shortName);
  return andList(n.length ? n : lifts.map(l => MAIN[l].short || MAIN[l].name));
}
const tmOf = (s, p = cur()) => (s.rm > 0 ? fix(calc.tm(s.rm, p.rounding) + (s.bonus || 0)) : null);
const incFor = (lift, p = cur()) => (MAIN[lift].group === 'lower' ? p.inc.lower : p.inc.upper);
const planFor = (tm, week, p = cur()) => calc.session(tm, week, p.rounding);
const amrapKey = (p, d, lift) => p.cycle + '-' + p.week + '-' + d + '-' + lift;
const sessKey = (p, w, d) => p.cycle + '-' + w + '-' + d;
const BARBELL = new Set(['main', 'rdl', 'hip_thrust', 'box_squat', 'front_squat', 'rack_pull', 'sumo', 'floor_press', 'incline_bench', 'push_press', 'close_grip']);
const usesBar = s => s.kind === 'main' || BARBELL.has(s.key);

function variantsFor(lift, p = cur()) {
  return EXL.filter(e => e.remplace?.includes(lift)).map(e => ({ e, r: risk(e.stress, p) }));
}
function setSub(lift, exId) {
  const p = cur(), e = EX[exId];
  if (!e?.remplace?.includes(lift)) return;
  const r = risk(e.stress);
  if (r.lvl === 2) { UI.toast(e.name + ' est interdit : ' + r.why.join(', ')); return; }
  const prev = p.subs[lift];
  p.subs[lift] = { ex: exId, bonus: prev?.ex === exId ? prev.bonus || 0 : 0 };
  commit();
  UI.toast(e.name + ' remplace le ' + MAIN[lift].name.toLowerCase() + (p.varRm[exId] ? '' : ' : entre son 1RM dans Réglages'));
}
function playable(s) { return s.kind !== 'skip' && risk(s.stress).lvl < 2 && tmOf(s); }
function liftCounts(plan, st) {
  const total = plan.warmup.length + plan.work.length + (plan.fsl ? 5 : 0);
  const done = st.w.slice(0, plan.warmup.length).filter(Boolean).length + st.k.filter(Boolean).length + (plan.fsl ? st.f.filter(Boolean).length : 0);
  return { done, total };
}
function sessionProgress(p, w, d) {
  const sess = p.sessions[sessKey(p, w, d)];
  let done = 0, total = 0, n = 0;
  for (const l of DAYS[d]) {
    const s = slotInfo(l, p);
    if (!playable(s)) continue;
    n++;
    const c = liftCounts(planFor(tmOf(s, p), w, p), sess?.lifts[l] || emptyLift());
    done += c.done; total += c.total;
  }
  return { done, total, n, finished: !!sess?.finished || (n > 0 && done === total) };
}

/* ===================== Records ===================== */
const nameOf = k => (MAIN[k] ? MAIN[k].name : EX[k] ? EX[k].name : k);
function bestFor(p, k, r) {
  let w = p.prManual[k]?.[r] || 0, date = null, manual = !!w;
  for (const e of p.log) if (e.lift === k && e.r === r && e.w > w) { w = e.w; date = e.date; manual = false; }
  return { w, date, manual };
}
function recordRows(p, k) {
  const rows = [];
  for (let r = 1; r <= 15; r++) {
    const b = bestFor(p, k, r);
    if (b.w) rows.push({ reps: r, load: b.w, date: b.date ? dateShort(b.date) : 'à la main' });
  }
  for (const e of p.log) if (e.lift === k && e.r > 15) rows.push({ reps: e.r, load: e.w, date: dateShort(e.date) });
  return rows;
}
function bestE1rm(p, k, exceptKey) {
  let b = null;
  for (const [r, w] of Object.entries(p.prManual[k] || {})) { const e = calc.e1rm(w, +r); if (b == null || e > b) b = e; }
  for (const x of p.log) if (x.lift === k && x.key !== exceptKey) { const e = calc.e1rm(x.w, x.r); if (b == null || e > b) b = e; }
  return b == null ? undefined : b;
}
function recordKeys(p) {
  const keys = [];
  const add = k => { if (k && !keys.includes(k) && (MAIN[k] || EX[k])) keys.push(k); };
  LIFTS.forEach(l => { const s = slotInfo(l, p); if (s.kind !== 'skip') add(s.key); });
  LIFTS.forEach(l => { if (p.log.some(e => e.lift === l) || p.prManual[l]) add(l); });
  p.log.forEach(e => add(e.lift));
  Object.keys(p.prManual).forEach(add);
  return keys;
}
function logMaxSet(p, d, lift, checked, quiet) {
  const s = slotInfo(lift, p), tm = tmOf(s, p);
  if (!tm) return;
  const plan = planFor(tm, p.week, p), top = plan.work[2];
  if (!top || !top.max) return;
  const k = amrapKey(p, d, lift);
  const st = p.sessions[sessKey(p, p.week, d)]?.lifts[lift];
  p.log = p.log.filter(x => x.key !== k);
  delete p.amrap[k];
  if (!checked) return;
  const r = st && st.reps != null ? st.reps : top.reps;
  if (!(r > 0)) return;
  const prev = bestFor(p, s.key, r).w;
  p.amrap[k] = r;
  p.log.push({ key: k, date: today(), cycle: p.cycle, week: p.week, day: d, lift: s.key, name: s.name, w: top.load, r });
  if (!quiet && top.load > prev) UI.toast('Nouveau record : ' + s.name + ', ' + calc.setText(top.load, r));
}

/* ===================== Supersets ===================== */
const SS_LETTERS = 'ABCDEFGH';
function ssGroups(day) {
  const map = new Map();
  for (const c of ASSIST) for (const it of day[c]) {
    if (!it.ss) continue;
    if (!map.has(it.ss)) map.set(it.ss, []);
    map.get(it.ss).push({ ...it, cat: c });
  }
  return [...map.entries()].filter(([, items]) => items.length > 1).sort((a, b) => a[0].localeCompare(b[0]));
}
function nextSs(day) {
  const used = new Set();
  for (const c of ASSIST) for (const it of day[c]) if (it.ss) used.add(it.ss);
  for (const l of SS_LETTERS) if (!used.has(l)) return l;
  return null;
}
function findItem(day, id) {
  for (const c of ASSIST) { const it = day[c].find(x => x.uid === id); if (it) return { it, cat: c }; }
  return null;
}
function linkItems(day, a, b) {
  const x = findItem(day, a), y = findItem(day, b);
  if (!x || !y || x.it === y.it) return false;
  const ss = x.it.ss || y.it.ss || nextSs(day);
  if (!ss) return false;
  x.it.ss = ss; y.it.ss = ss;
  return true;
}
function unlinkGroup(day, ss) { for (const c of ASSIST) for (const it of day[c]) if (it.ss === ss) it.ss = null; }
function cleanSs(day) {
  const counts = {};
  for (const c of ASSIST) for (const it of day[c]) if (it.ss) counts[it.ss] = (counts[it.ss] || 0) + 1;
  for (const c of ASSIST) for (const it of day[c]) if (it.ss && counts[it.ss] < 2) it.ss = null;
}
function equipOf(e) {
  const n = norm(e.name);
  if (/(barre|barbell|squat|deadlift|bench|presse a cuisses|leg press)/.test(n)) return 'bar';
  if (/(haltere|kettlebell|goblet|trap bar|db )/.test(n)) return 'db';
  if (/(poulie|cable|pushdown|pulldown|face pull|tirage)/.test(n)) return 'cable';
  if (/(machine|pec deck|leg curl|presse)/.test(n)) return 'machine';
  if (/(pompe|traction|dips|planche|gainage|abdos|crunch|dead bug|bird dog|nordic|hip thrust|pont)/.test(n)) return 'body';
  return 'other';
}
function pairScore(a, b) {
  const ea = EX[a.ex], eb = EX[b.ex];
  if (!ea || !eb) return -Infinity;
  if (risk(ea.stress).lvl === 2 || risk(eb.stress).lvl === 2) return -Infinity;
  let s = 0;
  if ((ea.cat === 'push' && eb.cat === 'pull') || (ea.cat === 'pull' && eb.cat === 'push')) s += 3;
  if ((ea.cat === 'core') !== (eb.cat === 'core')) s += 2;
  if (equipOf(ea) !== equipOf(eb)) s += 2;
  if (Math.abs(ea.reps - eb.reps) <= 5) s += 1;
  if (ea.cat === eb.cat && ea.cat !== 'core') s -= 2;
  const za = Object.keys(ea.stress).filter(z => ea.stress[z] >= 1);
  const zb = Object.keys(eb.stress).filter(z => eb.stress[z] >= 1);
  if (za.some(z => zb.includes(z))) s -= 5;
  const heavy = e => /(squat|deadlift|bench|press|row|traction|dips)/.test(norm(e.name)) && e.sets >= 4;
  if (heavy(ea) && heavy(eb)) s -= 3;
  return s;
}
function suggestSupersets(day, onlyFree) {
  const items = [];
  for (const c of ASSIST) for (const it of day[c]) if (!onlyFree || !it.ss) items.push({ ...it, cat: c });
  const cand = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const s = pairScore(items[i], items[j]);
    if (s > 0) cand.push({ a: items[i], b: items[j], s });
  }
  cand.sort((x, y) => y.s - x.s);
  const used = new Set(), out = [];
  for (const c of cand) {
    if (used.has(c.a.uid) || used.has(c.b.uid)) continue;
    used.add(c.a.uid); used.add(c.b.uid);
    out.push(c);
  }
  return out;
}

/* ===================== Assistance ===================== */
function addItem(d, e) {
  const list = cur().days[d][e.cat];
  if (list.some(i => i.ex === e.id)) { UI.toast(e.name + ' est déjà au jour ' + (d + 1)); return null; }
  const it = { uid: uid(), ex: e.id, sets: e.sets, reps: e.reps, ss: null };
  list.push(it);
  commit();
  const r = risk(e.stress), n = list.length;
  if (r.lvl === 1) UI.toast('Prudence pour ' + e.name + ' : ' + r.why.join(', '));
  else if (n > 2) UI.toast(n + ' exercices ' + FAM_LABEL[e.cat] + ' au jour ' + (d + 1) + ' : 1 ou 2 suffisent');
  return it;
}
function pickFrom(list, offset, taken) {
  for (const maxLvl of [0, 1]) {
    for (let i = 0; i < list.length; i++) {
      const id = list[(offset + i) % list.length];
      if (!taken.has(id) && EX[id] && risk(EX[id].stress).lvl <= maxLvl) return id;
    }
  }
  return null;
}
function autofillDay(d) {
  const day = cur().days[d];
  for (const cat of ASSIST) {
    const taken = new Set(), picks = [];
    for (const list of AUTO[cat]) {
      const id = pickFrom(list, d * 2, taken);
      if (id) { taken.add(id); picks.push(id); }
    }
    day[cat] = picks.map(id => {
      const e = EX[id], per = e.unit === 'reps' ? e.reps : HOLD_EQ;
      return { uid: uid(), ex: id, sets: clamp(Math.round(75 / picks.length / per), 2, 6), reps: e.reps, ss: null };
    });
  }
}
const dayHasItems = d => ASSIST.some(c => cur().days[d][c].length);

/* ===================== Interface : outils communs ===================== */
const UI = {
  toast: () => {}, ask: () => Promise.resolve(false), prompt: () => Promise.resolve(null), open: () => {}, close: () => {}, tab: () => {},
};
let TIMER = null;
function startRest(kind, next, nextLoad) {
  if (!TIMER) return;
  const p = cur();
  TIMER.start(p.rest[kind] || REST_DEFAULT[kind], next || null, nextLoad == null ? null : nextLoad);
}

function Sheet(props) {
  return h(DS.BottomSheet, { title: props.title, subtitle: props.subtitle, onClose: props.onClose || UI.close, footer: props.footer }, props.children);
}
function Field(props) {
  return h('div', { className: cx('p5-field', props.row && 'p5-field--row') },
    h(props.htmlFor ? 'label' : 'span', { className: 'p5-field__label', htmlFor: props.htmlFor }, props.label), props.children);
}
function Select(props) {
  return h('div', { className: 'p5-select' },
    h('select', { id: props.id, value: props.value, onChange: e => props.onChange(e.target.value), 'aria-label': props.label },
      props.options.map(o => h('option', { key: o.value, value: o.value, disabled: o.disabled }, o.label))),
    h(DS.Icon, { name: 'chevron-down', size: 20 }));
}
function Section(props) {
  return h('section', { className: cx('p5-sec', props.className), 'aria-label': props.title },
    h('h2', { className: 'p5-sec__title' }, props.title),
    props.desc && h('p', { className: 'p5-sec__desc' }, props.desc),
    props.children);
}

/* Champ 1RM : vide accepté, la charge de base suit en direct. */
function OrmField(props) {
  const id = React.useId();
  const [text, setText] = useState(props.value ? fmt(props.value) : '');
  const focus = useRef(false);
  useEffect(() => { if (!focus.current) setText(props.value ? fmt(props.value) : ''); }, [props.value]);
  /* Sur une carte de séance, la valeur n'est enregistrée qu'à la fin de la saisie :
     sinon la carte change dès le 2e chiffre et « 130 » deviendrait « 13 ». */
  const send = raw => {
    const n = posNum(String(raw).replace(/\s/g, ''));
    if (n) props.onChange(n); else if (!String(raw).trim()) props.onChange(null);
  };
  function change(e) {
    setText(e.target.value);
    if (!props.onDone) send(e.target.value);
  }
  return h('div', { className: 'p5-orm' },
    h('label', { className: 'p5-orm__name', htmlFor: id }, props.name, props.sub && h('span', { className: 'p5-orm__sub' }, props.sub)),
    h('div', { className: 'p5-orm__ctrl' },
      h('input', { id, className: 'p5-input p5-input--num', inputMode: 'decimal', autoComplete: 'off', placeholder: '—', value: text, onChange: change,
        onFocus: () => { focus.current = true; },
        onBlur: e => { focus.current = false; if (props.onDone) send(e.target.value); else setText(props.value ? fmt(props.value) : ''); },
        onKeyDown: e => { if (e.key === 'Enter') e.target.blur(); },
        enterKeyHint: 'done', 'aria-describedby': id + '-tm' }),
      h('span', { className: 'p5-orm__unit' }, 'kg 1RM')),
    h('div', { className: 'p5-orm__tm', id: id + '-tm' },
      h('span', { className: 'p5-orm__tmlbl' }, 'Charge de base'),
      h('span', { className: 'p5-orm__tmval' }, h('span', { className: 'chiffre' }, props.tm ? fmt(props.tm) : '—'), h('span', { className: 'p5-unit' }, NB + 'kg'))),
    props.children);
}

/* ===================== Séance ===================== */
function Mouvement(props) {
  const { slot, tm, week, st, active } = props;
  const p = cur();
  const plan = planFor(tm, week, p);
  const [openWarm, setOpenWarm] = useState(false);
  const flat = [];
  plan.warmup.forEach((s, i) => flat.push({ g: 'w', i, done: !!st.w[i] }));
  plan.work.forEach((s, i) => flat.push({ g: 'k', i, done: !!st.k[i] }));
  if (plan.fsl) for (let j = 0; j < 5; j++) flat.push({ g: 'f', i: j, done: !!st.f[j] });
  const open = flat.find(x => !x.done);
  const isCur = (g, i) => !!(active && open && open.g === g && open.i === i);
  const warmDone = plan.warmup.length > 0 && plan.warmup.every((_, i) => st.w[i]);
  const count = (a, n) => a.slice(0, n).filter(Boolean).length + ' / ' + n;
  const top = plan.work[2];
  const maxReps = st.reps != null ? st.reps : top.reps;
  const r = risk(slot.stress);
  return h('article', { className: cx('p5-move', active && 'is-active', !usesBar(slot) && 'app-noplates'), 'aria-label': slot.name },
    h('header', { className: 'p5-move__head' },
      h('div', { className: 'p5-move__titles' },
        h('h2', { className: 'mouvement p5-move__name' }, slot.name),
        h('div', { className: 'p5-move__meta' }, (slot.gear || 'Barre') + ' · TM ' + kg(tm) + (slot.rm ? ' · 1RM ' + kg(slot.rm) : ''))),
      r.lvl === 1 && h(DS.StatusTag, { kind: 'prudence' }, 'Prudence · ' + r.why.join(', '))),
    slot.kind === 'var' && h('p', { className: 'p5-move__variant' }, h(DS.Icon, { name: 'swap', size: 18 }), 'Remplace le ' + MAIN[slot.lift].name.toLowerCase()),
    r.lvl === 1 && h('p', { className: 'p5-note app-move__note' }, h(DS.Icon, { name: 'caution', size: 18 }), 'Charge maîtrisée, amplitude sans douleur.'),
    plan.warmup.length > 0 && h('section', { className: 'p5-move__group' },
      h('h3', { className: 'p5-group etiquette' }, h('span', null, 'Échauffement'), h('span', { className: 'p5-group__count' }, count(st.w, 3))),
      warmDone && !openWarm
        ? h('button', { type: 'button', className: 'p5-collapsed', 'aria-expanded': false, onClick: () => setOpenWarm(true) },
            h(DS.Icon, { name: 'check', size: 20, strokeWidth: 2.5 }),
            h('span', { className: 'p5-collapsed__loads' }, plan.warmup.map(s => fmt(s.load)).join(' · ') + NB + 'kg'),
            h('span', { className: 'p5-collapsed__more' }, 'Afficher'))
        : plan.warmup.map((s, i) => h(DS.SetRow, { key: 'w' + i, label: 'Échauffement ' + (i + 1), percent: s.pct, load: s.load, reps: s.reps,
            checked: !!st.w[i], current: isCur('w', i), onCheck: v => props.onToggle('w', i, v) }))),
    h('section', { className: 'p5-move__group' },
      h('h3', { className: 'p5-group etiquette' }, h('span', null, plan.deload ? 'Décharge' : 'Travail'), h('span', { className: 'p5-group__count' }, count(st.k, 3))),
      plan.work.map((s, i) => {
        const showMax = s.max && (isCur('k', i) || st.k[i]);
        return h(DS.SetRow, { key: 'k' + i, kind: s.max ? 'max' : 'work', label: s.max ? 'Série max' : 'Série ' + (i + 1), percent: s.pct, load: s.load, reps: s.reps, plus: s.max,
          checked: !!st.k[i], current: isCur('k', i), onCheck: v => props.onToggle('k', i, v) },
          showMax ? h(DS.MaxSetInput, { load: s.load, target: s.reps, reps: maxReps, onReps: props.onReps, best: props.best, saved: !!st.k[i] }) : null);
      })),
    plan.fsl && h('section', { className: 'p5-move__group' },
      h(DS.FslRow, { load: plan.fsl.load, percent: plan.fsl.pct, done: st.f, active: !!(active && open && open.g === 'f'), onToggle: i => props.onToggle('f', i, !st.f[i]) })),
    slot.kind === 'var' && h('div', { className: 'app-move__foot' },
      h(DS.Button, { variant: 'ghost', size: 'sm', icon: 'swap', onClick: () => { delete cur().subs[slot.lift]; commit(); } }, 'Revenir au ' + MAIN[slot.lift].name.toLowerCase())));
}

/* Carte d'un mouvement qu'on ne peut pas faire tel quel : retiré, interdit ou sans 1RM. */
function MouvementBloque(props) {
  const { slot } = props;
  const p = cur();
  const main = MAIN[slot.lift];
  const head = (tag) => h('header', { className: 'p5-move__head' },
    h('div', { className: 'p5-move__titles' },
      h('h2', { className: 'mouvement p5-move__name' }, slot.name),
      h('div', { className: 'p5-move__meta' }, slot.kind === 'var' ? 'Remplace le ' + main.name.toLowerCase() : 'Mouvement principal')),
    tag);
  const variants = variantsFor(slot.lift).filter(v => v.e.id !== slot.key && v.r.lvl < 2);
  const choices = h('div', { className: 'app-choices' },
    variants.slice(0, 5).map(v => h(DS.Button, { key: v.e.id, size: 'sm', icon: v.r.lvl ? 'caution' : 'swap', onClick: () => setSub(slot.lift, v.e.id) }, v.e.name)),
    slot.kind !== 'skip' && h(DS.Button, { size: 'sm', variant: 'ghost', onClick: () => { p.subs[slot.lift] = { ex: 'skip' }; commit(); UI.toast(main.name + ' retiré du programme'); } }, 'Retirer ce mouvement'));
  if (slot.kind === 'skip') {
    return h('article', { className: 'p5-move app-move--off', 'aria-label': slot.name },
      head(h(DS.StatusTag, { kind: 'neutre' }, 'Retiré')),
      h('p', { className: 'p5-note app-move__note' }, 'Retiré du programme. Tu peux le remettre ou choisir une variante.'),
      h('div', { className: 'app-choices' }, h(DS.Button, { size: 'sm', variant: 'primary', onClick: () => { delete p.subs[slot.lift]; commit(); } }, 'Remettre le ' + main.name.toLowerCase())),
      choices);
  }
  const r = risk(slot.stress);
  if (r.lvl === 2) {
    return h('article', { className: 'p5-move app-move--off', 'aria-label': slot.name },
      head(h(DS.StatusTag, { kind: 'interdit' }, 'Interdit · ' + r.why.join(', '))),
      h('p', { className: 'p5-note app-move__note' }, 'Choisis une variante sans risque pour cette blessure, ou retire le mouvement.'),
      choices,
      slot.kind === 'var' && h('div', { className: 'app-move__foot' },
        h(DS.Button, { variant: 'ghost', size: 'sm', icon: 'swap', onClick: () => { delete p.subs[slot.lift]; commit(); } }, 'Revenir au ' + main.name.toLowerCase())));
  }
  // 1RM manquant
  return h('article', { className: 'p5-move', 'aria-label': slot.name },
    head(null),
    h('p', { className: 'p5-note app-move__note' }, 'Entre ton 1RM : toutes les charges en découlent.'),
    h(OrmField, { name: '1RM', value: slot.rm, tm: null, onDone: true, onChange: v => {
      if (v && fix(calc.tm(v, cur().rounding)) <= 0) { UI.toast('1RM trop faible pour calculer les charges'); return; }
      if (slot.kind === 'var') cur().varRm[slot.key] = v; else cur().rm[slot.lift] = v; commit();
    } }));
}

function nextSetText(plan, st) {
  const l = [];
  plan.warmup.forEach((s, i) => l.push({ done: st.w[i], load: s.load, reps: s.reps }));
  plan.work.forEach((s, i) => l.push({ done: st.k[i], load: s.load, reps: s.reps, plus: s.max }));
  if (plan.fsl) for (let j = 0; j < 5; j++) l.push({ done: st.f[j], load: plan.fsl.load, reps: 5 });
  const n = l.find(x => !x.done);
  return n ? { text: calc.setText(n.load, n.reps, n.plus), load: n.load } : null;
}

function Seance() {
  const p = cur();
  const w = p.week, d = p.day, key = sessKey(p, w, d);
  const sess = p.sessions[key] || { lifts: {}, assist: {} };
  const slots = DAYS[d].map(l => slotInfo(l));
  const prog = sessionProgress(p, w, d);
  const doneLift = l => {
    const s = slotInfo(l);
    const c = liftCounts(planFor(tmOf(s), w), sess.lifts[l] || emptyLift());
    return c.done === c.total;
  };
  const active = slots.find(s => playable(s) && !doneLift(s.lift));
  const W = WEEKS[w];

  function toggle(lift, g, i, val) {
    const ps = cur(), se = ps.sessions[key] || (ps.sessions[key] = { lifts: {}, assist: {} });
    const st = se.lifts[lift] || (se.lifts[lift] = emptyLift());
    st[g][i] = val;
    if (g === 'w' && val) for (let j = 0; j < i; j++) st.w[j] = true;
    const s = slotInfo(lift), plan = planFor(tmOf(s), w);
    if (g === 'k' && i === 2 && plan.work[2].max) logMaxSet(ps, d, lift, val);
    commit();
    if (!val) return;
    let nx = nextSetText(plan, st), label = nx && nx.text;
    if (!nx) {
      const after = DAYS[d].slice(DAYS[d].indexOf(lift) + 1).map(l => slotInfo(l)).find(playable);
      if (after) {
        const pl = planFor(tmOf(after), w), f = pl.warmup[0] || pl.work[0];
        nx = { load: f.load }; label = after.name + ' : ' + calc.setText(f.load, f.reps);
      }
    }
    startRest(g === 'w' ? 'warmup' : g === 'f' ? 'fsl' : 'work', label, nx ? nx.load : null);
  }
  function setReps(lift, n) {
    const ps = cur(), se = ps.sessions[key] || (ps.sessions[key] = { lifts: {}, assist: {} });
    const st = se.lifts[lift] || (se.lifts[lift] = emptyLift());
    st.reps = n;
    if (st.k[2]) logMaxSet(ps, d, lift, true, true);
    commit();
  }

  return h('div', { className: 'p5-page p5-page--session' },
    h(DS.ScreenHeader, {
      eyebrow: "Aujourd'hui", title: W.name + ' · Jour ' + (d + 1),
      meta: 'Cycle ' + p.cycle + ' · ' + (W.deload ? '40 · 50 · 60 %' : W.scheme) + ' · ' + p.name,
      done: prog.done, total: prog.total, onMenu: () => UI.open({ type: 'menu' }),
    }),
    h('div', { className: 'p5-moves' }, slots.map(s => {
      const tm = tmOf(s);
      if (!playable(s)) return h(MouvementBloque, { key: key + s.lift + s.key, slot: s });
      return h(Mouvement, {
        key: key + s.lift + s.key, slot: s, tm, week: w, st: sess.lifts[s.lift] || emptyLift(), active: active === s || (active && active.lift === s.lift),
        best: bestE1rm(p, s.key, amrapKey(p, d, s.lift)),
        onToggle: (g, i, v) => toggle(s.lift, g, i, v), onReps: n => setReps(s.lift, n),
      });
    })),
    prog.finished && h('section', { className: 'p5-sec app-done', 'aria-label': 'Séance terminée' },
      h('div', { className: 'app-done__head' }, h(DS.StatusTag, { kind: 'fait' }, 'Séance terminée'), h('span', { className: 'p5-sec__desc' }, 'Les séries principales sont faites.')),
      h(DS.Button, { variant: 'primary', size: 'lg', block: true, iconRight: 'chevron-right', onClick: nextSession }, nextLabel(p))),
    h(Assistance, { d, sess }));
}
function nextPos(p) {
  let d = p.day + 1, w = p.week;
  if (d > 2) { d = 0; w++; }
  if (w === 4 && !p.deload) w = 5;
  return w > 4 ? null : { w, d };
}
function nextLabel(p) {
  const n = nextPos(p);
  if (!n) return 'Terminer le cycle ' + p.cycle;
  return 'Passer à : ' + WEEKS[n.w].name + ' · jour ' + (n.d + 1);
}
function nextSession() {
  const p = cur(), n = nextPos(p);
  if (!n) { UI.open({ type: 'cycle-end' }); return; }
  p.week = n.w; p.day = n.d;
  commit();
  UI.scrollTop();
}

/* ----- Assistance du jour ----- */
function AssistItem(props) {
  const { it, e, done, status, label } = props;
  const blocked = status && status.kind === 'interdit';
  const u = unitWord(e);
  const total = e.unit === 'reps' ? (it.sets * it.reps) + ' reps' : (it.sets * HOLD_EQ) + ' reps équivalentes';
  return h('div', { className: cx('p5-assist', blocked && 'is-blocked') },
    h('div', { className: 'p5-assist__head' },
      label && h('span', { className: 'p5-assist__ss' }, label),
      h('div', { className: 'p5-assist__txt' },
        h('div', { className: 'p5-assist__name' }, e.name),
        h('div', { className: 'p5-assist__meta' }, FAM_LABEL[e.cat] + ' · ' + it.sets + ' × ' + it.reps + (u ? NB + u : '') + (e.unilat ? ' par côté' : '') + ' · ' + total)),
      h(DS.IconButton, { icon: 'more', label: 'Options pour ' + e.name, onClick: props.onMore })),
    status && h('div', { className: 'p5-assist__tags' }, h(DS.StatusTag, { kind: status.kind }, status.text)),
    !blocked && h('div', { className: cx('p5-assist__sets', label && 'has-ss') }, Array.from({ length: it.sets }, (_, i) =>
      h(DS.SetCheck, { key: i, size: 'md', checked: !!done[i], hint: it.reps + (u ? u : ''), label: e.name + ', série ' + (i + 1) + ' sur ' + it.sets + ', ' + it.reps + (u ? ' ' + (u === 's' ? 'secondes' : 'mètres') : ' reps'), onChange: () => props.onToggle(i) }))));
}

function Assistance(props) {
  const { d, sess } = props;
  const p = cur(), day = p.days[d];
  const items = [];
  ASSIST.forEach(c => day[c].forEach(it => items.push({ it, cat: c, e: EX[it.ex] })));
  const fam = { push: { planned: 0, done: 0 }, pull: { planned: 0, done: 0 }, core: { planned: 0, done: 0 } };
  items.forEach(x => {
    const per = x.e.unit === 'reps' ? x.it.reps : HOLD_EQ;
    fam[x.cat].planned += x.it.sets * per;
    fam[x.cat].done += Math.min((sess.assist[x.it.uid] || []).filter(Boolean).length, x.it.sets) * per;
  });
  const groups = new Map(ssGroups(day));
  const label = it => {
    if (!it.ss || !groups.has(it.ss)) return null;
    return it.ss + (groups.get(it.ss).findIndex(x => x.uid === it.uid) + 1);
  };
  function toggle(x, i) {
    const ps = cur(), key = sessKey(ps, ps.week, d);
    const se = ps.sessions[key] || (ps.sessions[key] = { lifts: {}, assist: {} });
    const arr = bools(se.assist[x.it.uid], 10);
    arr[i] = !arr[i];
    se.assist[x.it.uid] = arr;
    commit();
    if (!arr[i]) return;
    const g = x.it.ss && groups.get(x.it.ss);
    if (g && g[g.length - 1].uid !== x.it.uid) return;     // superset : repos après le dernier exercice
    startRest('assistance', null, null);
  }
  const render = x => h(AssistItem, {
    key: x.it.uid, it: x.it, e: x.e, done: sess.assist[x.it.uid] || [], status: riskStatus(risk(x.e.stress)), label: label(x.it),
    onToggle: i => toggle(x, i), onMore: () => UI.open({ type: 'item', d, uid: x.it.uid }),
  });
  const out = [], seen = new Set();
  items.forEach(x => {
    const l = label(x.it);
    if (!l) { out.push(render(x)); return; }
    if (seen.has(x.it.ss)) return;
    seen.add(x.it.ss);
    const members = groups.get(x.it.ss).map(m => items.find(y => y.it.uid === m.uid)).filter(Boolean);
    out.push(h(DS.SupersetGroup, { key: 'ss' + x.it.ss, letter: x.it.ss }, members.map(render)));
  });
  const sugg = suggestSupersets(day, true)[0];
  return h('section', { className: 'p5-assist-sec', 'aria-label': 'Assistance' },
    h('div', { className: 'p5-assist-sec__head' },
      h('div', null, h('h2', { className: 'mouvement p5-move__name' }, 'Assistance'), h('div', { className: 'p5-move__meta' }, 'Jour ' + (d + 1) + ' · 50 à 100 reps par famille')),
      h(DS.Button, { variant: 'secondary', size: 'sm', onClick: () => autofillAsk(d) }, 'Auto'),
      h(DS.IconButton, { icon: 'more', label: 'Plus : remplir les 3 jours, copier ce jour, supersets', onClick: () => UI.open({ type: 'assist-more', d }) })),
    h('div', { className: 'p5-counts' }, ASSIST.map(c => h(DS.FamilyCounter, { key: c, family: FAM[c], planned: fam[c].planned, done: fam[c].done }))),
    !items.length && h('p', { className: 'p5-note app-empty' }, h(DS.Icon, { name: 'plus', size: 18 }), 'Aucun exercice pour ce jour. « Auto » choisit 1 ou 2 exercices sans risque par famille.'),
    out,
    sugg && h('div', { className: 'p5-suggest' },
      h(DS.Icon, { name: 'link', size: 20 }),
      h('span', null, 'Suggestion : ', h('b', null, EX[sugg.a.ex].name), ' et ', h('b', null, EX[sugg.b.ex].name), ' en superset'),
      h(DS.Button, { variant: 'ghost', size: 'sm', onClick: () => { if (linkItems(cur().days[d], sugg.a.uid, sugg.b.uid)) commit(); } }, 'Associer')),
    h(DS.Button, { variant: 'secondary', block: true, icon: 'plus', className: 'p5-assist-sec__add', onClick: () => UI.open({ type: 'library', d }) }, 'Ajouter un exercice'));
}
async function autofillAsk(d) {
  if (dayHasItems(d) && !await UI.ask({ title: 'Remplacer l\'assistance du jour ' + (d + 1) + ' ?', text: 'Les exercices de ce jour sont remplacés par une sélection automatique, sans exercice interdit.', ok: 'Remplacer' })) return;
  autofillDay(d);
  commit();
  UI.toast('Jour ' + (d + 1) + ' rempli : ajuste les séries et les reps si besoin');
}

function LibrarySheet(props) {
  const { d } = props;
  const p = cur();
  const [filter, setFilter] = useState('tous');
  const [q, setQ] = useState('');
  const lib = EXL.filter(e => e.cat !== 'variant');
  const have = new Set(ASSIST.flatMap(c => p.days[d][c].map(it => it.ex)));
  const st = e => riskStatus(risk(e.stress));
  const shown = lib.filter(e => (filter === 'tous' || e.cat === filter) && (!q || norm(e.name).includes(norm(q))));
  const nI = lib.filter(e => risk(e.stress).lvl === 2).length, nP = lib.filter(e => risk(e.stress).lvl === 1).length;
  const cats = filter === 'tous' ? ASSIST : [filter];
  return h(Sheet, { title: 'Bibliothèque d\'assistance', subtitle: 'Ajouter au jour ' + (d + 1) + ' · ' + lib.length + ' exercices' },
    h('label', { className: 'p5-search' }, h(DS.Icon, { name: 'search', size: 20 }), h('span', { className: 'p5-sr' }, 'Chercher un exercice'),
      h('input', { type: 'search', placeholder: 'Chercher un exercice', value: q, onChange: e => setQ(e.target.value) })),
    h(DS.Segmented, { label: 'Famille', scroll: true, block: true, className: 'p5-lib__filters', value: filter, onChange: setFilter,
      options: [{ value: 'tous', label: 'Toutes' }, { value: 'push', label: 'Push' }, { value: 'pull', label: 'Pull' }, { value: 'core', label: 'Jambe et gainage' }] }),
    (nI || nP) ? h('div', { className: 'p5-lib__legend' }, h('span', null, p.injuries.map(injLabel).join(', ') + ' :'),
      nI ? h(DS.StatusTag, { kind: 'interdit' }, plural(nI, 'interdit', 'interdits')) : null,
      nP ? h(DS.StatusTag, { kind: 'prudence' }, nP + ' avec prudence') : null) : null,
    cats.map(c => {
      const list = shown.filter(e => e.cat === c);
      if (!list.length) return null;
      return h('section', { key: c, 'aria-label': FAM_LABEL[c] },
        h('h3', { className: 'p5-lib__fam etiquette' }, FAM_LABEL[c] + ' · ' + list.length),
        list.map(e => {
          const s = st(e), blocked = s && s.kind === 'interdit', isIn = have.has(e.id), u = unitWord(e);
          return h('div', { key: e.id, className: cx('p5-ex', blocked && 'is-blocked') },
            h('div', { className: 'p5-ex__txt' },
              h('span', { className: 'p5-ex__name' }, e.name),
              h('span', { className: 'p5-ex__meta' }, [e.gear, e.sets + ' × ' + e.reps + (u ? NB + u : '') + (e.unilat ? ' par côté' : '')].filter(Boolean).join(' · ')),
              s && h('span', { className: 'p5-ex__tags' }, h(DS.StatusTag, { kind: s.kind }, s.text))),
            isIn ? h('span', { className: 'p5-ex__added' }, h(DS.Icon, { name: 'check', size: 18, strokeWidth: 2.5 }), 'Ajouté')
              : h(DS.IconButton, { icon: 'plus', variant: 'secondary', label: blocked ? e.name + ' : interdit' : 'Ajouter ' + e.name, disabled: blocked, onClick: () => addItem(d, e) }));
        }));
    }),
    !shown.length && h('p', { className: 'p5-note' }, 'Aucun exercice ne correspond à « ' + q + ' ».'));
}

function ItemSheet(props) {
  const { d, uid: id } = props;
  const p = cur(), day = p.days[d], f = findItem(day, id);
  useEffect(() => { if (!f) UI.close(); });
  if (!f) return null;
  const { it, cat } = f, e = EX[it.ex], u = unitWord(e);
  const r = risk(e.stress), s = riskStatus(r);
  const others = [];
  ASSIST.forEach(c => day[c].forEach(x => { if (x.uid !== id) others.push(x); }));
  const group = it.ss ? ssGroups(day).find(g => g[0] === it.ss) : null;
  return h(Sheet, { title: e.name, subtitle: FAM_LABEL[cat] + ' · jour ' + (d + 1) + (e.gear ? ' · ' + e.gear : ''),
    footer: h(DS.Button, { variant: 'danger', block: true, icon: 'trash', onClick: () => {
      const list = cur().days[d][cat], i = list.findIndex(x => x.uid === id);
      if (i >= 0) list.splice(i, 1);
      cleanSs(cur().days[d]); commit(); UI.close(); UI.toast(e.name + ' retiré du jour ' + (d + 1));
    } }, 'Retirer du jour ' + (d + 1)) },
    s && h('p', { className: 'app-sheet__tag' }, h(DS.StatusTag, { kind: s.kind }, s.text)),
    h(Field, { label: 'Séries', row: true },
      h(DS.Stepper, { size: 'sm', label: 'Séries', value: it.sets, min: 1, max: 10, onChange: v => { it.sets = v; commit(); } })),
    h(Field, { label: e.unit === 'sec' ? 'Secondes par série' : e.unit === 'm' ? 'Mètres par série' : 'Reps par série', row: true },
      h(DS.Stepper, { size: 'sm', label: 'Reps', value: it.reps, min: e.unit === 'reps' ? 1 : 5, max: e.unit === 'reps' ? 50 : e.unit === 'sec' ? 300 : 200, step: e.unit === 'reps' ? 1 : 5,
        format: n => String(n) + (u ? NB + u : ''), onChange: v => { it.reps = v; commit(); } })),
    h(Field, { label: 'Superset' },
      group
        ? h(DS.ListRow, { icon: 'link', label: 'Superset ' + it.ss + ' · avec ' + group[1].filter(x => x.uid !== id).map(x => EX[x.ex].name).join(', '), sub: 'Toucher pour dissocier', onClick: () => { unlinkGroup(day, it.ss); commit(); } })
        : others.length
          ? others.map(x => h(DS.ListRow, { key: x.uid, icon: 'link', label: 'Associer à ' + EX[x.ex].name, sub: x.ss ? 'Rejoint le superset ' + x.ss : 'Nouveau superset', onClick: () => { if (linkItems(day, id, x.uid)) { commit(); UI.toast('Superset créé'); } } }))
          : h('p', { className: 'p5-note' }, 'Ajoute un autre exercice pour créer un superset.')));
}

function AssistMoreSheet(props) {
  const { d } = props;
  return h(Sheet, { title: 'Assistance', subtitle: 'Jour ' + (d + 1) },
    h(DS.ListRow, { icon: 'copy', label: 'Remplir l\'assistance des 3 jours', sub: 'Sélection automatique, sans exercice interdit', onClick: async () => {
      if ([0, 1, 2].some(dayHasItems) && !await UI.ask({ title: 'Remplir les 3 jours ?', text: 'L\'assistance des 3 jours est remplacée par une sélection automatique, sans exercice interdit.', ok: 'Remplir' })) return;
      [0, 1, 2].forEach(autofillDay); commit(); UI.close(); UI.toast('Assistance des 3 jours remplie');
    } }),
    h(DS.ListRow, { icon: 'copy', label: 'Copier ce jour vers les deux autres', sub: 'Remplace leur assistance', onClick: async () => {
      if (!dayHasItems(d)) { UI.toast('Le jour ' + (d + 1) + ' n\'a pas encore d\'assistance'); return; }
      const others = [0, 1, 2].filter(x => x !== d);
      if (!await UI.ask({ title: 'Copier le jour ' + (d + 1) + ' ?', text: 'L\'assistance des jours ' + others.map(x => x + 1).join(' et ') + ' est remplacée par celle du jour ' + (d + 1) + '.', ok: 'Copier' })) return;
      const p = cur();
      for (const o of others) for (const c of ASSIST) p.days[o][c] = p.days[d][c].map(it => ({ ...it, uid: uid() }));
      commit(); UI.close(); UI.toast('Assistance copiée');
    } }),
    h(DS.ListRow, { icon: 'link', label: 'Former les supersets suggérés', sub: 'Associe les paires qui vont bien ensemble', onClick: () => {
      const day = cur().days[d], pairs = suggestSupersets(day, true);
      if (!pairs.length) { UI.toast('Aucune paire pertinente : ajoute des exercices ou vérifie les blessures'); return; }
      let n = 0;
      for (const x of pairs) { const ss = nextSs(day); if (!ss) break; const a = findItem(day, x.a.uid), b = findItem(day, x.b.uid); if (a && b) { a.it.ss = ss; b.it.ss = ss; n++; } }
      commit(); UI.close(); UI.toast(plural(n, 'superset formé', 'supersets formés'));
    } }),
    h(DS.ListRow, { icon: 'close', label: 'Défaire tous les supersets du jour', onClick: () => {
      const day = cur().days[d]; for (const c of ASSIST) for (const it of day[c]) it.ss = null; commit(); UI.close();
    } }));
}

/* ===================== Cycle ===================== */
function Cycle() {
  const p = cur();
  const weeks = p.deload ? [1, 2, 3, 4] : [1, 2, 3, 4];
  let doneN = 0, totalN = 0;
  const dayState = (w, d) => {
    const pr = sessionProgress(p, w, d);
    if (pr.finished) return 'fait';
    if (w === p.week && d === p.day) return 'aujourdhui';
    if (w < p.week || (w === p.week && d < p.day)) return 'passe';
    return 'a-faire';
  };
  const data = weeks.map(w => {
    const days = [1, 2, 3].map(dn => ({ day: dn, state: dayState(w, dn - 1), moves: dayMoves(dn - 1) }));
    if (w < 4 || p.deload) days.forEach(x => { totalN++; if (x.state === 'fait') doneN++; });
    return { week: w, days, current: w === p.week, status: w === p.week ? { kind: 'encours' } : w === 4 ? { kind: 'neutre', text: 'Facultative' } : undefined };
  });
  return h('div', { className: 'p5-page' },
    h(DS.ScreenHeader, { eyebrow: p.name, title: 'Cycle ' + p.cycle, meta: plural(doneN, 'séance faite', 'séances faites') + ' sur ' + totalN + (p.deload ? ' · décharge comprise' : ' · sans décharge'), onMenu: () => UI.open({ type: 'menu' }) }),
    data.map(x => h(DS.CycleWeek, {
      key: x.week, week: x.week, days: x.days, current: x.current, status: x.status,
      enabled: x.week === 4 ? p.deload : undefined,
      onToggle: x.week === 4 ? v => { cur().deload = v; commit(); } : undefined,
      onOpenDay: dn => { const ps = cur(); ps.week = x.week; ps.day = dn - 1; commit(); UI.tab('seance'); },
    })),
    h('div', { className: 'p5-cycle__end' },
      h(DS.Button, { variant: 'secondary', size: 'lg', block: true, icon: 'chevron-right', onClick: () => UI.open({ type: 'cycle-end' }) }, 'Fin de cycle'),
      h('p', { className: 'p5-note' }, 'Montre les nouvelles charges de base avant de valider.')));
}
function CycleEnd() {
  const p = cur();
  const lifts = LIFTS.map(l => ({ l, s: slotInfo(l) })).filter(x => x.s.kind !== 'skip' && tmOf(x.s)).map(x => ({ key: x.l, tm: tmOf(x.s), name: x.s.name }));
  let remaining = 0;
  for (const w of (p.deload ? [1, 2, 3, 4] : [1, 2, 3])) for (const d of [0, 1, 2]) if (!sessionProgress(p, w, d).finished) remaining++;
  return h(DS.CycleEndSheet, {
    cycle: p.cycle, step: p.rounding, lifts, lower: p.inc.lower, upper: p.inc.upper, remaining, onClose: UI.close,
    onConfirm: inc => {
      const ps = cur(), snap = JSON.stringify(ps);
      for (const l of LIFTS) {
        if (inc[l] == null) continue;
        const s = ps.subs[l];
        if (s?.ex === 'skip') continue;
        if (s) s.bonus = fix((s.bonus || 0) + inc[l]); else ps.bonus[l] = fix((ps.bonus[l] || 0) + inc[l]);
      }
      ps.cycle++; ps.week = 1; ps.day = 0;
      commit(); UI.close(); UI.tab('seance');
      UI.toast('Cycle ' + ps.cycle + ' : charges de base augmentées', { label: 'Annuler', fn: () => { state.profiles[ps.id] = normProfile(JSON.parse(snap)); commit(); } });
    },
  });
}

/* ===================== Records ===================== */
function Records() {
  const p = cur();
  const keys = recordKeys(p);
  const [lift, setLift] = useState('deadlift');
  const sel = keys.includes(lift) ? lift : keys[0];
  const [reps, setReps] = useState(5);
  const [load, setLoad] = useState('');
  const heroes = keys;
  const log = [...p.log].sort((a, b) => b.date.localeCompare(a.date) || b.cycle - a.cycle || b.week - a.week || b.day - a.day);
  const manual = [];
  for (const [k, rows] of Object.entries(p.prManual)) for (const [r, w] of Object.entries(rows)) manual.push({ k, r: +r, w });
  return h('div', { className: 'p5-page' },
    h(DS.ScreenHeader, { eyebrow: p.name, title: 'Records', meta: 'Les séries max cochées en séance s\'ajoutent seules.', onMenu: () => UI.open({ type: 'menu' }) }),
    h('div', { className: 'p5-recs' }, heroes.map(k => h(DS.RecordHero, { key: k, name: nameOf(k), rows: recordRows(p, k) }))),
    h(DS.Segmented, { label: 'Mouvement', scroll: true, className: 'p5-rec-pick', value: sel, onChange: setLift, options: keys.map(k => ({ value: k, label: nameOf(k) })) }),
    h(DS.RecordTable, { name: nameOf(sel), rows: recordRows(p, sel) }),
    h(Section, { title: 'Ajouter un record à la main', desc: 'Pour ' + nameOf(sel) + ' : la meilleure charge soulevée pour un nombre de reps.' },
      h(Field, { label: 'Reps', row: true }, h(DS.Stepper, { size: 'sm', label: 'Reps', value: reps, min: 1, max: 15, onChange: setReps, format: n => String(n) })),
      h(Field, { label: 'Charge', row: true },
        h('span', { className: 'app-inline' }, h('input', { className: 'p5-input p5-input--num', inputMode: 'decimal', placeholder: '—', value: load, onChange: e => setLoad(e.target.value), 'aria-label': 'Charge en kg' }), h('span', { className: 'p5-orm__unit' }, 'kg'))),
      h(DS.Button, { variant: 'secondary', block: true, icon: 'plus', className: 'p5-sec__add', onClick: () => {
        const w = posNum(load);
        if (!w) { UI.toast('Entre une charge en kg'); return; }
        const ps = cur(); ps.prManual[sel] = ps.prManual[sel] || {}; ps.prManual[sel][reps] = w; commit(); setLoad('');
        UI.toast('Record ajouté : ' + nameOf(sel) + ', ' + calc.setText(w, reps));
      } }, 'Enregistrer')),
    h(Section, { title: 'Historique', desc: log.length || manual.length ? 'Séries max cochées en séance et records saisis à la main.' : 'Rien pour l\'instant : coche la série max (5+, 3+, 1+) en séance.' },
      log.map(e => h(DS.ListRow, { key: e.key, label: nameOf(e.lift) + ' · ' + calc.setText(e.w, e.r), sub: 'Cycle ' + e.cycle + ' · ' + WEEKS[e.week].name.toLowerCase() + ' · jour ' + (e.day + 1) + ' · ' + dateLong(e.date) + ' · 1RM estimé ' + calc.fmt1(calc.e1rm(e.w, e.r)) + NB + 'kg',
        trailing: h(DS.IconButton, { icon: 'trash', label: 'Supprimer cette série', onClick: () => { const ps = cur(); ps.log = ps.log.filter(x => x.key !== e.key); delete ps.amrap[e.key]; commit(); } }) })),
      manual.map(m => h(DS.ListRow, { key: m.k + m.r, label: nameOf(m.k) + ' · ' + calc.setText(m.w, m.r), sub: 'Saisi à la main',
        trailing: h(DS.IconButton, { icon: 'trash', label: 'Supprimer ce record', onClick: () => { const ps = cur(); delete ps.prManual[m.k][m.r]; if (!Object.keys(ps.prManual[m.k]).length) delete ps.prManual[m.k]; commit(); } }) }))));
}

/* ===================== Réglages ===================== */
function InjuryEdit(props) {
  const { inj } = props;
  const p = cur(), z = ZONES[inj.zone];
  const effects = [];
  for (const l of LIFTS) {
    const lv = lvlFor(MAIN[l].stress, inj);
    if (!lv) continue;
    const sub = p.subs[l];
    if (lv === 2 && sub && sub.ex !== 'skip') effects.push({ kind: 'variante', name: MAIN[l].name + ' → ' + EX[sub.ex].name });
    else if (lv === 2 && sub?.ex === 'skip') effects.push({ kind: 'neutre', name: MAIN[l].name + ' retiré', text: 'Retiré' });
    else effects.push({ kind: lv === 2 ? 'interdit' : 'prudence', name: MAIN[l].name });
  }
  const nI = EXL.filter(e => e.cat !== 'variant' && lvlFor(e.stress, inj) === 2).length;
  const nP = EXL.filter(e => e.cat !== 'variant' && lvlFor(e.stress, inj) === 1).length;
  const set = (k, v) => { inj[k] = v; commit(); };
  return h('div', { className: 'p5-injury' },
    h('div', { className: 'p5-injury__head' },
      h('h3', { className: 'p5-injury__title' }, injLabel(inj)),
      h(DS.StatusTag, { kind: inj.sev === 'serieuse' ? 'interdit' : 'prudence' }, inj.sev === 'serieuse' ? 'Sérieuse' : 'Légère')),
    z.lat && h(Field, { label: 'Côté' },
      h(DS.Segmented, { label: 'Côté', block: true, value: inj.side || 'les-deux', onChange: v => set('side', v === 'les-deux' ? '' : v),
        options: [{ value: 'G', label: 'Gauche' }, { value: 'D', label: z.f ? 'Droite' : 'Droit' }, { value: 'les-deux', label: 'Les deux' }] })),
    h(Field, { label: 'Sévérité' },
      h(DS.Segmented, { label: 'Sévérité', block: true, value: inj.sev, onChange: v => set('sev', v), options: [{ value: 'legere', label: 'Légère · prudence' }, { value: 'serieuse', label: 'Sérieuse · interdit' }] })),
    h(Field, { label: 'Effets sur le programme' },
      h('ul', { className: 'p5-effects' },
        effects.map((e, i) => h('li', { key: i }, h(DS.StatusTag, { kind: e.kind }, e.text), h('span', null, e.name))),
        nI ? h('li', null, h(DS.StatusTag, { kind: 'interdit' }), h('span', null, plural(nI, 'exercice d\'assistance', 'exercices d\'assistance'))) : null,
        nP ? h('li', null, h(DS.StatusTag, { kind: 'prudence' }), h('span', null, plural(nP, 'exercice d\'assistance', 'exercices d\'assistance'))) : null,
        !effects.length && !nI && !nP ? h('li', null, h('span', null, 'Aucun exercice touché.')) : null)),
    h(DS.Button, { variant: 'danger', size: 'sm', icon: 'trash', className: 'p5-injury__del', onClick: async () => {
      if (!await UI.ask({ title: 'Supprimer la blessure « ' + injLabel(inj) + ' » ?', text: 'Les exercices qu\'elle bloquait redeviennent disponibles.', ok: 'Supprimer', danger: true })) return;
      cur().injuries = cur().injuries.filter(x => x.id !== inj.id); commit();
    } }, 'Supprimer la blessure'));
}

function Reglages() {
  const p = cur();
  return h('div', { className: 'p5-page' },
    h(DS.ScreenHeader, { eyebrow: 'Réglages de l\'athlète', title: p.name, meta: 'Cycle ' + p.cycle + ' · ' + WEEKS[p.week].name.toLowerCase() + ' · jour ' + (p.day + 1), onMenu: () => UI.open({ type: 'menu' }) }),
    h(Section, { title: '1RM et charge de base', desc: 'La charge de base (TM) vaut 90 % du 1RM, arrondie au pas choisi, plus la progression des cycles. Toutes les charges en découlent.' },
      LIFTS.map(l => {
        const sl = slotInfo(l), s = { ...sl, kind: 'main', rm: p.rm[l], bonus: p.bonus[l] || 0 };
        const prog = p.bonus[l] ? 'Progression ajoutée : ' + (p.bonus[l] > 0 ? '+' : '') + kg(p.bonus[l]) : null;
        const sub = sl.kind === 'var' ? 'Remplacé par ' + shortName(sl) + ' : gardé pour quand tu reviens au ' + MAIN[l].name.toLowerCase()
          : sl.kind === 'skip' ? 'Retiré du programme' : prog;
        const main = h(OrmField, { key: l, name: MAIN[l].name, sub, value: p.rm[l], tm: tmOf(s), onChange: v => { cur().rm[l] = v; commit(); } },
          p.bonus[l] ? h('div', { className: 'app-orm__reset' }, h(DS.Button, { variant: 'ghost', size: 'sm', onClick: () => { cur().bonus[l] = 0; commit(); } }, 'Remettre la progression à zéro')) : null);
        if (sl.kind !== 'var') return main;
        return h(React.Fragment, { key: l },
          h(OrmField, { key: sl.key, name: sl.name, sub: 'Remplace le ' + MAIN[l].name.toLowerCase() + (sl.bonus ? ' · progression ' + kg(sl.bonus) : ''), value: sl.rm, tm: tmOf(sl), onChange: v => { cur().varRm[sl.key] = v; commit(); } }),
          main);
      })),
    h(Section, { title: 'Arrondi des charges', desc: 'Le plus petit écart que tes disques permettent.' },
      h(DS.Segmented, { label: 'Arrondi des charges', block: true, value: String(p.rounding), onChange: v => { cur().rounding = Number(v); commit(); }, options: calc.ROUNDING.map(r => ({ value: String(r), label: fmt(r) })) }),
      h('p', { className: 'p5-sec__unit' }, 'en kg')),
    h(Section, { title: 'Progression par cycle', desc: 'Proposée à chaque « Fin de cycle », modifiable avant de valider.' },
      h(Field, { label: groupLabel('lower') },
        h(DS.Segmented, { label: 'Progression ' + lowerFirst(groupLabel('lower')), block: true, value: String(p.inc.lower), onChange: v => { cur().inc.lower = Number(v); commit(); }, options: calc.PROGRESSION.lower.map(o => ({ value: String(o), label: '+' + fmt(o) + NB + 'kg' })) })),
      h(Field, { label: groupLabel('upper') },
        h(DS.Segmented, { label: 'Progression ' + lowerFirst(groupLabel('upper')), block: true, value: String(p.inc.upper), onChange: v => { cur().inc.upper = Number(v); commit(); }, options: calc.PROGRESSION.upper.map(o => ({ value: String(o), label: '+' + fmt(o) + NB + 'kg' })) }))),
    h(Section, { title: 'Minuteur de repos', desc: 'Il démarre quand tu coches une série.' },
      [['warmup', 'Échauffement'], ['work', 'Séries de travail'], ['fsl', 'FSL'], ['assistance', 'Assistance']].map(([k, label]) =>
        h(Field, { key: k, label, row: true }, h(DS.Stepper, { size: 'sm', label: 'Repos ' + label, value: p.rest[k], min: 15, max: 600, step: 15, format: calc.mmss, onChange: v => { cur().rest[k] = v; commit(); } })))),
    h(Section, { className: 'p5-sec--injury', title: 'Blessures', desc: 'Les exercices à risque passent en « Prudence » ou « Interdit » partout dans l\'app.' },
      p.injuries.map(i => h(InjuryEdit, { key: i.id, inj: i })),
      !p.injuries.length && h('p', { className: 'p5-note app-pad' }, 'Aucune blessure : tous les exercices sont disponibles.'),
      h(DS.Button, { variant: 'secondary', block: true, icon: 'plus', className: 'p5-sec__add', onClick: () => UI.open({ type: 'injury-add' }) }, 'Ajouter une blessure')),
    h(Section, { title: 'Variantes des mouvements', desc: 'Une variante remplace un mouvement principal sur les 3 jours, avec son propre 1RM.' },
      LIFTS.map(l => {
        const s = slotInfo(l), mr = risk(MAIN[l].stress);
        const opts = [{ value: '', label: 'Garder le ' + MAIN[l].name.toLowerCase() + (mr.lvl === 2 ? ' (interdit)' : mr.lvl === 1 ? ' (prudence)' : ''), disabled: false }]
          .concat(variantsFor(l).map(v => ({ value: v.e.id, label: v.e.name + (v.r.lvl === 2 ? ' (interdit)' : v.r.lvl === 1 ? ' (prudence)' : ''), disabled: v.r.lvl === 2 })))
          .concat([{ value: 'skip', label: 'Retirer ce mouvement' }]);
        const id = 'var-' + l;
        return h(Field, { key: l, label: MAIN[l].name, htmlFor: id },
          h(Select, { id, label: 'Variante du ' + MAIN[l].name.toLowerCase(), value: s.kind === 'skip' ? 'skip' : s.kind === 'var' ? s.key : '', options: opts,
            onChange: v => { const ps = cur(); if (!v) { delete ps.subs[l]; commit(); } else if (v === 'skip') { ps.subs[l] = { ex: 'skip' }; commit(); } else setSub(l, v); } }));
      })),
    h('p', { className: 'p5-offline app-version' }, h(DS.Icon, { name: 'device', size: 18 }), 'Version ' + APP_VERSION + ' · fonctionne hors ligne, les données restent sur cet appareil.'));
}

function InjuryAddSheet() {
  const [text, setText] = useState('');
  const [zone, setZone] = useState('genou');
  const [side, setSide] = useState('G');
  const [sev, setSev] = useState('serieuse');
  const z = ZONES[zone];
  function parse() {
    const found = parseInjuries(text);
    if (!found.length) { UI.toast('Zone non reconnue : choisis-la dans la liste'); return; }
    addInjuries(found); UI.close();
  }
  return h(Sheet, { title: 'Ajouter une blessure', subtitle: 'Écris-la ou choisis-la dans la liste.' },
    h(Field, { label: 'En quelques mots', htmlFor: 'inj-text' },
      h('input', { id: 'inj-text', className: 'p5-input app-input-wide', placeholder: 'ex : genou gauche, épaule droite légère', value: text, onChange: e => setText(e.target.value), onKeyDown: e => { if (e.key === 'Enter') parse(); } }),
      h(DS.Button, { variant: 'secondary', block: true, onClick: parse, disabled: !text.trim() }, 'Ajouter')),
    h(Field, { label: 'Zone', htmlFor: 'inj-zone' },
      h(Select, { id: 'inj-zone', label: 'Zone', value: zone, onChange: setZone, options: Object.entries(ZONES).map(([k, v]) => ({ value: k, label: v.label })) })),
    z.lat && h(Field, { label: 'Côté' },
      h(DS.Segmented, { label: 'Côté', block: true, value: side, onChange: setSide, options: [{ value: 'G', label: 'Gauche' }, { value: 'D', label: z.f ? 'Droite' : 'Droit' }, { value: '', label: 'Les deux' }] })),
    h(Field, { label: 'Sévérité' },
      h(DS.Segmented, { label: 'Sévérité', block: true, value: sev, onChange: setSev, options: [{ value: 'legere', label: 'Légère · prudence' }, { value: 'serieuse', label: 'Sérieuse · interdit' }] })),
    h(DS.Button, { variant: 'primary', size: 'lg', block: true, className: 'p5-sec__add', onClick: () => { addInjuries([{ zone, side: z.lat ? side : '', sev }]); UI.close(); } }, 'Ajouter ' + injLabel({ zone, side: z.lat ? side : '' }).toLowerCase()));
}

/* ===================== Menu, fichiers, compte, partage ===================== */
const themeOut = { dark: 'sombre', light: 'clair', auto: 'auto' };
const themeIn = { sombre: 'dark', clair: 'light', auto: 'auto' };
function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && bg) meta.setAttribute('content', bg);
}
function athleteSub(q) {
  return 'Cycle ' + q.cycle + ' · ' + (q.week === 4 ? 'décharge' : 'semaine ' + q.week) + ' · jour ' + (q.day + 1);
}
function MenuSheet() {
  const p = cur();
  const list = Object.values(state.profiles);
  return h(Sheet, { title: 'Menu' },
    h('section', { className: 'p5-menu__sec', 'aria-label': 'Athlète' },
      h('h3', { className: 'p5-menu__h etiquette' }, 'Athlète'),
      list.map(q => {
        const on = q.id === p.id;
        return h(DS.ListRow, { key: q.id, label: q.name, sub: athleteSub(q), selected: on, onClick: () => { state.activeId = q.id; commit(); },
          leading: h('span', { className: cx('p5-avatar', on && 'is-on'), 'aria-hidden': true }, q.name.charAt(0).toUpperCase()),
          trailing: on ? h('span', { className: 'p5-row__trail' }, h(DS.Icon, { name: 'check', strokeWidth: 2.5 })) : null });
      }),
      h('div', { className: 'p5-chips' },
        h(DS.Button, { size: 'sm', icon: 'plus', onClick: async () => {
          const name = await UI.prompt({ title: 'Nouvel athlète', label: 'Nom', ok: 'Créer' });
          if (!name) return;
          const q = newProfile(name.slice(0, 60)); state.profiles[q.id] = q; state.activeId = q.id; commit(); UI.toast(q.name + ' créé : entre ses 1RM dans Réglages');
        } }, 'Nouvel athlète'),
        h(DS.Button, { size: 'sm', icon: 'edit', onClick: async () => {
          const name = await UI.prompt({ title: 'Renommer', label: 'Nom', value: cur().name, ok: 'Renommer' });
          if (!name) return; cur().name = name.slice(0, 60); commit();
        } }, 'Renommer'),
        h(DS.Button, { size: 'sm', icon: 'copy', onClick: () => {
          const s = cur(), q = normProfile({ ...JSON.parse(JSON.stringify(s)), id: uid(), name: s.name + ' (copie)' });
          state.profiles[q.id] = q; state.activeId = q.id; commit(); UI.toast(q.name + ' créé');
        } }, 'Dupliquer'),
        h(DS.Button, { size: 'sm', variant: 'danger', icon: 'trash', onClick: async () => {
          const s = cur();
          if (Object.keys(state.profiles).length < 2) { UI.toast('Il faut garder au moins un athlète'); return; }
          if (!await UI.ask({ title: 'Supprimer ' + s.name + ' ?', text: 'Son programme, ses blessures et ses records sont effacés de cet appareil.', ok: 'Supprimer', danger: true })) return;
          delete state.profiles[s.id]; state.activeId = Object.keys(state.profiles)[0];
          if (cloudReady() && Cloud.user) { Cloud.remove(s.id).catch(() => {}); delete syncAt()[s.id]; }
          commit(); UI.open({ type: 'menu' });
        } }, 'Supprimer'))),
    h('section', { className: 'p5-menu__sec', 'aria-label': 'Partage et compte' },
      h('h3', { className: 'p5-menu__h etiquette' }, 'Partage et compte'),
      h(DS.ListRow, { icon: 'share', label: 'Partager le programme', sub: 'Lien en lecture seule, révocable', chevron: true, onClick: () => UI.open({ type: 'share' }) }),
      h(DS.ListRow, { icon: 'mail', label: 'Compte et synchronisation', sub: cloudReady() && Cloud.user ? 'Connecté · ' + (Cloud.user.email || '') : 'Sauvegarde en ligne · code par e-mail', chevron: true, onClick: () => UI.open({ type: 'account' }) })),
    h('section', { className: 'p5-menu__sec', 'aria-label': 'Fichier' },
      h('h3', { className: 'p5-menu__h etiquette' }, 'Fichier'),
      h(DS.ListRow, { icon: 'download', label: 'Sauvegarder dans un fichier', sub: 'Tous les athlètes, pour les garder ou les passer sur un autre appareil', onClick: exportJSON }),
      h(DS.ListRow, { icon: 'upload', label: 'Charger un fichier', onClick: () => UI.pickFile() }),
      h(DS.ListRow, { icon: 'print', label: 'Imprimer le programme', onClick: () => { UI.close(); UI.print(); } })),
    h('section', { className: 'p5-menu__sec', 'aria-label': 'Affichage' },
      h('h3', { className: 'p5-menu__h etiquette' }, 'Thème'),
      h(DS.Segmented, { label: 'Thème', block: true, value: themeOut[state.theme], onChange: v => { state.theme = themeIn[v]; commit(); },
        options: [{ value: 'sombre', label: 'Sombre' }, { value: 'clair', label: 'Clair' }, { value: 'auto', label: 'Comme le téléphone' }] })),
    h('p', { className: 'p5-offline' }, h(DS.Icon, { name: 'device', size: 18 }), 'Fonctionne hors ligne : les données restent sur cet appareil.'));
}

function exportJSON() {
  const data = { app: 'programme-531', v: 1, exported: new Date().toISOString(), profiles: state.profiles };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'programme-531-' + today() + '.json';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  UI.toast('Fichier enregistré');
}
async function importFile(f) {
  try {
    const data = JSON.parse(await f.text());
    const src = data.profiles || (data.days ? { [data.id || uid()]: data } : null);
    if (!src || typeof src !== 'object') throw new Error('format');
    const list = Object.entries(src).filter(([id]) => safeKey(id)).map(([id, p]) => ({ ...p, id: p.id || id }));
    if (!list.length) throw new Error('vide');
    const clash = list.filter(p => state.profiles[p.id]).length;
    const ok = await UI.ask({
      title: 'Charger ' + plural(list.length, 'athlète', 'athlètes') + ' ?',
      text: clash ? plural(clash, 'athlète déjà présent sera remplacé', 'athlètes déjà présents seront remplacés') + ' par la version du fichier.' : 'Ils s\'ajoutent à la liste.',
      ok: 'Charger',
    });
    if (!ok) return;
    let first = null;
    for (const p of list) { const q = normProfile(p); state.profiles[q.id] = q; first = first || q.id; }
    state.activeId = first;
    commit(); UI.close(); UI.toast('Fichier chargé');
  } catch (e) { UI.toast('Fichier illisible : ce n\'est pas une sauvegarde de l\'app'); }
}

let Cloud = null, cloudPushTimer = null, cloudSyncing = false, cloudUid = null, cloudInitDone = false;
let cloudStatus = { state: 'idle', at: null };
let pendingShare = new URLSearchParams(location.search).get('share');
const cloudReady = () => !!(Cloud && Cloud.enabled);
const cloudConfigured = () => !!(window.APP_CONFIG && window.APP_CONFIG.SUPABASE_URL && window.APP_CONFIG.SUPABASE_ANON_KEY);
const timeOf = v => { const t = new Date(v || 0).getTime(); return isNaN(t) ? 0 : t; };
/* Pour chaque athlète, la date de la version déjà envoyée au compte connecté. */
function syncAt() {
  const id = Cloud && Cloud.user ? Cloud.user.id : null;
  if (!state.sync || state.sync.user !== id) state.sync = { user: id, at: {} };
  return state.sync.at;
}
function setCloudStatus(st) { cloudStatus = { state: st, at: st === 'ok' ? new Date() : cloudStatus.at }; refresh(); }
/* Athlète jamais rempli (le « Athlète 1 » d'une nouvelle installation). */
function isPristine(p) {
  return LIFTS.every(l => !p.rm[l] && !p.bonus[l]) && !p.injuries.length && !Object.keys(p.subs).length && !Object.keys(p.varRm).length
    && p.days.every(d => ASSIST.every(c => !d[c].length)) && !p.log.length && !Object.keys(p.prManual).length
    && !Object.keys(p.sessions).length && p.cycle === 1 && p.week === 1 && p.day === 0;
}
function scheduleCloudPush() {
  if (!cloudReady() || !Cloud.user) return;
  clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(pushAll, 1500);
}
async function pushAll() {
  cloudPushTimer = null;
  if (!cloudReady() || !Cloud.user) return;
  if (cloudSyncing) { scheduleCloudPush(); return; }
  cloudSyncing = true;
  let ok = true;
  try {
    const at = syncAt();
    for (const p of Object.values(state.profiles)) {
      if (at[p.id] === p.updatedAt) continue;
      const stamp = p.updatedAt;
      await Cloud.push(p);
      at[p.id] = stamp;
    }
    saveLocal();
  } catch (e) { ok = false; console.warn('cloud push', e); }
  cloudSyncing = false;
  setCloudStatus(ok ? 'ok' : 'erreur');
}
async function syncNow(show) {
  if (!cloudReady() || !Cloud.user) return;
  if (cloudSyncing) { if (show) UI.toast('Synchronisation déjà en cours'); return; }
  cloudSyncing = true;
  setCloudStatus('encours');
  let ok = true;
  try {
    const rows = await Cloud.pull();
    const at = syncAt();
    const remote = new Map(rows.filter(r => safeKey(r.client_id) && r.data).map(r => [r.client_id, r]));
    let changed = false;
    // L'athlète vide d'une nouvelle installation laisse la place à ceux du compte.
    if (remote.size) for (const [id, p] of Object.entries(state.profiles)) {
      if (!remote.has(id) && !at[id] && isPristine(p)) { delete state.profiles[id]; changed = true; }
    }
    for (const [id, p] of Object.entries(state.profiles)) {
      const r = remote.get(id);
      if (!r) {
        // Déjà envoyé, plus sur le compte et pas modifié ici depuis : supprimé sur un autre appareil.
        if (at[id] && at[id] === p.updatedAt) { delete state.profiles[id]; delete at[id]; changed = true; }
        else { const stamp = p.updatedAt; await Cloud.push(p); at[id] = stamp; }
        continue;
      }
      const rt = timeOf(r.data.updatedAt) || timeOf(r.updated_at), lt = timeOf(p.updatedAt);
      if (rt > lt) { state.profiles[id] = normProfile({ ...r.data, id }); at[id] = state.profiles[id].updatedAt; changed = true; }
      else if (lt > rt) { const stamp = p.updatedAt; await Cloud.push(p); at[id] = stamp; }
      else at[id] = p.updatedAt;
    }
    for (const [cid, r] of remote) {
      if (state.profiles[cid]) continue;
      state.profiles[cid] = normProfile({ ...r.data, id: cid });
      at[cid] = state.profiles[cid].updatedAt;
      changed = true;
    }
    if (!Object.keys(state.profiles).length) { const q = newProfile('Athlète 1'); state.profiles[q.id] = q; }
    if (!state.profiles[state.activeId]) state.activeId = Object.keys(state.profiles)[0];
    saveLocal();
    if (changed) refresh();
  } catch (e) { ok = false; console.warn('cloud sync', e); }
  cloudSyncing = false;
  setCloudStatus(ok ? 'ok' : 'erreur');
  if (show) UI.toast(ok ? 'Synchronisé' : 'Synchronisation impossible : vérifie le réseau');
}
/* Retour sur l'app : on récupère les changements faits ailleurs. En quittant : on envoie tout de suite. */
document.addEventListener('visibilitychange', () => {
  if (!cloudReady() || !Cloud.user) return;
  if (document.visibilityState === 'visible') syncNow(false);
  else if (cloudPushTimer) { clearTimeout(cloudPushTimer); pushAll(); }
});
window.addEventListener('online', () => { if (cloudReady() && Cloud.user) syncNow(false); });
function cloudErrorText(e) {
  const m = String((e && e.message) || '');
  if (/signups? not allowed|not allowed for otp|user not found/i.test(m)) return 'Cette adresse n\'a pas de compte.';
  if (/rate limit|too many|seconds/i.test(m)) return 'Trop de demandes : attends une minute avant de réessayer.';
  if (/expired|invalid|token/i.test(m)) return 'Code faux ou expiré : demande un nouveau code.';
  if (/fetch|network|failed/i.test(m)) return 'Pas de réseau : réessaie quand tu es connecté.';
  return m || 'Erreur inconnue';
}
const NO_CLOUD = 'Le compte n\'est pas configuré sur cette installation de l\'app. Elle marche entièrement sans compte. Pour passer tes données sur un autre appareil : Menu, « Sauvegarder dans un fichier », puis « Charger un fichier » sur l\'autre appareil.';
const NO_NET = 'Pas de réseau pour l\'instant : tes données restent sur cet appareil et se synchroniseront quand le réseau revient.';
function AccountSheet() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('email');
  const [busy, setBusy] = useState(false);
  if (!cloudReady()) return h(Sheet, { title: 'Compte et synchronisation' }, h('p', { className: 'p5-note' }, cloudConfigured() ? NO_NET : NO_CLOUD));
  async function send() {
    const m = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) { UI.toast('Entre une adresse e-mail valide'); return; }
    setBusy(true);
    try { await Cloud.signIn(m); setStep('code'); setCode(''); } catch (e) { UI.toast('Envoi impossible : ' + cloudErrorText(e)); }
    setBusy(false);
  }
  async function check() {
    const c = code.replace(/\D/g, '');
    if (c.length < 6) { UI.toast('Le code a 6 chiffres'); return; }
    setBusy(true);
    try { await Cloud.verify(email.trim(), c); UI.close(); }
    catch (e) { UI.toast(cloudErrorText(e)); setBusy(false); }
  }
  if (!Cloud.user && step === 'code') {
    return h(Sheet, { title: 'Entre le code', subtitle: 'Envoyé à ' + email.trim() + '. Il arrive en moins d\'une minute ; regarde aussi dans les indésirables.' },
      h(Field, { label: 'Code à 6 chiffres', htmlFor: 'cloud-code' },
        h('input', { id: 'cloud-code', className: 'p5-input p5-input--num app-input-wide app-code', inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 10, autoFocus: true, placeholder: '000000',
          value: code, onChange: e => setCode(e.target.value), onKeyDown: e => { if (e.key === 'Enter') check(); } })),
      h(DS.Button, { variant: 'primary', size: 'lg', block: true, className: 'p5-sec__add', disabled: busy, onClick: check }, busy ? 'Vérification…' : 'Se connecter'),
      h('div', { className: 'p5-chips app-pad-top' },
        h(DS.Button, { variant: 'ghost', size: 'sm', disabled: busy, onClick: send }, 'Renvoyer un code'),
        h(DS.Button, { variant: 'ghost', size: 'sm', onClick: () => setStep('email') }, 'Changer d\'adresse')));
  }
  if (!Cloud.user) {
    return h(Sheet, { title: 'Se connecter', subtitle: 'Sans mot de passe : tu reçois un code par e-mail. Tes athlètes sont alors sauvegardés en ligne et retrouvés sur tes autres appareils.' },
      h(Field, { label: 'E-mail', htmlFor: 'cloud-email' }, h('input', { id: 'cloud-email', type: 'email', autoComplete: 'email', inputMode: 'email', className: 'p5-input app-input-wide', value: email, onChange: e => setEmail(e.target.value), onKeyDown: e => { if (e.key === 'Enter') send(); } })),
      h(DS.Button, { variant: 'primary', size: 'lg', block: true, icon: 'mail', className: 'p5-sec__add', disabled: busy, onClick: send }, busy ? 'Envoi…' : 'Recevoir le code'));
  }
  const st = cloudStatus;
  const status = st.state === 'encours' ? 'Synchronisation en cours…'
    : st.state === 'erreur' ? 'Dernier essai raté (réseau ?) : nouvel essai au prochain changement ou au retour sur l\'app.'
    : st.at ? 'Synchronisé à ' + st.at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '.' : 'Synchronisation au prochain changement.';
  return h(Sheet, { title: 'Compte', subtitle: Cloud.user.email || '' },
    h('p', { className: 'p5-note' }, 'Tes athlètes sont sauvegardés en ligne à chaque changement et récupérés quand tu rouvres l\'app. ' + status),
    h('div', { className: 'p5-chips app-pad-top' },
      h(DS.Button, { icon: 'upload', onClick: () => syncNow(true) }, 'Synchroniser maintenant'),
      h(DS.Button, { variant: 'ghost', onClick: async () => {
        if (!await UI.ask({ title: 'Se déconnecter ?', text: 'Tes athlètes restent sur cet appareil et en ligne. Ils ne se synchroniseront plus ici jusqu\'à la prochaine connexion.', ok: 'Se déconnecter' })) return;
        await Cloud.signOut(); state.sync = null; saveLocal(); refresh(); UI.toast('Déconnecté');
      } }, 'Se déconnecter')));
}
function ShareSheet() {
  const [priv, setPriv] = useState(false);
  const [link, setLink] = useState(null);
  if (!cloudReady()) return h(Sheet, { title: 'Partager le programme' }, h('p', { className: 'p5-note' }, cloudConfigured() ? NO_NET : 'Le partage par lien demande un compte. ' + NO_CLOUD));
  if (!Cloud.user) return h(Sheet, { title: 'Partager le programme' }, h('p', { className: 'p5-note' }, 'Connecte-toi d\'abord : Menu, « Compte et synchronisation ».'));
  return h(Sheet, { title: 'Partager le programme', subtitle: 'Lien en lecture seule. Il ne change pas si tu modifies ton programme.' },
    h(DS.Switch, { label: 'Inclure blessures et records', sub: 'Sinon, seulement les charges et l\'assistance', checked: priv, onChange: setPriv }),
    !link && h(DS.Button, { variant: 'primary', size: 'lg', block: true, icon: 'link', className: 'p5-sec__add', onClick: async () => {
      try {
        const token = await Cloud.createShare(cur(), priv);
        const url = new URL(location.href); url.search = ''; url.hash = ''; url.searchParams.set('share', token);
        setLink({ url: url.toString(), token });
        if (navigator.share) { try { await navigator.share({ title: 'Programme 5/3/1', url: url.toString() }); } catch (e) { /* annulé */ } }
      } catch (e) { UI.toast('Partage impossible : ' + (e.message || '')); }
    } }, 'Créer le lien'),
    link && h(Field, { label: 'Lien' },
      h('input', { className: 'p5-input app-input-wide', readOnly: true, value: link.url, onFocus: e => e.target.select() }),
      h('div', { className: 'p5-chips' },
        h(DS.Button, { icon: 'copy', onClick: async () => { try { await navigator.clipboard.writeText(link.url); UI.toast('Lien copié'); } catch (e) { UI.toast('Copie impossible : sélectionne le lien'); } } }, 'Copier'),
        h(DS.Button, { variant: 'danger', icon: 'trash', onClick: async () => {
          if (!await UI.ask({ title: 'Révoquer ce lien ?', text: 'Les personnes qui l\'ont ne pourront plus l\'ouvrir.', ok: 'Révoquer', danger: true })) return;
          try { await Cloud.revokeShare(link.token); UI.toast('Lien révoqué'); } catch (e) { UI.toast('Révocation impossible'); }
        } }, 'Révoquer'))));
}
function SharedSheet(props) {
  const s = props.share, q = s.profile;
  return h(Sheet, { title: 'Programme partagé', subtitle: 'Par ' + s.owner + ' · ' + q.name + ' · cycle ' + q.cycle,
    footer: [h(DS.Button, { key: 'i', variant: 'primary', size: 'lg', block: true, onClick: () => {
      const n = normProfile({ ...q, id: uid(), name: q.name + ' (partagé)' }); state.profiles[n.id] = n; state.activeId = n.id; commit(); UI.close(); UI.toast('Programme ajouté à tes athlètes');
    } }, 'Ajouter à mes athlètes'), h(DS.Button, { key: 'c', variant: 'ghost', block: true, onClick: UI.close }, 'Fermer')] },
    LIFTS.map(l => { const sl = slotInfo(l, q); return h(DS.ListRow, { key: l, label: sl.name, sub: sl.kind === 'skip' ? 'Retiré' : '1RM ' + (sl.rm ? kg(sl.rm) : '—') + ' · TM ' + (tmOf(sl, q) ? kg(tmOf(sl, q)) : '—') }); }));
}
async function loadShare(token) {
  if (!cloudReady()) return;
  try {
    const row = await Cloud.getShared(token);
    if (!row) { UI.toast('Lien invalide ou révoqué'); return; }
    UI.open({ type: 'shared', share: { profile: normProfile({ ...row.snapshot, id: 'share-' + token }), owner: row.owner_name || 'un athlète' } });
  } catch (e) { UI.toast('Impossible de charger le programme partagé'); }
}
function initCloud() {
  if (!window.Cloud || !window.Cloud.enabled) return;
  Cloud = window.Cloud;
  Cloud.onChange(async user => {
    const id = user ? user.id : null;
    if (id === cloudUid) return;               // même compte : jeton rafraîchi, retour sur l'onglet
    const fresh = cloudInitDone && !cloudUid;
    cloudUid = id;
    refresh();
    if (!id) return;
    await syncNow(false);
    if (fresh) UI.toast(cloudStatus.state === 'ok' ? 'Connecté : tes athlètes sont sauvegardés en ligne' : 'Connecté, mais la synchronisation a échoué : réessaie dans Compte');
  });
  Cloud.init().then(async () => {
    cloudUid = Cloud.user ? Cloud.user.id : null;
    cloudInitDone = true;
    refresh();
    if (Cloud.user) await syncNow(false);
    if (pendingShare) { const t = pendingShare; pendingShare = null; loadShare(t); }
  }).catch(e => console.warn('cloud init', e));
}
window.addEventListener('cloud-ready', initCloud);

/* ===================== Impression ===================== */
function PrintView() {
  const p = cur();
  const weeks = p.deload ? [1, 2, 3, 4] : [1, 2, 3];
  return h('div', { className: 'app-print' },
    h('h1', null, p.name + ' · programme 5/3/1 Beginners'),
    h('p', null, 'Cycle ' + p.cycle + ' · imprimé le ' + new Date().toLocaleDateString('fr-FR') + (p.injuries.length ? ' · blessures : ' + p.injuries.map(i => injLabel(i) + (i.sev === 'legere' ? ' (légère)' : '')).join(', ') : '')),
    h('table', null, h('thead', null, h('tr', null, h('th', null, 'Mouvement'), h('th', null, '1RM'), h('th', null, 'Charge de base'))),
      h('tbody', null, LIFTS.map(l => { const s = slotInfo(l); return h('tr', { key: l }, h('td', null, s.name + (s.kind === 'var' ? ' (remplace ' + MAIN[l].name.toLowerCase() + ')' : '')), h('td', null, s.kind === 'skip' ? 'retiré' : s.rm ? kg(s.rm) : '—'), h('td', null, tmOf(s) ? kg(tmOf(s)) : '—')); }))),
    weeks.map(w => h('section', { key: w, className: 'app-print__week' },
      h('h2', null, WEEKS[w].name + (WEEKS[w].deload ? '' : ' · ' + WEEKS[w].scheme)),
      [0, 1, 2].map(d => h('div', { key: d, className: 'app-print__day' },
        h('h3', null, 'Jour ' + (d + 1)),
        DAYS[d].map(l => {
          const s = slotInfo(l), tm = tmOf(s);
          if (s.kind === 'skip' || !tm || risk(s.stress).lvl === 2) return h('p', { key: l }, s.name + ' : ' + (s.kind === 'skip' ? 'retiré' : !tm ? '1RM manquant' : 'interdit'));
          const pl = planFor(tm, w);
          const rows = [...pl.warmup.map(x => ({ ...x, g: 'Échauffement' })), ...pl.work.map(x => ({ ...x, g: pl.deload ? 'Décharge' : 'Travail' }))];
          return h('div', { key: l }, h('h4', null, s.name + ' · TM ' + kg(tm)),
            h('p', null, rows.map(x => calc.pct(x.pct) + ' ' + calc.setText(x.load, x.reps, x.max)).join(' · ') + (pl.fsl ? ' · FSL ' + kg(pl.fsl.load) + ' 5 × 5' : '')));
        }),
        h('p', null, 'Assistance : ' + (ASSIST.flatMap(c => p.days[d][c].map(it => EX[it.ex].name + ' ' + it.sets + ' × ' + it.reps + unitWord(EX[it.ex]) + (it.ss ? ' (superset ' + it.ss + ')' : ''))).join(', ') || '—')))))));
}

/* ===================== Application ===================== */
function ConfirmSheet(props) {
  const { title, text, ok, danger, resolve } = props;
  return h(DS.BottomSheet, { title, subtitle: text, onClose: () => resolve(false),
    footer: [h(DS.Button, { key: 'ok', variant: danger ? 'danger' : 'primary', size: 'lg', block: true, onClick: () => resolve(true) }, ok || 'Valider'),
      h(DS.Button, { key: 'no', variant: 'ghost', block: true, onClick: () => resolve(false) }, 'Annuler')] });
}
function PromptSheet(props) {
  const { title, label, ok, value, resolve } = props;
  const [v, setV] = useState(value || '');
  const send = () => resolve(v.trim() || null);
  return h(DS.BottomSheet, { title, onClose: () => resolve(null),
    footer: [h(DS.Button, { key: 'ok', variant: 'primary', size: 'lg', block: true, onClick: send, disabled: !v.trim() }, ok || 'Valider'),
      h(DS.Button, { key: 'no', variant: 'ghost', block: true, onClick: () => resolve(null) }, 'Annuler')] },
    h(Field, { label, htmlFor: 'prompt-in' }, h('input', { id: 'prompt-in', className: 'p5-input app-input-wide', autoFocus: true, value: v, maxLength: 60, onChange: e => setV(e.target.value), onKeyDown: e => { if (e.key === 'Enter') send(); } })));
}
function Toast(props) {
  const t = props.toast;
  if (!t) return null;
  return h('div', { className: 'app-toast', role: 'status', 'aria-live': 'polite' }, h('span', null, t.text),
    t.action && h('button', { type: 'button', className: 'app-toast__btn', onClick: () => { t.action.fn(); props.onClose(); } }, t.action.label));
}

function App() {
  useStore();
  const [tab, setTab] = useState('seance');
  const [sheet, setSheet] = useState(null);
  const [toast, setToast] = useState(null);
  const [printing, setPrinting] = useState(false);
  const timer = DS.useRestTimer();
  const mainRef = useRef(null);
  const fileRef = useRef(null);
  const toastTimer = useRef(null);
  TIMER = timer;

  UI.toast = (text, action) => {
    clearTimeout(toastTimer.current);
    setToast({ text, action: action && action.fn ? action : null });
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 3200);
  };
  UI.open = s => setSheet(s);
  UI.close = () => setSheet(null);
  UI.tab = t => { setTab(t); if (mainRef.current) mainRef.current.scrollTop = 0; };
  UI.scrollTop = () => { if (mainRef.current) mainRef.current.scrollTo({ top: 0, behavior: 'smooth' }); };
  UI.ask = o => new Promise(res => { const prev = sheet; setSheet({ type: 'confirm', ...o, resolve: v => { setSheet(v ? null : prev); res(v); } }); });
  UI.prompt = o => new Promise(res => { const prev = sheet; setSheet({ type: 'prompt', ...o, resolve: v => { setSheet(v ? null : prev); res(v); } }); });
  UI.pickFile = () => fileRef.current && fileRef.current.click();
  UI.print = () => setPrinting(true);

  useEffect(() => { applyTheme(); });
  useEffect(() => {
    if (!printing) return undefined;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const t = setTimeout(() => window.print(), 50);
    return () => { clearTimeout(t); window.removeEventListener('afterprint', done); };
  }, [printing]);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') setSheet(s => { if (s && s.resolve) s.resolve(false); return null; }); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const screens = { seance: Seance, cycle: Cycle, records: Records, reglages: Reglages };
  let sheetEl = null;
  if (sheet) {
    const t = sheet.type;
    sheetEl = t === 'menu' ? h(MenuSheet)
      : t === 'library' ? h(LibrarySheet, { d: sheet.d })
      : t === 'item' ? h(ItemSheet, { d: sheet.d, uid: sheet.uid })
      : t === 'assist-more' ? h(AssistMoreSheet, { d: sheet.d })
      : t === 'cycle-end' ? h(CycleEnd)
      : t === 'injury-add' ? h(InjuryAddSheet)
      : t === 'account' ? h(AccountSheet)
      : t === 'share' ? h(ShareSheet)
      : t === 'shared' ? h(SharedSheet, { share: sheet.share })
      : t === 'confirm' ? h(ConfirmSheet, sheet)
      : t === 'prompt' ? h(PromptSheet, sheet)
      : null;
  }
  return h(Fragment, null,
    h(DS.AppShell, {
      tab, onTab: t => UI.tab(t), mainRef,
      timer: h(DS.RestTimer, { state: timer.state, remaining: timer.remaining, duration: timer.duration, next: timer.next, nextLoad: timer.nextLoad, onAdjust: timer.adjust, onPreset: timer.preset, onStop: timer.stop }),
      sheet: h(Fragment, null, sheetEl, h(Toast, { toast, onClose: () => setToast(null) })),
    }, h(screens[tab] || Seance, { key: tab + state.activeId })),
    printing && h(PrintView),
    h('input', { ref: fileRef, type: 'file', accept: 'application/json,.json', hidden: true, onChange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); } }));
}

applyTheme();
ReactDOM.createRoot(document.getElementById('app')).render(h(App));
if (window.Cloud) initCloud();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
console.info('Programme 5/3/1 v' + APP_VERSION);
})();
