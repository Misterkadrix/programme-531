/* @ds-bundle: {"format":4,"namespace":"Programme531","components":[{"name":"Badge531"},{"name":"Icon"},{"name":"Button"},{"name":"IconButton"},{"name":"Segmented"},{"name":"Stepper"},{"name":"Switch"},{"name":"StatusTag"},{"name":"SetCheck"},{"name":"PlateLoad"},{"name":"SetRow"},{"name":"MaxSetInput"},{"name":"FslRow"},{"name":"MovementCard"},{"name":"RestTimer"},{"name":"ScreenHeader"},{"name":"TabBar"},{"name":"AppShell"},{"name":"BottomSheet"},{"name":"ListRow"},{"name":"FamilyCounter"},{"name":"AssistanceItem"},{"name":"SupersetGroup"},{"name":"AssistanceSection"},{"name":"LibrarySheet"},{"name":"ActionMenu"},{"name":"CycleWeek"},{"name":"CycleEndSheet"},{"name":"RecordHero"},{"name":"RecordTable"},{"name":"OneRmField"},{"name":"InjuryCard"},{"name":"EcranSeance"},{"name":"EcranCycle"},{"name":"EcranRecords"},{"name":"EcranReglages"}]} */
(function () {
  'use strict';
  var React = window.React;
  var h = React.createElement;
  var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef;
  var NB = ' ';

  function cx() { var o = []; for (var i = 0; i < arguments.length; i++) if (arguments[i]) o.push(arguments[i]); return o.join(' '); }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function omit(o, keys) { var r = {}; Object.keys(o).forEach(function (k) { if (keys.indexOf(k) < 0) r[k] = o[k]; }); return r; }
  var uid = 0; function useId(prefix) { var r = useRef(null); if (r.current === null) r.current = (prefix || 'p5') + '-' + (++uid); return r.current; }
  function useControlled(value, initial) { var s = useState(initial); return value !== undefined ? [value, function () {}] : s; }

  /* ------------------------------------------------------------------ *
   * Règles du programme (inchangées)                                     *
   * ------------------------------------------------------------------ */
  var WARMUP = [[0.40, 5], [0.50, 5], [0.60, 3]];
  var WEEKS = {
    1: { name: 'Semaine 1', scheme: '5/5/5+', work: [[0.65, 5], [0.75, 5], [0.85, 5]] },
    2: { name: 'Semaine 2', scheme: '3/3/3+', work: [[0.70, 3], [0.80, 3], [0.90, 3]] },
    3: { name: 'Semaine 3', scheme: '5/3/1+', work: [[0.75, 5], [0.85, 3], [0.95, 1]] },
    4: { name: 'Décharge', scheme: '40/50/60', work: [[0.40, 5], [0.50, 5], [0.60, 5]], deload: true }
  };
  var LIFTS = {
    squat: { key: 'squat', name: 'Squat', lower: true },
    bench: { key: 'bench', name: 'Développé couché', lower: false },
    deadlift: { key: 'deadlift', name: 'Soulevé de terre', lower: true },
    press: { key: 'press', name: 'Développé militaire debout', lower: false }
  };
  var DAYS = { 1: ['squat', 'bench'], 2: ['deadlift', 'press'], 3: ['bench', 'squat'] };
  var PROGRESSION = { lower: [2.5, 5], upper: [1.25, 2.5] };
  var ROUNDING = [1, 1.25, 2, 2.5, 5];
  var PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
  var REST = { warmup: 60, work: 180, fsl: 120, assistance: 60 };
  var REST_PRESETS = [60, 90, 120, 180, 240];

  function r3(x) { return Math.round(x * 1000) / 1000; }
  function mround(x, step) { return r3(Math.round(x / step + 1e-9) * step); }
  function fmt(n) { return (Math.round(n * 100) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }); }
  function fmt1(n) { return n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function pct(p) { return Math.round(p * 100) + NB + '%'; }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function kg(n) { return fmt(n) + NB + 'kg'; }
  function setText(load, reps, plus) { return fmt(load) + NB + 'kg × ' + reps + (plus ? '+' : ''); }

  var calc = {
    WARMUP: WARMUP, WEEKS: WEEKS, LIFTS: LIFTS, DAYS: DAYS, PROGRESSION: PROGRESSION, ROUNDING: ROUNDING, PLATES: PLATES, REST: REST, REST_PRESETS: REST_PRESETS,
    mround: mround,
    /* Charge de base : 90 % du 1RM, arrondie au pas choisi. */
    tm: function (oneRm, step) { return mround(oneRm * 0.9, step || 2.5); },
    load: function (tm, p, step) { return mround(tm * p, step || 2.5); },
    /* La séance d'un mouvement pour une semaine du cycle. */
    session: function (tm, week, step) {
      step = step || 2.5; var w = WEEKS[week] || WEEKS[1];
      var work = w.work.map(function (s, i) { return { pct: s[0], reps: s[1], load: mround(tm * s[0], step), max: !w.deload && i === 2 }; });
      return {
        deload: !!w.deload,
        warmup: w.deload ? [] : WARMUP.map(function (s) { return { pct: s[0], reps: s[1], load: mround(tm * s[0], step) }; }),
        work: work,
        fsl: w.deload ? null : { pct: work[0].pct, load: work[0].load, sets: 5, reps: 5 }
      };
    },
    /* 1RM estimé = charge × reps × 0,0333 + charge */
    e1rm: function (load, reps) { return load * reps * 0.0333 + load; },
    /* Disques par côté d'une barre (20 kg par défaut), du plus lourd au plus léger. */
    plates: function (load, bar, inventory) {
      bar = bar || 20; inventory = inventory || PLATES;
      var side = r3((load - bar) / 2), out = [];
      if (side <= 0) return { perSide: [], rest: 0, belowBar: load < bar };
      inventory.forEach(function (p) { while (side >= p - 1e-9) { out.push(p); side = r3(side - p); } });
      return { perSide: out, rest: side, belowBar: false };
    },
    fmt: fmt, fmt1: fmt1, pct: pct, mmss: mmss, kg: kg, setText: setText
  };

  /* ------------------------------------------------------------------ *
   * Données d'exemple (fictives) : Alex, cycle 1, semaine 1, jour 2       *
   * ------------------------------------------------------------------ */
  var demo = {
    athlete: 'Alex', cycle: 1, week: 1, day: 2, step: 2.5,
    oneRm: { squat: 120, bench: 80, deadlift: 150, press: 60 },
    progression: { lower: 5, upper: 2.5 },
    injury: { zone: 'Genou', side: 'gauche', severity: 'legere' },
    status: { deadlift: { kind: 'prudence', text: 'Prudence · genou gauche' } },
    best: { squat: 124, bench: 82.7, deadlift: 155, press: 62 },
    assistance: [
      { id: 'dev-epaules', name: 'Développé épaules haltères assis', family: 'push', sets: 3, reps: 10, superset: 'A1' },
      { id: 'tirage-vertical', name: 'Tirage vertical', family: 'pull', sets: 4, reps: 10, superset: 'A2' },
      { id: 'elevations', name: 'Élévations latérales', family: 'push', sets: 3, reps: 15, superset: 'B1' },
      { id: 'face-pull', name: 'Face pull', family: 'pull', sets: 3, reps: 15, superset: 'B2' },
      { id: 'releve-jambes', name: 'Relevé de jambes suspendu', family: 'jambe', sets: 3, reps: 10 },
      { id: 'pallof', name: 'Pallof press', family: 'jambe', sets: 3, reps: 12 }
    ],
    suggestion: ['releve-jambes', 'pallof'],
    library: [
      { id: 'dev-epaules', name: 'Développé épaules haltères assis', family: 'push', gear: 'Haltères' },
      { id: 'elevations', name: 'Élévations latérales', family: 'push', gear: 'Haltères' },
      { id: 'dips', name: 'Dips', family: 'push', gear: 'Barres parallèles' },
      { id: 'pompes', name: 'Pompes', family: 'push', gear: 'Poids du corps' },
      { id: 'incline', name: 'Développé incliné haltères', family: 'push', gear: 'Haltères' },
      { id: 'triceps', name: 'Extensions triceps à la poulie', family: 'push', gear: 'Poulie' },
      { id: 'face-pull', name: 'Face pull', family: 'pull', gear: 'Poulie' },
      { id: 'tirage-vertical', name: 'Tirage vertical', family: 'pull', gear: 'Poulie' },
      { id: 'rowing', name: 'Rowing haltère un bras', family: 'pull', gear: 'Haltère' },
      { id: 'tractions', name: 'Tractions', family: 'pull', gear: 'Poids du corps' },
      { id: 'curl', name: 'Curl biceps haltères', family: 'pull', gear: 'Haltères' },
      { id: 'releve-jambes', name: 'Relevé de jambes suspendu', family: 'jambe', gear: 'Barre fixe' },
      { id: 'pallof', name: 'Pallof press', family: 'jambe', gear: 'Poulie' },
      { id: 'fentes', name: 'Fentes bulgares', family: 'jambe', gear: 'Haltères', status: { kind: 'prudence', text: 'Prudence · genou gauche' } },
      { id: 'box-jump', name: 'Sauts sur box', family: 'jambe', gear: 'Box', status: { kind: 'interdit', text: 'Interdit · genou gauche' } },
      { id: 'leg-ext', name: 'Leg extension', family: 'jambe', gear: 'Machine', status: { kind: 'interdit', text: 'Interdit · genou gauche' } },
      { id: 'hip-thrust', name: 'Hip thrust', family: 'jambe', gear: 'Barre' },
      { id: 'planche', name: 'Gainage planche', family: 'jambe', gear: 'Poids du corps' }
    ],
    records: {
      squat: [{ reps: 1, load: 120, date: '6 oct.' }, { reps: 5, load: 100, date: '12 nov.' }, { reps: 7, load: 92.5, date: '1 déc.' }],
      bench: [{ reps: 1, load: 80, date: '6 oct.' }, { reps: 5, load: 67.5, date: '12 nov.' }, { reps: 9, load: 60, date: '1 déc.' }],
      deadlift: [{ reps: 1, load: 150, date: '6 oct.' }, { reps: 5, load: 120, date: '10 nov.' }, { reps: 8, load: 115, date: '17 nov.' }],
      press: [{ reps: 1, load: 60, date: '6 oct.' }, { reps: 6, load: 45, date: '10 nov.' }, { reps: 8, load: 42.5, date: '4 déc.' }]
    },
    athletes: [
      { name: 'Alex', sub: 'Cycle 1 · semaine 1 · jour 2' },
      { name: 'Sam', sub: 'Cycle 3 · semaine 2 · jour 1' },
      { name: 'Léa', sub: 'Cycle 2 · décharge' }
    ]
  };

  /* ------------------------------------------------------------------ *
   * Icônes : trait de 2 px, 24 × 24, bouts arrondis                       *
   * ------------------------------------------------------------------ */
  var DOT = { fill: 'currentColor', stroke: 'none' };
  var ICONS = {
    check: [['path', { d: 'M5 12.5l4.5 4.5L19 7' }]],
    plus: [['path', { d: 'M12 5v14M5 12h14' }]],
    minus: [['path', { d: 'M5 12h14' }]],
    close: [['path', { d: 'M6 6l12 12M18 6L6 18' }]],
    more: [['circle', Object.assign({ cx: 5, cy: 12, r: 1.9 }, DOT)], ['circle', Object.assign({ cx: 12, cy: 12, r: 1.9 }, DOT)], ['circle', Object.assign({ cx: 19, cy: 12, r: 1.9 }, DOT)]],
    'chevron-right': [['path', { d: 'M9 6l6 6-6 6' }]],
    'chevron-down': [['path', { d: 'M6 9l6 6 6-6' }]],
    barbell: [['path', { d: 'M2.5 12h2M19.5 12h2M8.5 12h7M5.5 8v8M8.5 6v12M15.5 6v12M18.5 8v8' }]],
    calendar: [['rect', { x: 3, y: 5, width: 18, height: 16, rx: 2 }], ['path', { d: 'M3 10h18M8 3v4M16 3v4' }]],
    trophy: [['path', { d: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5.5A2.5 2.5 0 0 0 8 10.5M16 6h2.5A2.5 2.5 0 0 1 16 10.5M12 13v5M8 21h8' }]],
    sliders: [['path', { d: 'M4 7h9M17 7h3M4 17h3M11 17h9' }], ['circle', { cx: 15, cy: 7, r: 2 }], ['circle', { cx: 9, cy: 17, r: 2 }]],
    forbidden: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M6 6l12 12' }]],
    caution: [['path', { d: 'M12 4L21 19.5H3z' }], ['path', { d: 'M12 10v4.5M12 17.2v.3' }]],
    swap: [['path', { d: 'M4 8h13l-3.5-3.5M20 16H7l3.5 3.5' }]],
    search: [['circle', { cx: 11, cy: 11, r: 6.5 }], ['path', { d: 'M20 20l-4.2-4.2' }]],
    link: [['path', { d: 'M9.5 14.5l5-5M11 6.6l1.3-1.3a4 4 0 0 1 5.7 5.7L16.7 12.3M13 17.4l-1.3 1.3a4 4 0 0 1-5.7-5.7l1.3-1.3' }]],
    user: [['circle', { cx: 12, cy: 8, r: 4 }], ['path', { d: 'M4.5 20.5a7.5 7.5 0 0 1 15 0' }]],
    share: [['path', { d: 'M12 15V3.5M8 7.5l4-4 4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7' }]],
    download: [['path', { d: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14' }]],
    upload: [['path', { d: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M5 20h14' }]],
    print: [['path', { d: 'M7 9V3.5h10V9M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2' }], ['rect', { x: 7, y: 14, width: 10, height: 7, rx: 1 }]],
    mail: [['rect', { x: 3, y: 5, width: 18, height: 14, rx: 2 }], ['path', { d: 'M3.5 6.5l8.5 6 8.5-6' }]],
    moon: [['path', { d: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z' }]],
    copy: [['rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }], ['path', { d: 'M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3' }]],
    edit: [['path', { d: 'M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z' }]],
    trash: [['path', { d: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3' }]],
    device: [['rect', { x: 7, y: 2.5, width: 10, height: 19, rx: 2 }], ['path', { d: 'M11 18h2' }]],
    timer: [['circle', { cx: 12, cy: 13, r: 8 }], ['path', { d: 'M12 9v4l2.5 2.5M9.5 2.5h5' }]],
    skip: [['path', { d: 'M6 5.5l9 6.5-9 6.5z' }], ['path', { d: 'M18 5.5v13' }]]
  };

  function Icon(p) {
    var spec = ICONS[p.name] || [], s = p.size || 24;
    return h('svg', {
      className: cx('p5-icon', p.className), width: s, height: s, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: p.strokeWidth || 2, strokeLinecap: 'round', strokeLinejoin: 'round', focusable: 'false',
      'aria-hidden': p.title ? undefined : true, role: p.title ? 'img' : undefined, 'aria-label': p.title
    }, spec.map(function (e, i) { return h(e[0], Object.assign({ key: i }, e[1])); }));
  }

  /* ------------------------------------------------------------------ *
   * Identité et actions                                                  *
   * ------------------------------------------------------------------ */
  function Badge531(p) {
    return h('span', { className: cx('p5-badge', 'p5-badge--' + (p.size || 'md'), p.className), role: 'img', 'aria-label': '5/3/1' }, '5/3/1');
  }

  function Button(p) {
    var rest = omit(p, ['variant', 'size', 'icon', 'iconRight', 'block', 'className', 'children']);
    return h('button', Object.assign({ type: 'button', className: cx('p5-btn', 'p5-btn--' + (p.variant || 'secondary'), p.size === 'lg' && 'p5-btn--lg', p.size === 'sm' && 'p5-btn--sm', p.block && 'p5-btn--block', p.className) }, rest),
      p.icon && h(Icon, { name: p.icon, size: 20 }), p.children, p.iconRight && h(Icon, { name: p.iconRight, size: 20 }));
  }

  function IconButton(p) {
    var rest = omit(p, ['icon', 'label', 'variant', 'className', 'size']);
    return h('button', Object.assign({ type: 'button', className: cx('p5-iconbtn', 'p5-iconbtn--' + (p.variant || 'ghost'), p.className), 'aria-label': p.label, title: p.label }, rest), h(Icon, { name: p.icon, size: p.size || 24 }));
  }

  function Segmented(p) {
    var first = p.options[0] && p.options[0].value;
    var st = useControlled(p.value, p.defaultValue !== undefined ? p.defaultValue : first), value = st[0];
    function pick(v) { st[1](v); if (p.onChange) p.onChange(v); }
    return h('div', { role: 'radiogroup', 'aria-label': p.label, className: cx('p5-seg', p.block && 'p5-seg--block', p.scroll && 'p5-seg--scroll', p.className) },
      p.options.map(function (o) {
        var on = o.value === value;
        return h('button', { key: o.value, type: 'button', role: 'radio', 'aria-checked': on, className: cx('p5-seg__opt', on && 'is-on'), onClick: function () { pick(o.value); } }, o.label);
      }));
  }

  function Stepper(p) {
    var step = p.step || 1, min = p.min != null ? p.min : 0, max = p.max != null ? p.max : 999;
    var st = useControlled(p.value, p.defaultValue != null ? p.defaultValue : min), v = st[0];
    function set(n) { n = r3(Math.min(max, Math.max(min, n))); st[1](n); if (p.onChange) p.onChange(n); }
    var show = p.format ? p.format(v) : fmt(v);
    return h('div', { className: cx('p5-stepper', p.size === 'sm' && 'p5-stepper--sm', p.className), role: 'group', 'aria-label': p.label },
      h('button', { type: 'button', className: 'p5-stepper__btn', 'aria-label': p.decLabel || ('Moins ' + (p.format ? p.format(step) : fmt(step))), disabled: v <= min, onClick: function () { set(v - step); } }, h(Icon, { name: 'minus' })),
      h('output', { className: 'p5-stepper__val', 'aria-live': 'polite' }, h('span', { className: 'p5-stepper__n' }, show), p.unit && h('span', { className: 'p5-stepper__unit' }, p.unit)),
      h('button', { type: 'button', className: 'p5-stepper__btn', 'aria-label': p.incLabel || ('Plus ' + (p.format ? p.format(step) : fmt(step))), disabled: v >= max, onClick: function () { set(v + step); } }, h(Icon, { name: 'plus' })));
  }

  function Switch(p) {
    var st = useControlled(p.checked, !!p.defaultChecked), on = st[0];
    return h('button', { type: 'button', role: 'switch', 'aria-checked': on, className: cx('p5-switch', on && 'is-on', p.className), onClick: function () { st[1](!on); if (p.onChange) p.onChange(!on); } },
      h('span', { className: 'p5-switch__txt' }, h('span', { className: 'p5-switch__label' }, p.label), p.sub && h('span', { className: 'p5-switch__sub' }, p.sub)),
      h('span', { className: 'p5-switch__track', 'aria-hidden': true }, h('span', { className: 'p5-switch__thumb' })));
  }

  var TAGS = {
    interdit: { icon: 'forbidden', text: 'Interdit' }, prudence: { icon: 'caution', text: 'Prudence' }, variante: { icon: 'swap', text: 'Variante' },
    fait: { icon: 'check', text: 'Fait' }, cible: { icon: 'check', text: 'Dans la cible' }, record: { icon: 'trophy', text: 'Record' },
    aujourdhui: { icon: null, text: "Aujourd'hui" }, encours: { icon: null, text: 'En cours' }, neutre: { icon: null, text: '' }
  };
  function StatusTag(p) {
    var t = TAGS[p.kind] || TAGS.neutre;
    return h('span', { className: cx('p5-tag', 'p5-tag--' + (p.kind || 'neutre'), p.className) }, t.icon && h(Icon, { name: t.icon, size: 16, strokeWidth: 2.4 }), h('span', null, p.children != null ? p.children : t.text));
  }

  /* ------------------------------------------------------------------ *
   * Séance                                                               *
   * ------------------------------------------------------------------ */
  function SetCheck(p) {
    var size = p.size || 'lg';
    return h('button', {
      type: 'button', role: 'checkbox', 'aria-checked': !!p.checked, 'aria-label': p.label,
      className: cx('p5-check', 'p5-check--' + size, p.checked && 'is-on', p.emphasis && 'is-next', p.className),
      onClick: function () { if (p.onChange) p.onChange(!p.checked); }
    }, p.checked ? h(Icon, { name: 'check', size: size === 'lg' ? 30 : 24, strokeWidth: 3 }) : (p.hint != null ? h('span', { className: 'p5-check__hint' }, p.hint) : null));
  }

  var PLATE_H = { 25: 38, 20: 35, 15: 31, 10: 27, 5: 23 };
  function PlateLoad(p) {
    var bar = p.bar || 20, res = calc.plates(p.load, bar, p.plates);
    if (res.belowBar) return h('div', { className: 'p5-plates' }, 'Moins que la barre de ' + kg(bar));
    if (!res.perSide.length) return h('div', { className: 'p5-plates' }, h('span', { className: 'p5-plates__label' }, 'Barre seule'), kg(bar));
    var label = 'Par côté : ' + res.perSide.map(fmt).join(' + ') + NB + 'kg' + (res.rest ? ', il manque ' + kg(res.rest) + ' par côté' : '');
    return h('div', { className: cx('p5-plates', p.className), role: 'img', 'aria-label': label },
      h('span', { className: 'p5-plates__label' }, 'Par côté'),
      h('span', { className: 'p5-plates__sleeve', 'aria-hidden': true }),
      res.perSide.map(function (w, i) { return h('span', { key: i, className: 'p5-plate', style: { height: (PLATE_H[w] || 21) + 'px' } }, fmt(w)); }),
      res.rest > 0 && h('span', { className: 'p5-plates__rest' }, '+ ' + kg(res.rest) + ' manquants'));
  }

  function SetRow(p) {
    var state = p.checked ? 'fait' : (p.current ? 'en-cours' : 'a-faire');
    var size = state === 'en-cours' ? 'charge-hero' : (state === 'fait' ? 'chiffre' : 'charge');
    var desc = p.label + ', ' + setText(p.load, p.reps, p.plus);
    return h('div', { className: cx('p5-set', 'p5-set--' + state, p.kind === 'max' && 'p5-set--max', p.className) },
      h('div', { className: 'p5-set__body' },
        h('div', { className: 'p5-set__label' },
          h('span', { className: 'p5-set__name' }, p.label),
          p.percent != null && h('span', { className: 'p5-set__pct' }, pct(p.percent)),
          state === 'en-cours' && h('span', { className: 'p5-set__now' }, 'Maintenant')),
        h('div', { className: cx('p5-set__load', size) },
          h('span', { className: 'p5-set__kg' }, fmt(p.load)), h('span', { className: 'p5-set__unit' }, 'kg'),
          h('span', { className: 'p5-set__x', 'aria-hidden': true }, '×'), h('span', { className: 'p5-set__reps' }, p.reps),
          p.plus && h('span', { className: 'p5-set__plus' }, '+')),
        p.showPlates !== false && state !== 'fait' && h(PlateLoad, { load: p.load, bar: p.bar }),
        p.children),
      h(SetCheck, { checked: p.checked, size: state === 'fait' ? 'md' : 'lg', emphasis: state === 'en-cours', onChange: p.onCheck, label: (p.checked ? 'Décocher ' : 'Cocher ') + desc }));
  }

  function MaxSetInput(p) {
    var e = calc.e1rm(p.load, p.reps);
    var up = p.best != null && e > p.best + 1e-9;
    return h('div', { className: 'p5-maxset' },
      h('div', { className: 'p5-maxset__in' },
        h('span', { className: 'p5-maxset__lbl' }, 'Reps faites'),
        h(Stepper, { value: p.reps, min: 0, max: 30, onChange: p.onReps, label: 'Reps faites à la série max', decLabel: 'Une rep de moins', incLabel: 'Une rep de plus', format: function (n) { return String(n); } })),
      h('div', { className: 'p5-maxset__out', 'aria-live': 'polite' },
        h('span', { className: 'p5-maxset__lbl' }, '1RM estimé'),
        h('span', { className: 'p5-maxset__e chiffre' }, fmt1(e), h('span', { className: 'p5-unit' }, NB + 'kg')),
        p.best != null && h('span', { className: cx('p5-maxset__delta', up && 'is-up') }, up ? '+' + fmt1(e - p.best) + NB + 'kg : nouveau record' : 'Record : ' + fmt1(p.best) + NB + 'kg'),
        p.reps < p.target && h('span', { className: 'p5-maxset__delta' }, 'Moins que les ' + p.target + ' prévues')),
      p.saved && h('div', { className: 'p5-maxset__saved' }, h(Icon, { name: 'check', size: 18 }), 'Ajouté aux records : ' + setText(p.load, p.reps)));
  }

  function FslRow(p) {
    var n = p.sets || 5, reps = p.reps || 5, done = p.done || [];
    var count = done.filter(Boolean).length, all = count === n, current = p.active && !all;
    var firstOpen = done.indexOf(false) < 0 ? done.length : done.indexOf(false);
    return h('div', { className: cx('p5-fsl', current && 'is-current', all && 'is-done') },
      h('div', { className: 'p5-set__label' },
        h('span', { className: 'p5-set__name' }, 'FSL · ' + n + ' × ' + reps),
        p.percent != null && h('span', { className: 'p5-set__pct' }, pct(p.percent)),
        current && h('span', { className: 'p5-set__now' }, 'Maintenant'),
        h('span', { className: 'p5-fsl__count' }, count + ' / ' + n)),
      h('div', { className: cx('p5-set__load', all ? 'chiffre' : (current ? 'charge-hero' : 'charge')) },
        h('span', { className: 'p5-set__kg' }, fmt(p.load)), h('span', { className: 'p5-set__unit' }, 'kg'),
        h('span', { className: 'p5-set__x', 'aria-hidden': true }, '×'), h('span', { className: 'p5-set__reps' }, reps)),
      !all && h(PlateLoad, { load: p.load }),
      h('div', { className: 'p5-fsl__boxes' }, range(n).map(function (i) {
        return h(SetCheck, { key: i, checked: !!done[i], hint: i + 1, emphasis: current && i === firstOpen, label: 'Série FSL ' + (i + 1) + ' sur ' + n + ', ' + setText(p.load, reps), onChange: function () { if (p.onToggle) p.onToggle(i); } });
      })));
  }

  function MovementCard(p) {
    var step = p.step || 2.5, week = p.week || 1;
    var lift = LIFTS[p.lift] || { name: p.name || '' };
    var name = p.name || lift.name;
    var tm = p.tm != null ? p.tm : calc.tm(p.oneRm, step);
    var plan = calc.session(tm, week, step);
    var init = p.initial || {};
    var sw = useState(init.warmup || [false, false, false]), warm = sw[0];
    var sk = useState(init.work || [false, false, false]), work = sk[0];
    var sf = useState(init.fsl || [false, false, false, false, false]), fsl = sf[0];
    var sr = useState(init.maxReps != null ? init.maxReps : plan.work[2].reps), reps = sr[0];
    var so = useState(false), openWarm = so[0];

    function flat(w, k, f) {
      var l = [];
      plan.warmup.forEach(function (s, i) { l.push({ group: 'warmup', i: i, done: !!w[i], load: s.load, reps: s.reps }); });
      plan.work.forEach(function (s, i) { l.push({ group: 'work', i: i, done: !!k[i], load: s.load, reps: s.reps, plus: s.max }); });
      if (plan.fsl) for (var j = 0; j < 5; j++) l.push({ group: 'fsl', i: j, done: !!f[j], load: plan.fsl.load, reps: 5 });
      return l;
    }
    var all = flat(warm, work, fsl);
    var doneCount = all.filter(function (x) { return x.done; }).length;
    var open = all.filter(function (x) { return !x.done; })[0];
    useEffect(function () { if (p.onProgress) p.onProgress({ done: doneCount, total: all.length }); }, [doneCount]);

    function isCurrent(g, i) { return !!(p.active && open && open.group === g && open.i === i); }
    function toggle(g, i, val) {
      var nw = warm, nk = work, nf = fsl;
      if (g === 'warmup') { nw = warm.slice(); nw[i] = val; sw[1](nw); }
      if (g === 'work') { nk = work.slice(); nk[i] = val; sk[1](nk); }
      if (g === 'fsl') { nf = fsl.slice(); nf[i] = val; sf[1](nf); }
      var nx = flat(nw, nk, nf).filter(function (x) { return !x.done; })[0];
      if (p.onSetChange) p.onSetChange({ lift: p.lift, group: g, index: i, checked: val, reps: g === 'work' && i === 2 ? reps : undefined,
        next: nx ? setText(nx.load, nx.reps, nx.plus) : null, nextLoad: nx ? nx.load : null, complete: !nx });
    }
    function count(a) { return a.filter(Boolean).length + ' / ' + a.length; }
    var warmDone = warm.every(Boolean);

    return h('article', { className: cx('p5-move', p.active && 'is-active', p.className), 'aria-label': name },
      h('header', { className: 'p5-move__head' },
        h('div', { className: 'p5-move__titles' },
          h('h2', { className: 'mouvement p5-move__name' }, name),
          h('div', { className: 'p5-move__meta' }, (p.equipment || 'Barre') + ' · TM ' + kg(tm) + (p.oneRm ? ' · 1RM ' + kg(p.oneRm) : ''))),
        p.status && h(StatusTag, { kind: p.status.kind }, p.status.text)),
      p.variantOf && h('p', { className: 'p5-move__variant' }, h(Icon, { name: 'swap', size: 18 }), 'Remplace ' + p.variantOf),
      plan.warmup.length > 0 && h('section', { className: 'p5-move__group' },
        h('h3', { className: 'p5-group etiquette' }, h('span', null, 'Échauffement'), h('span', { className: 'p5-group__count' }, count(warm))),
        warmDone && !openWarm
          ? h('button', { type: 'button', className: 'p5-collapsed', 'aria-expanded': false, onClick: function () { so[1](true); } },
              h(Icon, { name: 'check', size: 20, strokeWidth: 2.5 }), h('span', { className: 'p5-collapsed__loads' }, plan.warmup.map(function (s) { return fmt(s.load); }).join(' · ') + NB + 'kg'), h('span', { className: 'p5-collapsed__more' }, 'Afficher'))
          : plan.warmup.map(function (s, i) {
              return h(SetRow, { key: 'w' + i, label: 'Échauffement ' + (i + 1), percent: s.pct, load: s.load, reps: s.reps, checked: warm[i], current: isCurrent('warmup', i), onCheck: function (v) { toggle('warmup', i, v); } });
            })),
      h('section', { className: 'p5-move__group' },
        h('h3', { className: 'p5-group etiquette' }, h('span', null, plan.deload ? 'Décharge' : 'Travail'), h('span', { className: 'p5-group__count' }, count(work))),
        plan.work.map(function (s, i) {
          var showMax = s.max && (isCurrent('work', i) || work[i]);
          return h(SetRow, { key: 'k' + i, kind: s.max ? 'max' : 'work', label: s.max ? 'Série max' : 'Série ' + (i + 1), percent: s.pct, load: s.load, reps: s.reps, plus: s.max, checked: work[i], current: isCurrent('work', i), onCheck: function (v) { toggle('work', i, v); } },
            showMax ? h(MaxSetInput, { load: s.load, target: s.reps, reps: reps, onReps: sr[1], best: p.best, saved: work[i] }) : null);
        })),
      plan.fsl && h('section', { className: 'p5-move__group' },
        h(FslRow, { load: plan.fsl.load, percent: plan.fsl.pct, done: fsl, active: !!(p.active && open && open.group === 'fsl'), onToggle: function (i) { toggle('fsl', i, !fsl[i]); } })));
  }

  /* ------------------------------------------------------------------ *
   * Minuteur de repos                                                    *
   * ------------------------------------------------------------------ */
  function useRestTimer() {
    var s = useState({ end: null, dur: REST.work, next: null, nextLoad: null }), st = s[0], set = s[1];
    var n = useState(Date.now()), now = n[0];
    useEffect(function () {
      if (!st.end) return undefined;
      var t = setInterval(function () { n[1](Date.now()); }, 250);
      return function () { clearInterval(t); };
    }, [st.end]);
    var remaining = st.end ? Math.max(0, Math.ceil((st.end - now) / 1000)) : 0;
    var state = !st.end ? 'pret' : (remaining > 0 ? 'en-cours' : 'fini');
    var was = useRef(state);
    useEffect(function () {
      if (state === 'fini' && was.current !== 'fini' && navigator.vibrate) { try { navigator.vibrate([200, 100, 200]); } catch (e) { /* rien */ } }
      was.current = state;
    }, [state]);
    return {
      state: state, remaining: remaining, duration: st.dur, next: st.next, nextLoad: st.nextLoad,
      start: function (dur, next, nextLoad, remainingOverride) { var t = Date.now(); n[1](t); set({ end: t + (remainingOverride != null ? remainingOverride : dur) * 1000, dur: dur, next: next || null, nextLoad: nextLoad || null }); },
      adjust: function (delta) { set(function (o) { return o.end ? Object.assign({}, o, { end: Math.max(Date.now(), o.end + delta * 1000), dur: Math.max(15, o.dur + delta) }) : o; }); },
      preset: function (dur) { var t = Date.now(); n[1](t); set(function (o) { return Object.assign({}, o, { end: t + dur * 1000, dur: dur }); }); },
      stop: function () { set(function (o) { return Object.assign({}, o, { end: null }); }); }
    };
  }

  function RestTimer(p) {
    var state = p.state || 'en-cours';
    var ex = useState(!!p.expanded), expanded = ex[0];
    if (state === 'pret') return null;
    var progress = state === 'fini' ? 1 : (p.duration ? Math.min(1, 1 - p.remaining / p.duration) : 0);
    var plates = p.nextLoad != null ? calc.plates(p.nextLoad).perSide : [];
    return h('section', { className: cx('p5-timer', 'p5-timer--' + state, p.className), 'aria-label': 'Minuteur de repos' },
      h('div', { className: 'p5-timer__bar', 'aria-hidden': true }, h('span', { style: { transform: 'scaleX(' + progress + ')' } })),
      h('div', { className: 'p5-timer__row' },
        h('button', { type: 'button', className: 'p5-timer__time', 'aria-expanded': expanded, onClick: function () { ex[1](!expanded); },
          'aria-label': (state === 'fini' ? 'Repos terminé' : 'Repos, ' + mmss(p.remaining) + ' restant') + '. Changer la durée' },
          h('span', { className: 'p5-timer__lbl' }, state === 'fini' ? 'Repos terminé' : 'Repos'),
          h('span', { className: 'minuteur', role: 'timer' }, mmss(state === 'fini' ? 0 : p.remaining))),
        state === 'fini'
          ? h('div', { className: 'p5-timer__done' }, h('span', { className: 'p5-timer__go' }, 'À toi'), h(IconButton, { icon: 'close', label: 'Fermer le minuteur', onClick: p.onStop }))
          : h('div', { className: 'p5-timer__actions' },
              h('button', { type: 'button', className: 'p5-timer__btn', onClick: function () { if (p.onAdjust) p.onAdjust(-15); }, 'aria-label': 'Retirer 15 secondes' }, '−15 s'),
              h('button', { type: 'button', className: 'p5-timer__btn', onClick: function () { if (p.onAdjust) p.onAdjust(15); }, 'aria-label': 'Ajouter 15 secondes' }, '+15 s'),
              h('button', { type: 'button', className: 'p5-timer__btn p5-timer__skip', onClick: p.onStop }, 'Passer'))),
      p.next && h('div', { className: 'p5-timer__next' }, h('span', null, 'Ensuite '), h('b', null, p.next), plates.length ? h('span', null, ' · par côté ' + plates.map(fmt).join(' + ')) : null),
      expanded && h('div', { className: 'p5-timer__presets' },
        h(Segmented, { label: 'Durée du repos', block: true, value: String(p.duration), onChange: function (v) { if (p.onPreset) p.onPreset(Number(v)); }, options: REST_PRESETS.map(function (s) { return { value: String(s), label: mmss(s) }; }) })),
      h('div', { className: 'p5-sr', 'aria-live': 'assertive' }, state === 'fini' ? 'Repos terminé. ' + (p.next ? 'Ensuite ' + p.next : '') : ''));
  }

  /* ------------------------------------------------------------------ *
   * Structure et navigation                                              *
   * ------------------------------------------------------------------ */
  function ScreenHeader(p) {
    var pctDone = p.total ? Math.round(100 * p.done / p.total) : 0;
    return h('header', { className: cx('p5-head', p.className) },
      h('div', { className: 'p5-head__top' },
        h(Badge531, { size: 'md' }),
        h('div', { className: 'p5-head__ctx' },
          p.eyebrow && h('span', { className: 'p5-head__eyebrow' }, p.eyebrow),
          h('h1', { className: 'titre p5-head__title' }, p.title)),
        p.onMenu !== null && h(IconButton, { icon: 'more', label: 'Menu : athlète, partage, fichier, thème', onClick: p.onMenu })),
      p.meta && h('div', { className: 'p5-head__meta' }, p.meta),
      p.total ? h('div', { className: 'p5-head__progress' },
        h('div', { className: 'p5-progress', role: 'progressbar', 'aria-label': 'Séries faites', 'aria-valuemin': 0, 'aria-valuemax': p.total, 'aria-valuenow': p.done }, h('span', { style: { width: pctDone + '%' } })),
        h('span', { className: 'p5-head__count' }, p.done + ' / ' + p.total + ' séries')) : null,
      p.children);
  }

  var TABS = [
    { value: 'seance', label: 'Séance', icon: 'barbell' },
    { value: 'cycle', label: 'Cycle', icon: 'calendar' },
    { value: 'records', label: 'Records', icon: 'trophy' },
    { value: 'reglages', label: 'Réglages', icon: 'sliders' }
  ];
  function TabBar(p) {
    var st = useControlled(p.value, 'seance'), value = st[0];
    return h('nav', { className: cx('p5-tabbar', p.className), 'aria-label': 'Navigation principale' },
      TABS.map(function (t) {
        var on = t.value === value;
        return h('button', { key: t.value, type: 'button', className: cx('p5-tab', on && 'is-on'), 'aria-current': on ? 'page' : undefined, onClick: function () { st[1](t.value); if (p.onChange) p.onChange(t.value); } },
          h('span', { className: 'p5-tab__icon' }, h(Icon, { name: t.icon })), h('span', { className: 'onglet' }, t.label));
      }));
  }

  function AppShell(p) {
    return h('div', { className: cx('p5-shell', p.className), style: p.height ? { height: p.height } : undefined },
      h('div', { className: 'p5-shell__grid' },
        h('main', { className: 'p5-shell__main', ref: p.mainRef }, p.children),
        h('div', { className: 'p5-shell__bottom' }, p.timer, h(TabBar, { value: p.tab, onChange: p.onTab }))),
      p.sheet);
  }

  function BottomSheet(p) {
    if (p.open === false) return null;
    return h('div', { className: 'p5-sheet-layer' },
      h('div', { className: 'p5-scrim', onClick: p.onClose, 'aria-hidden': true }),
      h('section', { className: cx('p5-sheet', p.className), role: 'dialog', 'aria-modal': true, 'aria-label': p.title },
        h('div', { className: 'p5-sheet__handle', 'aria-hidden': true }),
        h('header', { className: 'p5-sheet__head' },
          h('div', null, h('h2', { className: 'p5-sheet__title' }, p.title), p.subtitle && h('p', { className: 'p5-sheet__sub' }, p.subtitle)),
          h(IconButton, { icon: 'close', label: 'Fermer', onClick: p.onClose })),
        h('div', { className: 'p5-sheet__body' }, p.children),
        p.footer && h('footer', { className: 'p5-sheet__foot' }, p.footer)));
  }

  function ListRow(p) {
    var tag = p.onClick ? 'button' : 'div';
    return h(tag, { type: p.onClick ? 'button' : undefined, onClick: p.onClick, 'aria-current': p.selected ? 'true' : undefined, className: cx('p5-row', p.danger && 'p5-row--danger', p.selected && 'is-on', p.className) },
      p.leading || (p.icon && h('span', { className: 'p5-row__icon' }, h(Icon, { name: p.icon }))),
      h('span', { className: 'p5-row__txt' }, h('span', { className: 'p5-row__label' }, p.label), p.sub && h('span', { className: 'p5-row__sub' }, p.sub)),
      p.trailing,
      p.chevron && h(Icon, { name: 'chevron-right', className: 'p5-row__chev' }));
  }

  /* ------------------------------------------------------------------ *
   * Assistance                                                           *
   * ------------------------------------------------------------------ */
  var FAMILIES = { push: 'Push', pull: 'Pull', jambe: 'Jambe et gainage' };
  function FamilyCounter(p) {
    var min = p.min || 50, max = p.max || 100, planned = p.planned || 0, done = p.done || 0;
    var scale = Math.max(120, planned, done);
    var st = planned < min ? { k: 'sous', t: 'Encore ' + (min - planned) } : planned > max ? { k: 'dessus', t: 'Au-dessus de ' + max } : { k: 'cible', t: 'Dans la cible' };
    function w(n) { return (100 * n / scale) + '%'; }
    return h('div', { className: cx('p5-count', 'p5-count--' + st.k, p.className) },
      h('div', { className: 'p5-count__name etiquette' }, FAMILIES[p.family] || p.family),
      h('div', { className: 'p5-count__nums' }, h('span', { className: 'chiffre' }, done), h('span', { className: 'p5-count__of' }, ' / ' + planned)),
      h('div', { className: 'p5-count__track', role: 'img', 'aria-label': done + ' reps faites sur ' + planned + ' prévues ; objectif ' + min + ' à ' + max },
        h('span', { className: 'p5-count__band', style: { left: w(min), width: w(max - min) } }),
        h('span', { className: 'p5-count__plan', style: { width: w(planned) } }),
        h('span', { className: 'p5-count__done', style: { width: w(done) } })),
      h('div', { className: 'p5-count__status' }, st.k === 'cible' && h(Icon, { name: 'check', size: 16, strokeWidth: 2.5 }), st.t));
  }

  function AssistanceItem(p) {
    var done = p.done || [];
    var blocked = p.status && p.status.kind === 'interdit';
    return h('div', { className: cx('p5-assist', blocked && 'is-blocked', p.className) },
      h('div', { className: 'p5-assist__head' },
        p.superset && h('span', { className: 'p5-assist__ss' }, p.superset),
        h('div', { className: 'p5-assist__txt' },
          h('div', { className: 'p5-assist__name' }, p.name),
          h('div', { className: 'p5-assist__meta' }, (FAMILIES[p.family] || '') + ' · ' + p.sets + ' × ' + p.reps + ' · ' + (p.sets * p.reps) + ' reps')),
        p.onMore && h(IconButton, { icon: 'more', label: 'Options pour ' + p.name, onClick: p.onMore })),
      p.status && h('div', { className: 'p5-assist__tags' }, h(StatusTag, { kind: p.status.kind }, p.status.text)),
      !blocked && h('div', { className: cx('p5-assist__sets', p.superset && 'has-ss') }, range(p.sets).map(function (i) {
        return h(SetCheck, { key: i, size: 'md', checked: !!done[i], hint: p.reps, label: p.name + ', série ' + (i + 1) + ' sur ' + p.sets + ', ' + p.reps + ' reps', onChange: function () { if (p.onToggle) p.onToggle(i); } });
      })));
  }

  function SupersetGroup(p) {
    return h('div', { className: cx('p5-superset', p.className), role: 'group', 'aria-label': 'Superset ' + p.letter },
      h('div', { className: 'p5-superset__head' }, h(Icon, { name: 'link', size: 18 }), h('span', { className: 'etiquette' }, 'Superset ' + p.letter),
        h('span', { className: 'p5-superset__hint' }, p.hint || ('Enchaîner ' + p.letter + '1 puis ' + p.letter + '2, repos après ' + p.letter + '2'))),
      p.children);
  }

  function AssistanceSection(p) {
    var items = p.items || demo.assistance;
    var ds = useState(function () { var o = {}; items.forEach(function (it) { o[it.id] = (p.initialDone && p.initialDone[it.id]) || []; }); return o; }), done = ds[0];
    var ss = useState(p.suggestion !== undefined ? p.suggestion : demo.suggestion), sugg = ss[0];
    var ls = useState({}), linked = ls[0];
    function toggle(it, i) {
      var arr = (done[it.id] || []).slice(); arr[i] = !arr[i];
      var o = Object.assign({}, done); o[it.id] = arr; ds[1](o);
      if (arr[i] && p.onSetDone) p.onSetDone({ id: it.id, index: i, superset: it.superset || linked[it.id] });
    }
    var fam = { push: { planned: 0, done: 0 }, pull: { planned: 0, done: 0 }, jambe: { planned: 0, done: 0 } };
    items.forEach(function (it) { var f = fam[it.family]; if (!f) return; f.planned += it.sets * it.reps; f.done += (done[it.id] || []).filter(Boolean).length * it.reps; });
    function label(it) { return it.superset || linked[it.id]; }
    var groups = [], seen = {};
    items.forEach(function (it) {
      var l = label(it);
      if (l) { var letter = l.charAt(0); if (seen[letter]) return; seen[letter] = true; groups.push({ letter: letter, items: items.filter(function (x) { var y = label(x); return y && y.charAt(0) === letter; }) }); }
      else groups.push({ items: [it] });
    });
    function render(it) { return h(AssistanceItem, Object.assign({ key: it.id }, it, { superset: label(it), done: done[it.id], onToggle: function (i) { toggle(it, i); } })); }
    var byId = {}; items.forEach(function (it) { byId[it.id] = it; });
    var sa = sugg && byId[sugg[0]], sb = sugg && byId[sugg[1]];
    function accept() {
      var used = Object.keys(seen).concat(Object.keys(linked).map(function (k) { return linked[k].charAt(0); }));
      var letter = 'ABCDEFG'.split('').filter(function (c) { return used.indexOf(c) < 0; })[0];
      var o = Object.assign({}, linked); o[sa.id] = letter + '1'; o[sb.id] = letter + '2'; ls[1](o); ss[1](null);
    }
    return h('section', { className: cx('p5-assist-sec', p.className), 'aria-label': 'Assistance' },
      h('div', { className: 'p5-assist-sec__head' },
        h('div', null, h('h2', { className: 'mouvement p5-move__name' }, 'Assistance'), h('div', { className: 'p5-move__meta' }, (p.dayLabel || 'Jour 2') + ' · 50 à 100 reps par famille')),
        h(Button, { variant: 'secondary', size: 'sm', onClick: p.onAuto }, 'Auto'),
        h(IconButton, { icon: 'more', label: 'Plus : remplir les 3 jours, copier ce jour', onClick: p.onMore })),
      h('div', { className: 'p5-counts' }, ['push', 'pull', 'jambe'].map(function (k) { return h(FamilyCounter, { key: k, family: k, planned: fam[k].planned, done: fam[k].done }); })),
      groups.map(function (g, i) { return g.letter ? h(SupersetGroup, { key: 'g' + g.letter, letter: g.letter }, g.items.map(render)) : render(g.items[0]); }),
      sa && sb && h('div', { className: 'p5-suggest' },
        h(Icon, { name: 'link', size: 20 }),
        h('span', null, 'Suggestion : ', h('b', null, sa.name), ' et ', h('b', null, sb.name), ' en superset'),
        h(Button, { variant: 'ghost', size: 'sm', onClick: accept }, 'Associer')),
      h(Button, { variant: 'secondary', block: true, icon: 'plus', className: 'p5-assist-sec__add', onClick: p.onAdd }, 'Ajouter un exercice'));
  }

  function LibrarySheet(p) {
    var lib = p.exercises || demo.library;
    var added = p.added || demo.assistance.map(function (a) { return a.id; });
    var fs = useState(p.filter || 'tous'), filter = fs[0];
    var qs = useState(''), q = qs[0];
    var as = useState(added), have = as[0];
    var shown = lib.filter(function (e) { return (filter === 'tous' || e.family === filter) && (!q || e.name.toLowerCase().indexOf(q.toLowerCase()) >= 0); });
    var nI = lib.filter(function (e) { return e.status && e.status.kind === 'interdit'; }).length;
    var nP = lib.filter(function (e) { return e.status && e.status.kind === 'prudence'; }).length;
    var fams = filter === 'tous' ? ['push', 'pull', 'jambe'] : [filter];
    return h(BottomSheet, { title: 'Bibliothèque d\'assistance', subtitle: 'Ajouter au ' + (p.dayLabel || 'jour 2') + ' · ' + lib.length + ' exercices', onClose: p.onClose },
      h('label', { className: 'p5-search' }, h(Icon, { name: 'search', size: 20 }), h('span', { className: 'p5-sr' }, 'Chercher un exercice'),
        h('input', { type: 'search', placeholder: 'Chercher un exercice', value: q, onChange: function (e) { qs[1](e.target.value); } })),
      h(Segmented, { label: 'Famille', scroll: true, block: true, className: 'p5-lib__filters', value: filter, onChange: fs[1], options: [{ value: 'tous', label: 'Toutes' }, { value: 'push', label: 'Push' }, { value: 'pull', label: 'Pull' }, { value: 'jambe', label: 'Jambe et gainage' }] }),
      (nI || nP) ? h('div', { className: 'p5-lib__legend' }, h('span', null, p.injuryLabel || 'Genou gauche :'), nI ? h(StatusTag, { kind: 'interdit' }, nI + ' interdits') : null, nP ? h(StatusTag, { kind: 'prudence' }, nP + ' avec prudence') : null) : null,
      fams.map(function (f) {
        var list = shown.filter(function (e) { return e.family === f; });
        if (!list.length) return null;
        return h('section', { key: f, 'aria-label': FAMILIES[f] },
          h('h3', { className: 'p5-lib__fam etiquette' }, FAMILIES[f] + ' · ' + list.length),
          list.map(function (e) {
            var blocked = e.status && e.status.kind === 'interdit', isIn = have.indexOf(e.id) >= 0;
            return h('div', { key: e.id, className: cx('p5-ex', blocked && 'is-blocked') },
              h('div', { className: 'p5-ex__txt' },
                h('span', { className: 'p5-ex__name' }, e.name),
                h('span', { className: 'p5-ex__meta' }, e.gear),
                e.status && h('span', { className: 'p5-ex__tags' }, h(StatusTag, { kind: e.status.kind }, e.status.text))),
              isIn ? h('span', { className: 'p5-ex__added' }, h(Icon, { name: 'check', size: 18, strokeWidth: 2.5 }), 'Ajouté')
                : h(IconButton, { icon: 'plus', variant: 'secondary', label: blocked ? e.name + ' : interdit' : 'Ajouter ' + e.name, disabled: blocked, onClick: function () { as[1](have.concat([e.id])); if (p.onAdd) p.onAdd(e); } }));
          }));
      }));
  }

  function ActionMenu(p) {
    var athletes = p.athletes || demo.athletes;
    var cur = useState(p.current || athletes[0].name), current = cur[0];
    return h(BottomSheet, { title: 'Menu', onClose: p.onClose },
      h('section', { className: 'p5-menu__sec', 'aria-label': 'Athlète' },
        h('h3', { className: 'p5-menu__h etiquette' }, 'Athlète'),
        athletes.map(function (a) {
          var on = a.name === current;
          return h(ListRow, { key: a.name, label: a.name, sub: a.sub, selected: on, onClick: function () { cur[1](a.name); if (p.onAthlete) p.onAthlete(a.name); },
            leading: h('span', { className: cx('p5-avatar', on && 'is-on'), 'aria-hidden': true }, a.name.charAt(0)),
            trailing: on ? h('span', { className: 'p5-row__trail' }, h(Icon, { name: 'check', strokeWidth: 2.5 })) : null });
        }),
        h('div', { className: 'p5-chips' },
          h(Button, { size: 'sm', icon: 'plus' }, 'Nouvel athlète'),
          h(Button, { size: 'sm', icon: 'edit' }, 'Renommer'),
          h(Button, { size: 'sm', icon: 'copy' }, 'Dupliquer'),
          h(Button, { size: 'sm', variant: 'danger', icon: 'trash' }, 'Supprimer'))),
      h('section', { className: 'p5-menu__sec', 'aria-label': 'Partage et compte' },
        h('h3', { className: 'p5-menu__h etiquette' }, 'Partage et compte'),
        h(ListRow, { icon: 'share', label: 'Partager le programme', sub: 'Lien en lecture seule, révocable', chevron: true, onClick: p.onShare }),
        h(ListRow, { icon: 'mail', label: 'Compte et synchronisation', sub: 'Facultatif · lien de connexion par e-mail', chevron: true, onClick: p.onAccount })),
      h('section', { className: 'p5-menu__sec', 'aria-label': 'Fichier' },
        h('h3', { className: 'p5-menu__h etiquette' }, 'Fichier'),
        h(ListRow, { icon: 'download', label: 'Sauvegarder dans un fichier', onClick: p.onSave }),
        h(ListRow, { icon: 'upload', label: 'Charger un fichier', onClick: p.onLoad }),
        h(ListRow, { icon: 'print', label: 'Imprimer le programme', onClick: p.onPrint })),
      h('section', { className: 'p5-menu__sec', 'aria-label': 'Affichage' },
        h('h3', { className: 'p5-menu__h etiquette' }, 'Thème'),
        h(Segmented, { label: 'Thème', block: true, value: p.theme, defaultValue: 'sombre', onChange: p.onTheme, options: [{ value: 'sombre', label: 'Sombre' }, { value: 'clair', label: 'Clair' }, { value: 'auto', label: 'Comme le téléphone' }] })),
      h('p', { className: 'p5-offline' }, h(Icon, { name: 'device', size: 18 }), 'Fonctionne hors ligne : les données restent sur ce téléphone.'));
  }

  /* ------------------------------------------------------------------ *
   * Cycle                                                                *
   * ------------------------------------------------------------------ */
  var DAY_STATE = { fait: 'Fait', aujourdhui: "Aujourd'hui", 'a-faire': 'À faire', passe: 'Pas fait' };
  function CycleWeek(p) {
    var w = WEEKS[p.week] || WEEKS[1];
    var deload = !!w.deload;
    var en = useControlled(p.enabled, p.defaultEnabled !== undefined ? p.defaultEnabled : true), enabled = en[0];
    var days = p.days || [1, 2, 3].map(function (d) { return { day: d, state: 'a-faire' }; });
    var status = p.status;
    return h('section', { className: cx('p5-week', p.current && 'is-current', deload && !enabled && 'is-off', p.className), 'aria-label': w.name },
      h('header', { className: 'p5-week__head' },
        h('h2', { className: 'p5-week__title' }, w.name, h('span', { className: 'p5-week__scheme' }, deload ? '40 · 50 · 60 %' : w.scheme)),
        status && h(StatusTag, { kind: status.kind }, status.text)),
      deload && h(Switch, { label: 'Faire la décharge', sub: 'Facultative · 3 séries à 40, 50 et 60 % × 5', checked: p.enabled, defaultChecked: p.defaultEnabled !== undefined ? p.defaultEnabled : true, onChange: function (v) { en[1](v); if (p.onToggle) p.onToggle(v); }, className: 'p5-week__switch' }),
      (!deload || enabled) && days.map(function (d) {
        var moves = d.moves != null ? d.moves : (DAYS[d.day] || []).map(function (k) { return LIFTS[k].name; }).join(' · ');
        return h('button', { key: d.day, type: 'button', className: cx('p5-day', 'p5-day--' + d.state, d.state === 'aujourdhui' && 'is-today'), onClick: function () { if (p.onOpenDay) p.onOpenDay(d.day); },
          'aria-label': 'Jour ' + d.day + ', ' + moves + ', ' + DAY_STATE[d.state] },
          h('span', { className: 'p5-day__dot', 'aria-hidden': true }, d.state === 'fait' ? h(Icon, { name: 'check', size: 18, strokeWidth: 3 }) : d.day),
          h('span', { className: 'p5-day__txt' }, h('span', { className: 'p5-day__label' }, 'Jour ' + d.day), h('span', { className: 'p5-day__moves' }, moves)),
          d.state === 'aujourdhui' ? h(StatusTag, { kind: 'aujourdhui' }) : h('span', { className: 'p5-day__state' }, DAY_STATE[d.state]));
      }));
  }

  function CycleEndSheet(p) {
    var cycle = p.cycle || 1, step = p.step || 2.5;
    var lifts = p.lifts || ['squat', 'bench', 'deadlift', 'press'].map(function (k) { return { key: k, tm: calc.tm(demo.oneRm[k], step) }; });
    var is = useState(function () { var o = {}; lifts.forEach(function (l) { o[l.key] = LIFTS[l.key].lower ? (p.lower || 5) : (p.upper || 2.5); }); return o; }), inc = is[0];
    return h(BottomSheet, { title: 'Fin du cycle ' + cycle, subtitle: 'Ajoute la progression aux charges de base, puis passe au cycle ' + (cycle + 1) + '.', onClose: p.onClose,
      footer: [h(Button, { key: 'ok', variant: 'primary', size: 'lg', block: true, onClick: function () { if (p.onConfirm) p.onConfirm(inc); } }, 'Valider et passer au cycle ' + (cycle + 1)), h(Button, { key: 'no', variant: 'ghost', block: true, onClick: p.onClose }, 'Annuler')] },
      p.remaining ? h('p', { className: 'p5-note p5-cycleend__warn' }, h(Icon, { name: 'calendar', size: 18 }), 'Il reste ' + p.remaining + ' séances dans ce cycle. Tu peux quand même passer au suivant.') : null,
      lifts.map(function (l) {
        var L = LIFTS[l.key], opts = L.lower ? PROGRESSION.lower : PROGRESSION.upper, nt = r3(l.tm + inc[l.key]);
        return h('div', { key: l.key, className: 'p5-prog' },
          h('div', { className: 'p5-prog__top' },
            h('span', { className: 'p5-prog__name' }, l.name || L.name),
            h('span', { className: 'p5-prog__vals', 'aria-label': 'Charge de base ' + kg(l.tm) + ', nouvelle ' + kg(nt) },
              h('span', { className: 'p5-prog__old' }, fmt(l.tm)), h(Icon, { name: 'chevron-right', size: 18, className: 'p5-prog__arrow' }), h('span', { className: 'chiffre' }, fmt(nt)), h('span', { className: 'p5-unit' }, NB + 'kg'))),
          h(Segmented, { label: 'Progression ' + L.name, value: String(inc[l.key]), onChange: function (v) { var o = Object.assign({}, inc); o[l.key] = Number(v); is[1](o); }, options: opts.map(function (o) { return { value: String(o), label: '+' + fmt(o) + NB + 'kg' }; }) }));
      }));
  }

  /* ------------------------------------------------------------------ *
   * Records                                                              *
   * ------------------------------------------------------------------ */
  function bestOf(rows) { var b = null; (rows || []).forEach(function (r) { var e = calc.e1rm(r.load, r.reps); if (!b || e > b.e) b = { e: e, row: r }; }); return b; }
  function RecordHero(p) {
    var b = p.e1rm != null ? { e: p.e1rm, row: { load: p.load, reps: p.reps, date: p.date } } : bestOf(p.rows);
    return h('article', { className: cx('p5-rec', p.className) },
      h('h3', { className: 'p5-rec__name' }, p.name),
      h('span', { className: 'p5-rec__lbl etiquette' }, '1RM estimé'),
      b ? h('div', { className: 'p5-rec__val' }, h('span', { className: 'charge' }, fmt1(b.e)), h('span', { className: 'p5-unit' }, 'kg')) : h('div', { className: 'p5-rec__val p5-rec__val--none' }, 'Pas encore'),
      b && h('div', { className: 'p5-rec__from' }, 'd\'après ' + setText(b.row.load, b.row.reps) + (b.row.date ? ' · ' + b.row.date : '')),
      p.isNew && h(StatusTag, { kind: 'record', className: 'p5-rec__tag' }, 'Nouveau'));
  }

  function RecordTable(p) {
    var rows = p.rows || [];
    var best = bestOf(rows);
    var map = {}; rows.forEach(function (r) { map[r.reps] = r; });
    return h('div', { className: cx('p5-table-wrap', p.className) },
      h('table', { className: 'p5-table' },
        h('caption', null, 'Meilleures charges · ' + (p.name || '')),
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Reps'), h('th', { scope: 'col' }, 'Charge'), h('th', { scope: 'col' }, '1RM estimé'), h('th', { scope: 'col' }, 'Date'))),
        h('tbody', null, range(15).map(function (i) {
          var n = i + 1, r = map[n], isBest = best && r === best.row;
          if (!r) return h('tr', { key: n, className: 'is-empty' }, h('th', { scope: 'row' }, n), h('td', null, '—'), h('td', null, '—'), h('td', null, ''));
          return h('tr', { key: n, className: cx(isBest && 'is-best') },
            h('th', { scope: 'row' }, n),
            h('td', { className: 'num' }, fmt(r.load), h('span', { className: 'p5-unit' }, NB + 'kg')),
            h('td', { className: 'num num-e' }, fmt1(calc.e1rm(r.load, r.reps)), isBest && h('span', { className: 'p5-sr' }, ' (meilleur 1RM estimé)')),
            h('td', { className: 'date' }, r.date, r.isNew && h(StatusTag, { kind: 'record', className: 'p5-table__new' }, 'Nouveau')));
        }))));
  }

  /* ------------------------------------------------------------------ *
   * Réglages de l'athlète                                                *
   * ------------------------------------------------------------------ */
  function OneRmField(p) {
    var id = useId('orm');
    var st = useControlled(p.value, p.defaultValue != null ? p.defaultValue : 100), v = st[0];
    var ts = useState(fmt(v)), text = ts[0];
    useEffect(function () { ts[1](fmt(v)); }, [v]);
    function change(e) {
      var raw = e.target.value; ts[1](raw);
      var n = parseFloat(raw.replace(',', '.').replace(/\s/g, ''));
      if (!isNaN(n) && n > 0) { st[1](n); if (p.onChange) p.onChange(n); }
    }
    var tm = calc.tm(v, p.step || 2.5);
    return h('div', { className: cx('p5-orm', p.className) },
      h('label', { className: 'p5-orm__name', htmlFor: id }, p.name, p.variantOf && h('span', { className: 'p5-orm__sub' }, 'Remplace ' + p.variantOf)),
      h('div', { className: 'p5-orm__ctrl' }, h('input', { id: id, className: 'p5-input p5-input--num', inputMode: 'decimal', autoComplete: 'off', value: text, onChange: change, onBlur: function () { ts[1](fmt(v)); }, 'aria-describedby': id + '-tm' }), h('span', { className: 'p5-orm__unit' }, 'kg 1RM')),
      h('div', { className: 'p5-orm__tm', id: id + '-tm' }, h('span', { className: 'p5-orm__tmlbl' }, 'Charge de base'), h('span', { className: 'p5-orm__tmval' }, h('span', { className: 'chiffre' }, fmt(tm)), h('span', { className: 'p5-unit' }, NB + 'kg'))));
  }

  var INJURY_EFFECTS = {
    legere: [{ kind: 'prudence', name: 'Soulevé de terre' }, { kind: 'prudence', name: 'Fentes bulgares' }, { kind: 'interdit', name: 'Sauts sur box' }, { kind: 'interdit', name: 'Leg extension' }],
    serieuse: [{ kind: 'variante', name: 'Squat → Soulevé de terre roumain' }, { kind: 'prudence', name: 'Soulevé de terre' }, { kind: 'interdit', name: 'Fentes bulgares' }, { kind: 'interdit', name: 'Sauts sur box' }, { kind: 'interdit', name: 'Leg extension' }]
  };
  function InjuryCard(p) {
    var ss = useState(p.severity || 'legere'), sev = ss[0];
    var sd = useState(p.side || 'gauche'), side = sd[0];
    var vs = useState(p.variant || (sev === 'serieuse' ? 'rdl' : 'garder')), variant = vs[0];
    var effects = (p.effects || INJURY_EFFECTS)[sev] || [];
    var sideTxt = side === 'les-deux' ? 'les deux' : side;
    var vid = useId('var');
    return h('div', { className: cx('p5-injury', p.className) },
      h('div', { className: 'p5-injury__head' },
        h('h3', { className: 'p5-injury__title' }, (p.zone || 'Genou') + ' ' + sideTxt),
        h(StatusTag, { kind: sev === 'serieuse' ? 'interdit' : 'prudence' }, sev === 'serieuse' ? 'Sérieuse' : 'Légère')),
      h('div', { className: 'p5-field' }, h('span', { className: 'p5-field__label' }, 'Côté'),
        h(Segmented, { label: 'Côté', block: true, value: side, onChange: sd[1], options: [{ value: 'gauche', label: 'Gauche' }, { value: 'droit', label: 'Droit' }, { value: 'les-deux', label: 'Les deux' }] })),
      h('div', { className: 'p5-field' }, h('span', { className: 'p5-field__label' }, 'Sévérité'),
        h(Segmented, { label: 'Sévérité', block: true, value: sev, onChange: function (v) { ss[1](v); vs[1](v === 'serieuse' ? 'rdl' : 'garder'); }, options: [{ value: 'legere', label: 'Légère · prudence' }, { value: 'serieuse', label: 'Sérieuse · interdit' }] })),
      h('div', { className: 'p5-field' }, h('span', { className: 'p5-field__label' }, 'Effets sur le programme'),
        h('ul', { className: 'p5-effects' }, effects.map(function (e, i) { return h('li', { key: i }, h(StatusTag, { kind: e.kind }), h('span', null, e.name)); }))),
      h('div', { className: 'p5-field' }, h('label', { className: 'p5-field__label', htmlFor: vid }, 'Variante du squat'),
        h('div', { className: 'p5-select' }, h('select', { id: vid, value: variant, onChange: function (e) { vs[1](e.target.value); } },
          h('option', { value: 'garder' }, 'Garder le squat'), h('option', { value: 'rdl' }, 'Soulevé de terre roumain'), h('option', { value: 'box' }, 'Box squat')), h(Icon, { name: 'chevron-down', size: 20 }))),
      h(Button, { variant: 'danger', size: 'sm', icon: 'trash', className: 'p5-injury__del' }, 'Supprimer la blessure'));
  }

  /* ------------------------------------------------------------------ *
   * Écrans                                                               *
   * ------------------------------------------------------------------ */
  function useScrollTo(ref, selector, enabled) {
    useEffect(function () {
      if (!enabled || !ref.current) return;
      var el = ref.current.querySelector(selector);
      if (el) ref.current.scrollTop = el.offsetTop - 12;
    }, []);
  }

  function EcranSeance(p) {
    var d = p.data || demo;
    var step = d.step, week = d.week, day = d.day;
    var lifts = DAYS[day];
    var timer = useRestTimer();
    var sh = useState(p.sheet || null), sheet = sh[0];
    var tb = useState('seance'), tab = tb[0];
    var pg = useState({}), prog = pg[0];
    var mainRef = useRef(null);
    useScrollTo(mainRef, '.p5-assist-sec', p.scrollTo === 'assistance');
    var initial = p.initial !== undefined ? p.initial : { deadlift: { warmup: [true, true, true], work: [true, false, false] } };
    useEffect(function () { if (p.timerDemo !== false) timer.start(REST.work, '102,5' + NB + 'kg × 5', 102.5, 107); }, []);
    var done = 0, total = 0;
    lifts.forEach(function (k) { var x = prog[k]; if (x) { done += x.done; total += x.total; } });
    var active = lifts.filter(function (k) { var x = prog[k]; return !x || x.done < x.total; })[0];
    function onSet(info) {
      if (!info.checked) return;
      var dur = info.group === 'warmup' ? REST.warmup : (info.group === 'fsl' ? REST.fsl : REST.work);
      var next = info.next, nextLoad = info.nextLoad;
      if (info.complete) { var after = lifts[lifts.indexOf(info.lift) + 1]; if (after) { var s0 = calc.session(calc.tm(d.oneRm[after], step), week, step); var f = s0.warmup[0] || s0.work[0]; next = LIFTS[after].name + ' : ' + setText(f.load, f.reps); nextLoad = f.load; } }
      timer.start(dur, next, nextLoad);
    }
    var w = WEEKS[week];
    var main = h('div', { className: 'p5-page p5-page--session' },
      h(ScreenHeader, { eyebrow: "Aujourd'hui", title: w.name + ' · Jour ' + day, meta: 'Cycle ' + d.cycle + ' · ' + w.scheme + ' · ' + d.athlete, done: done, total: total || 22, onMenu: function () { sh[1]('menu'); } }),
      h('div', { className: 'p5-moves' }, lifts.map(function (k) {
        return h(MovementCard, { key: k, lift: k, oneRm: d.oneRm[k], step: step, week: week, status: d.status && d.status[k], best: d.best && d.best[k], active: k === active,
          initial: initial && initial[k], onProgress: function (x) { pg[1](function (o) { var n = Object.assign({}, o); n[k] = x; return n; }); }, onSetChange: onSet });
      })),
      h(AssistanceSection, { items: d.assistance, dayLabel: 'Jour ' + day, onAdd: function () { sh[1]('library'); }, onSetDone: function () { timer.start(REST.assistance, null); } }));
    var sheetEl = sheet === 'library' ? h(LibrarySheet, { onClose: function () { sh[1](null); }, dayLabel: 'jour ' + day })
      : sheet === 'menu' ? h(ActionMenu, { onClose: function () { sh[1](null); } }) : null;
    return h(AppShell, { height: p.height, tab: tab, onTab: tb[1], mainRef: mainRef, sheet: sheetEl,
      timer: h(RestTimer, { state: timer.state, remaining: timer.remaining, duration: timer.duration, next: timer.next, nextLoad: timer.nextLoad, onAdjust: timer.adjust, onPreset: timer.preset, onStop: timer.stop }) }, main);
  }

  function EcranCycle(p) {
    var d = p.data || demo;
    var sh = useState(p.sheet || null), sheet = sh[0];
    var step = d.step;
    var weeks = [
      { week: 1, current: true, status: { kind: 'encours' }, days: [{ day: 1, state: 'fait' }, { day: 2, state: 'aujourdhui' }, { day: 3, state: 'a-faire' }] },
      { week: 2, days: [{ day: 1, state: 'a-faire' }, { day: 2, state: 'a-faire' }, { day: 3, state: 'a-faire' }] },
      { week: 3, days: [{ day: 1, state: 'a-faire' }, { day: 2, state: 'a-faire' }, { day: 3, state: 'a-faire' }] },
      { week: 4, status: { kind: 'neutre', text: 'Facultative' }, days: [{ day: 1, state: 'a-faire' }, { day: 2, state: 'a-faire' }, { day: 3, state: 'a-faire' }] }
    ];
    var main = h('div', { className: 'p5-page' },
      h(ScreenHeader, { eyebrow: d.athlete, title: 'Cycle ' + d.cycle, meta: '1 séance faite sur 9 · décharge en plus', onMenu: function () { sh[1]('menu'); } }),
      weeks.map(function (w) { return h(CycleWeek, Object.assign({ key: w.week }, w)); }),
      h('div', { className: 'p5-cycle__end' },
        h(Button, { variant: 'secondary', size: 'lg', block: true, icon: 'chevron-right', onClick: function () { sh[1]('end'); } }, 'Fin de cycle'),
        h('p', { className: 'p5-note' }, 'Montre les nouvelles charges de base avant de valider.')));
    var sheetEl = sheet === 'end' ? h(CycleEndSheet, { cycle: d.cycle, step: step, remaining: 8, lower: d.progression.lower, upper: d.progression.upper, onClose: function () { sh[1](null); } })
      : sheet === 'menu' ? h(ActionMenu, { onClose: function () { sh[1](null); } }) : null;
    return h(AppShell, { height: p.height, tab: 'cycle', sheet: sheetEl }, main);
  }

  function EcranRecords(p) {
    var d = p.data || demo;
    var ls = useState(p.lift || 'deadlift'), lift = ls[0];
    var mainRef = useRef(null);
    useScrollTo(mainRef, '.p5-rec-pick', p.scrollTo === 'tableau');
    var main = h('div', { className: 'p5-page' },
      h(ScreenHeader, { eyebrow: d.athlete, title: 'Records', meta: 'Les séries max notées en séance s\'ajoutent seules.' }),
      h('div', { className: 'p5-recs' }, ['squat', 'bench', 'deadlift', 'press'].map(function (k) { return h(RecordHero, { key: k, name: LIFTS[k].name, rows: d.records[k] }); })),
      h(Segmented, { label: 'Mouvement', scroll: true, className: 'p5-rec-pick', value: lift, onChange: ls[1], options: ['deadlift', 'squat', 'bench', 'press'].map(function (k) { return { value: k, label: LIFTS[k].name }; }) }),
      h(RecordTable, { name: LIFTS[lift].name, rows: d.records[lift] }));
    return h(AppShell, { height: p.height, tab: 'records', mainRef: mainRef }, main);
  }

  function EcranReglages(p) {
    var d = p.data || demo;
    var ss = useState(d.step), step = ss[0];
    var os = useState(d.oneRm), orm = os[0];
    var mainRef = useRef(null);
    useScrollTo(mainRef, '.p5-sec--injury', p.scrollTo === 'blessures');
    function setOrm(k, v) { var o = Object.assign({}, orm); o[k] = v; os[1](o); }
    var main = h('div', { className: 'p5-page' },
      h(ScreenHeader, { eyebrow: "Réglages de l'athlète", title: d.athlete, meta: 'Cycle ' + d.cycle + ' · semaine ' + d.week }),
      h('section', { className: 'p5-sec' },
        h('h2', { className: 'p5-sec__title' }, '1RM et charge de base'),
        h('p', { className: 'p5-sec__desc' }, 'La charge de base (TM) vaut 90 % du 1RM, arrondie au pas choisi. Toutes les charges en découlent.'),
        ['squat', 'bench', 'deadlift', 'press'].map(function (k) { return h(OneRmField, { key: k, name: LIFTS[k].name, value: orm[k], step: step, onChange: function (v) { setOrm(k, v); } }); })),
      h('section', { className: 'p5-sec' },
        h('h2', { className: 'p5-sec__title' }, 'Arrondi des charges'),
        h('p', { className: 'p5-sec__desc' }, 'Le plus petit écart que tes disques permettent.'),
        h(Segmented, { label: 'Arrondi des charges', block: true, value: String(step), onChange: function (v) { ss[1](Number(v)); }, options: ROUNDING.map(function (r) { return { value: String(r), label: fmt(r) }; }) }),
        h('p', { className: 'p5-sec__unit' }, 'en kg')),
      h('section', { className: 'p5-sec' },
        h('h2', { className: 'p5-sec__title' }, 'Progression par cycle'),
        h('p', { className: 'p5-sec__desc' }, 'Ajoutée aux charges de base à chaque « Fin de cycle ».'),
        h('div', { className: 'p5-field' }, h('span', { className: 'p5-field__label' }, 'Squat et soulevé de terre'),
          h(Segmented, { label: 'Progression squat et soulevé de terre', block: true, defaultValue: String(d.progression.lower), options: PROGRESSION.lower.map(function (o) { return { value: String(o), label: '+' + fmt(o) + NB + 'kg' }; }) })),
        h('div', { className: 'p5-field' }, h('span', { className: 'p5-field__label' }, 'Développé couché et développé militaire'),
          h(Segmented, { label: 'Progression développés', block: true, defaultValue: String(d.progression.upper), options: PROGRESSION.upper.map(function (o) { return { value: String(o), label: '+' + fmt(o) + NB + 'kg' }; }) }))),
      h('section', { className: 'p5-sec' },
        h('h2', { className: 'p5-sec__title' }, 'Minuteur de repos'),
        h('p', { className: 'p5-sec__desc' }, 'Il démarre quand tu coches une série.'),
        [['Échauffement', REST.warmup], ['Séries de travail', REST.work], ['FSL', REST.fsl], ['Assistance', REST.assistance]].map(function (r) {
          return h('div', { key: r[0], className: 'p5-field p5-field--row' }, h('span', { className: 'p5-field__label' }, r[0]),
            h(Stepper, { size: 'sm', label: 'Repos ' + r[0], defaultValue: r[1], min: 15, max: 600, step: 15, format: mmss }));
        })),
      h('section', { className: 'p5-sec p5-sec--injury' },
        h('h2', { className: 'p5-sec__title' }, 'Blessures et variantes'),
        h('p', { className: 'p5-sec__desc' }, 'Les exercices à risque passent en « Prudence » ou « Interdit » partout dans l\'app.'),
        h(InjuryCard, { zone: 'Genou', side: 'gauche', severity: 'legere' }),
        h(Button, { variant: 'secondary', block: true, icon: 'plus', className: 'p5-sec__add' }, 'Ajouter une blessure')));
    return h(AppShell, { height: p.height, tab: 'reglages', mainRef: mainRef }, main);
  }

  var api = {
    Badge531: Badge531, Icon: Icon, Button: Button, IconButton: IconButton, Segmented: Segmented, Stepper: Stepper, Switch: Switch, StatusTag: StatusTag,
    SetCheck: SetCheck, PlateLoad: PlateLoad, SetRow: SetRow, MaxSetInput: MaxSetInput, FslRow: FslRow, MovementCard: MovementCard, RestTimer: RestTimer,
    ScreenHeader: ScreenHeader, TabBar: TabBar, AppShell: AppShell, BottomSheet: BottomSheet, ListRow: ListRow,
    FamilyCounter: FamilyCounter, AssistanceItem: AssistanceItem, SupersetGroup: SupersetGroup, AssistanceSection: AssistanceSection, LibrarySheet: LibrarySheet, ActionMenu: ActionMenu,
    CycleWeek: CycleWeek, CycleEndSheet: CycleEndSheet, RecordHero: RecordHero, RecordTable: RecordTable, OneRmField: OneRmField, InjuryCard: InjuryCard,
    EcranSeance: EcranSeance, EcranCycle: EcranCycle, EcranRecords: EcranRecords, EcranReglages: EcranReglages,
    useRestTimer: useRestTimer, calc: calc, demo: demo, icons: Object.keys(ICONS)
  };
  window.Programme531 = Object.assign(window.Programme531 || {}, api);
})();
