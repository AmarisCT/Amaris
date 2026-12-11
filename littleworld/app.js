(function () {
'use strict';
var CFG = window.LW_CONFIG || {};
var LIVE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
var sb = LIVE ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;
var $app = document.getElementById('app');
var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var today = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
var weekIndex = function (iso) { return Math.floor((new Date(iso + 'T12:00:00') - new Date('2024-01-01T12:00:00')) / 6048e5); };

var MOODS = [['Sunny', '#FFE3A3', 'Good brain day. Pick the thing you have been avoiding.'], ['Okay', '#CFE6FF', 'Steady is great. One small thing, then a break.'], ['Foggy', '#DAD8E6', 'Foggy day. Start the 2 minute timer, that is all.'], ['Low', '#BFCBF2', 'Gentle mode. Water, food and one tiny win is plenty.'], ['Overwhelmed', '#D6C4F0', 'Dump it all out below, then let me choose one.']];
var TASKS = [['Practice one interview answer', ['Open your notes', 'Read one question out loud', 'Answer it for 2 minutes']], ['Tiny tidy', ['Pick one surface', 'Toss the trash', 'Put five things back']], ['Move your body', ['Put on shoes', 'Play one song', 'Walk until it ends']], ['Work catch-up', ['Open your inbox', 'Reply to one message', 'Write down the next one']], ['Money check', ['Open your bank app', 'Look at today only', 'Move a little to savings']]];
var TREATS = ['Dance to one song', 'Cold drink', 'Step outside', 'Stretch', 'Text a friend', 'Pet something soft'];
var SHOP = [['rainbow', 'Rainbow', 60], ['cat', 'Cat', 40], ['pond', 'Pond', 30], ['balloon', 'Balloon', 20]];
var SHAPES = [['bubbles', '#FFFFFF', '#3257C9', 'M24 4a20 20 0 1 0 .1 0z'], ['hearts', '#FF8FB8', '#A8285C', 'M24 43C10 33 4 26 4 17a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 9-6 16-20 26z'], ['stars', '#FFD34E', '#8A5A00', 'M24 3l6 13 15 2-11 10 3 15-13-8-13 8 3-15L3 18l15-2z'], ['flowers', '#C9B6FF', '#4B2FA8', 'M24 14c2-14 20-8 12 3 13-3 13 17 0 14 8 11-10 18-12 4-2 14-20 7-12-4-13 3-13-17 0-14-8-11 10-17 12-3z'], ['diamonds', '#8EE3F5', '#10667A', 'M24 3l18 21-18 21L6 24z'], ['squares', '#9BE5B5', '#1F6B42', 'M12 6h24a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z'], ['triangles', '#FFB37A', '#8F4310', 'M24 5l20 36H4z'], ['moons', '#FFF1A8', '#6E5A00', 'M32 5a20 20 0 1 0 11 29A17 17 0 0 1 32 5z']];
var lenOf = function (e) { return e <= 2 ? 2 : e === 3 ? 5 : 15; };

function fresh(name) {
  return { name: name || '', mood: 1, trail: [], energy: 3, sparks: 20, earned: 20, owned: {}, task: 0, done: [false, false, false], paid: {}, mins: 5, popped: {}, sheet: 0, thoughts: [], wins: {}, week: -1, now: '', next: '',
    areas: [{ n: 'Career', p: 0 }, { n: 'Work and projects', p: 0 }, { n: 'Money', p: 0 }, { n: 'Body and rest', p: 0 }] };
}
var S = null, user = null, ui = { home: true, happy: false, h: { mood: 1, trees: 2, pets: 0, msg: 'Tap anything on the island!', caught: {}, tile: -1, ring: 0 }, mode: 'login', err: '', msg: '', recovery: false, buddy: 'Hi! Tap anything. Starting counts.', conf: [], secs: 0, running: false, spinning: false, draft: '' };
var timer = null, saveT = null, party = null;

/* ---------- storage ---------- */
function lkey(id) { return 'littleworld:' + id; }
function loadLocal(id) { try { return JSON.parse(localStorage.getItem(lkey(id))); } catch (e) { return null; } }
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(function () {
    if (!S || !user) return;
    if (LIVE) { sb.from('progress').upsert({ user_id: user.id, data: S, updated_at: new Date().toISOString() }).then(function (r) { if (r.error) ui.buddy = 'Could not save just now. Check your connection.'; }); }
    else { try { localStorage.setItem(lkey(user.id), JSON.stringify(S)); } catch (e) {} }
  }, 400);
}
function merge(d) { var f = fresh(d && d.name); for (var k in d) f[k] = d[k]; return f; }
function enter(u, name) {
  user = u; ui.err = ''; ui.msg = ''; ui.home = false;
  if (LIVE) {
    sb.from('progress').select('data').eq('user_id', u.id).maybeSingle().then(function (r) {
      S = merge(r.data && r.data.data); if (!S.name && name) S.name = name; ui.secs = S.mins * 60; save(); render();
    });
  } else { S = merge(loadLocal(u.id)); if (name) S.name = name; ui.secs = S.mins * 60; save(); render(); }
}
function leave() { clearInterval(timer); ui.running = false; user = null; S = null; ui.mode = 'login'; ui.home = true; render(); }

/* ---------- actions ---------- */
function say(t) { ui.buddy = t; }
function celebrate(pts, line) {
  var cols = ['#FF6FA5', '#FFD34E', '#4F7BFF', '#3FAE6B', '#7B5CD6'];
  ui.conf = []; for (var i = 0; i < 24; i++) ui.conf.push({ x: Math.round(Math.random() * 95), y: Math.round(Math.random() * 40), c: cols[i % 5], r: i % 2 ? '50%' : '3px' });
  S.sparks += pts; S.earned += pts; S.wins[today()] = (S.wins[today()] || 0) + 1; say(line + ' +' + pts + ' sparks');
  clearTimeout(party); party = setTimeout(function () { ui.conf = []; render(); }, 1300);
}
function startStop() {
  if (ui.running) { clearInterval(timer); ui.running = false; say('Paused. Come back whenever.'); return render(); }
  ui.running = true; say('I am right here with you. Go.'); render();
  timer = setInterval(function () {
    if (ui.secs <= 1) { clearInterval(timer); ui.running = false; ui.secs = S.mins * 60; celebrate(S.mins * 5, 'You finished a focus round!'); save(); render(); return; }
    ui.secs--; var el = document.getElementById('clock'), rg = document.getElementById('ring');
    if (el) el.textContent = Math.floor(ui.secs / 60) + ':' + String(ui.secs % 60).padStart(2, '0');
    if (rg) rg.style.background = 'conic-gradient(#6B47D6 ' + Math.round((1 - ui.secs / (S.mins * 60)) * 360) + 'deg,#ECE6FF 0)';
  }, 1000);
}
function spin() {
  if (ui.spinning) return; var ticks = 0, max = 11 + Math.floor(Math.random() * TASKS.length); ui.spinning = true; say('Spinning... I will choose so you do not have to.');
  var iv = setInterval(function () { ticks++; S.task = (S.task + 1) % TASKS.length; S.done = [false, false, false]; if (ticks >= max) { clearInterval(iv); ui.spinning = false; say('Picked! Just do the first tiny step.'); save(); } render(); }, 110);
}
function hearts() { ui.happy = true; burst(['#FF6FA5', '#FFB6D5', '#FF8FB8']); clearTimeout(ui.hT); ui.hT = setTimeout(function () { ui.happy = false; render(); }, 1300); }
function burst(cols) {
  cols = cols || ['#FF6FA5', '#FFD34E', '#4F7BFF', '#3FAE6B', '#7B5CD6']; ui.conf = [];
  for (var i = 0; i < 16; i++) ui.conf.push({ x: 30 + Math.round(Math.random() * 50), y: 20 + Math.round(Math.random() * 40), c: cols[i % cols.length], r: i % 2 ? '50%' : '3px' });
  clearTimeout(party); party = setTimeout(function () { ui.conf = []; render(); }, 1300);
}
var A = {
  mood: function (i) { S.mood = +i; S.trail = S.trail.concat(MOODS[i][0]).slice(-6); say('Thanks for checking in.'); },
  untrail: function (i) { S.trail.splice(+i, 1); say('Removed from your mood trail.'); },
  cleartrail: function () { S.trail = []; say('Mood trail cleared. Fresh start.'); },
  energy: function (v) { v = +v; S.energy = v; S.mins = lenOf(v); if (!ui.running) ui.secs = S.mins * 60; say(v <= 2 ? 'Low battery. Tiny steps only today.' : 'Nice charge. Use it kindly.'); },
  buy: function (k) { var it = SHOP.filter(function (s) { return s[0] === k; })[0]; if (S.owned[k]) return; if (S.sparks < it[2]) return say((it[2] - S.sparks) + ' more sparks for the ' + it[1].toLowerCase() + '. You are close.'); S.sparks -= it[2]; S.owned[k] = true; say(it[1] + ' moved onto your island!'); },
  step: function (i) {
    if (ui.spinning) return; i = +i; var was = S.done[i], key = S.task + '-' + i; S.done[i] = !was;
    if (!was && !S.paid[key]) { S.paid[key] = true; var all = S.done.every(Boolean); celebrate(all ? 30 : 10, all ? 'WHOLE THING DONE!' : 'Yes! One step.'); }
  },
  pet: function () { S.pets = (S.pets || 0) + 1; hearts(); var L = ['Pip purrs. Mrrp!', 'Pip wiggles happily.', 'Pip loves that. So do you.', 'Pip does a tiny spin.', 'Soft, warm and proud of you.']; say(L[S.pets % L.length]); if (S.pets % 8 === 0) { S.sparks += 5; S.earned += 5; say('Pip found 5 sparks for you!'); } },
  balloon: function () { say('Pop! Your balloon floats around again.'); burst(); },
  spin: spin, startstop: startStop,
  len: function (v) { clearInterval(timer); ui.running = false; S.mins = +v; ui.secs = S.mins * 60; },
  pop: function (i) { if (S.popped[i]) return; S.popped[i] = true; if (Object.keys(S.popped).length === 20) say('All popped. So satisfying. Ready for one tiny step?'); },
  sheet: function () { S.popped = {}; S.sheet++; say('Fresh sheet: ' + SHAPES[S.sheet % SHAPES.length][0] + '!'); },
  treat: function (i) { say('Treat time: ' + TREATS[i].toLowerCase() + '. Enjoy it, then come back.'); },
  park: function () { var t = ui.draft.trim(); if (!t) return; S.thoughts.unshift({ id: Date.now(), t: t.slice(0, 200) }); ui.draft = ''; say('Parked. Your brain can let go now.'); },
  donow: function (id) { var th = S.thoughts.filter(function (x) { return x.id == id; })[0]; S.thoughts = S.thoughts.filter(function (x) { return x.id != id; }); celebrate(5, 'Go do it: ' + th.t + '.'); },
  later: function (id) { var th = S.thoughts.filter(function (x) { return x.id == id; })[0]; S.thoughts = S.thoughts.filter(function (x) { return x.id != id; }).concat(th); say('Moved to the bottom. It is safe.'); },
  toss: function (id) { S.thoughts = S.thoughts.filter(function (x) { return x.id != id; }); say('Let go. Lighter already.'); },
  week: function (i) { S.week = +i; },
  logout: function () { if (LIVE) sb.auth.signOut(); leave(); },
  export: function () { var b = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'little-world-data.json'; a.click(); },
  erase: function () {
    if (!confirm('Delete your account and everything saved in little world? This cannot be undone.')) return;
    if (LIVE) { sb.rpc('delete_my_account').then(function (r) { if (r.error) { say('Could not delete. Try again or contact amaris ct.'); render(); } else { sb.auth.signOut(); leave(); } }); }
    else { try { localStorage.removeItem(lkey(user.id)); } catch (e) {} leave(); }
  }
};

/* ---------- auth ---------- */
function authSubmit(form) {
  var f = form.elements, email = f.email ? f.email.value.trim() : '', pw = f.password ? f.password.value : '', name = f.name ? f.name.value.trim() : '';
  ui.err = ''; ui.msg = '';
  if (!LIVE) { if (!name) { ui.err = 'Add a name so I know what to call you.'; return render(); } return enter({ id: 'demo-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-') }, name); }
  if (ui.recovery) { if (pw.length < 8) { ui.err = 'Password needs at least 8 characters.'; return render(); } return sb.auth.updateUser({ password: pw }).then(function (r) { if (r.error) ui.err = r.error.message; else { ui.recovery = false; ui.msg = 'Password updated. You are in!'; } render(); }); }
  if (ui.mode === 'forgot') { if (email.indexOf('@') < 1) { ui.err = 'Add your email.'; return render(); } return sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] }).then(function () { ui.msg = 'If that email has an account, a reset link is on its way.'; render(); }); }
  if (email.indexOf('@') < 1) { ui.err = 'Add an email like you@example.com.'; return render(); }
  if (pw.length < 8) { ui.err = 'Password needs at least 8 characters.'; return render(); }
  if (ui.mode === 'signup') {
    if (!f.agree.checked) { ui.err = 'Please tick the box to agree to the privacy notice.'; return render(); }
    sb.auth.signUp({ email: email, password: pw, options: { data: { name: name }, emailRedirectTo: location.href.split('#')[0] } }).then(function (r) {
      if (r.error) ui.err = r.error.message; else if (!r.data.session) ui.msg = 'Almost there! Check your email and tap the confirm link.'; render();
    });
  } else {
    sb.auth.signInWithPassword({ email: email, password: pw }).then(function (r) { if (r.error) { ui.err = 'That email and password do not match.'; render(); } });
  }
}

/* ---------- views ---------- */
function authView() {
  var m = ui.mode, rec = ui.recovery, title = rec ? 'Choose a new password' : m === 'signup' ? 'Create your account' : m === 'forgot' ? 'Reset your password' : 'Welcome back';
  var h = '<main class="auth"><span class="logo" style="text-align:center">little world</span><h1 style="font-size:24px;text-align:center">' + (LIVE ? title : 'Start your world') + '</h1><form id="authform" class="auth" style="margin:0;padding:0;box-shadow:none" novalidate>';
  if (!LIVE) h += '<label class="field">Your name<input name="name" autocomplete="given-name" maxlength="30"></label><p class="note">Demo mode: no password needed. Your progress saves on this device only.</p>';
  else {
    if (m === 'signup') h += '<label class="field">Your name<input name="name" autocomplete="given-name" maxlength="30"></label>';
    if (!rec) h += '<label class="field">Email<input name="email" type="email" autocomplete="email"></label>';
    if (m !== 'forgot') h += '<label class="field">' + (rec ? 'New password' : 'Password') + ' (8+ characters)<input name="password" type="password" autocomplete="' + (m === 'login' ? 'current-password' : 'new-password') + '"></label>';
    if (m === 'signup') h += '<label style="display:flex;gap:10px;align-items:flex-start;font-size:14px"><input name="agree" type="checkbox" style="width:24px;height:24px;flex:none;margin:0"><span>I have read the <a href="#privacy">privacy notice</a>. I know little world stores my mood and progress.</span></label>';
  }
  if (!rec) h += '<button class="link" data-go="home">Back to the home page</button>';
  h += '<p class="err" role="alert">' + esc(ui.err) + '</p><p class="ok" role="status">' + esc(ui.msg) + '</p><button class="btn" type="submit">' + (!LIVE ? 'Enter little world' : rec ? 'Save password' : m === 'signup' ? 'Create account' : m === 'forgot' ? 'Send reset link' : 'Log in') + '</button></form>';
  if (LIVE && !rec) h += '<button class="link" data-go="' + (m === 'signup' ? 'login' : 'signup') + '">' + (m === 'signup' ? 'I already have an account' : 'I am new, create an account') + '</button>' + (m === 'login' ? '<button class="link" data-go="forgot">Forgot my password</button>' : m === 'forgot' ? '<button class="link" data-go="login">Back to log in</button>' : '');
  return h + '</main>' + privacy() + '<footer>by <a href="https://amarisct.github.io/Amaris/">amaris ct</a></footer>';
}
function privacy() {
  return '<div class="wrap" style="padding-top:0"><details id="privacy"><summary>Privacy notice</summary><p><b>What little world stores:</b> your name, and the moods, energy, sparks, brain dump thoughts, progress notes and wins you add. ' + (LIVE ? 'Signing in also stores your email.' : 'In demo mode all of this stays in your browser and never leaves your device.') + '</p><p><b>Who sees it:</b> only you. ' + (LIVE ? 'Your data is kept in a secure database where each account can read only its own rows. amaris ct does not sell or share it, and there are no ads or trackers.' : '') + '</p><p><b>Your control:</b> use "Download my data" or "Delete my account" any time while signed in.</p><p><b>Not medical advice:</b> little world is a self-help tool, not a diagnosis or treatment. If you are struggling, please reach out to a doctor, a therapist or a crisis line. In the US you can call or text 988.</p></details></div>';
}
function pip(at, happy) {
  var eyes = happy ? '<path d="M-9 -2q3-5 6 0M3 -2q3-5 6 0" stroke="#241748" stroke-width="2.5" fill="none" stroke-linecap="round"/>' : '<circle cx="-6" cy="-2" r="3" fill="#241748"/><circle cx="6" cy="-2" r="3" fill="#241748"/>';
  return '<g ' + at + ' style="cursor:pointer" transform="translate(250 226)"><title>Pip. Tap to pet.</title><ellipse cx="0" cy="12" rx="22" ry="5" fill="#000" opacity=".08"/><path d="M-16-14l-4-14 12 8zM16-14l4-14-12 8z" fill="#FF9EC4"/><ellipse cx="0" cy="0" rx="22" ry="19" fill="#FFB6D5"/>' + eyes + '<ellipse cx="-12" cy="5" rx="4.5" ry="3" fill="#FF7FAE" opacity=".7"/><ellipse cx="12" cy="5" rx="4.5" ry="3" fill="#FF7FAE" opacity=".7"/><path d="M-3 6q3 3 6 0" stroke="#241748" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>';
}
function island(m, grow, o, tap) {
  var tr = 195 - grow * 12, cr = 22 + grow * 6, g = '';
  var at = function (k) { return tap === 'home' ? 'data-h="' + k + '" role="button" tabindex="0"' : tap === 'app' ? 'data-a="' + k + '" role="button" tabindex="0"' : ''; };
  if (o.rainbow) g += '<path d="M90 230a170 170 0 0 1 340 0" fill="none" stroke="#FF6FA5" stroke-width="12"/><path d="M104 230a156 156 0 0 1 312 0" fill="none" stroke="#FFB020" stroke-width="12"/><path d="M118 230a142 142 0 0 1 284 0" fill="none" stroke="#4F7BFF" stroke-width="12"/>';
  if (m < 2) g += '<g ' + at('sun') + ' style="cursor:pointer"><title>Sun. Tap me.</title><circle cx="440" cy="62" r="40" fill="#FFD34E"/><circle cx="428" cy="56" r="4" fill="#241748"/><circle cx="452" cy="56" r="4" fill="#241748"/><path d="M428 72q12 10 24 0" stroke="#241748" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
  if (m >= 1) g += '<g ' + at('cloud') + ' style="cursor:pointer" fill="#fff" class="drift"><title>Cloud. Tap me.</title><circle cx="105" cy="80" r="30"/><circle cx="142" cy="66" r="38"/><circle cx="182" cy="84" r="27"/><rect x="100" y="80" width="88" height="31" rx="15"/><circle cx="132" cy="84" r="3.5" fill="#241748"/><circle cx="156" cy="84" r="3.5" fill="#241748"/></g>';
  if (m === 3) g += '<path d="M110 130l-10 24M150 130l-10 24M190 130l-10 24" stroke="#4A6FD1" stroke-width="7" stroke-linecap="round"/>';
  if (m === 4) g += '<path d="M395 40l-34 62h27l-18 52 55-72h-29l22-42z" fill="#FFB020"/>';
  g += '<g class="bobsoft"><path d="M70 240h380c-30 55-95 70-130 105-35 24-70 8-90-24-45-12-130-30-160-81z" fill="#B98968"/><ellipse cx="260" cy="238" rx="195" ry="42" fill="#7FD39A"/><rect x="120" y="170" width="76" height="62" rx="8" fill="#FF9EC4"/><path d="M110 178l48-42 48 42z" fill="#7B5CD6"/><rect x="147" y="200" width="22" height="32" rx="10" fill="#FFF3C4"/><circle cx="156" cy="190" r="6" fill="#FFF3C4"/>';
  g += '<g ' + at('tree') + ' style="cursor:pointer"><title>Tree. Tap to water it.</title><path d="M300 235V' + tr + '" stroke="#8A5A3B" stroke-width="12" stroke-linecap="round"/><circle cx="300" cy="' + tr + '" r="' + cr + '" fill="#3FAE6B"/>' + (grow > 2 ? '<circle cx="' + (292 - cr / 3) + '" cy="' + (tr - 4) + '" r="5" fill="#FF6FA5"/><circle cx="' + (306 + cr / 3) + '" cy="' + (tr + 6) + '" r="5" fill="#FFD34E"/>' : '') + '</g>';
  if (o.cat) g += '<g fill="#4B3A7A"><ellipse cx="98" cy="244" rx="22" ry="14"/><circle cx="118" cy="230" r="13"/><path d="M108 222l2-15 9 9zM121 216l9-9 1 15z"/></g>';
  if (o.pond) g += '<ellipse cx="370" cy="252" rx="46" ry="14" fill="#5BB8F0"/><ellipse cx="362" cy="250" rx="14" ry="4" fill="#fff" opacity=".5"/>';
  g += pip(at('pet'), ui.happy) + '</g>';
  if (o.balloon) g += '<g ' + at('balloon') + ' style="cursor:pointer" class="bobsoft"><title>Balloon. Tap to pop.</title><ellipse cx="60" cy="150" rx="26" ry="32" fill="#FF6FA5"/><ellipse cx="50" cy="138" rx="6" ry="9" fill="#fff" opacity=".5"/><path d="M60 182q-8 30 28 58" stroke="#241748" stroke-width="2" fill="none"/></g>';
  return '<svg viewBox="0 0 520 360" role="group" aria-label="Your floating island. Tap things on it." style="width:100%;display:block">' + g + '</svg>';
}
function appView() {
  var lvl = 1 + Math.floor(S.earned / 100), shape = SHAPES[S.sheet % SHAPES.length], left = 20 - Object.keys(S.popped).length, T = TASKS[S.task], h = '';
  var wk = weekIndex(today()), bars = []; for (var i = 7; i >= 0; i--) { var w = wk - i, c = 0; for (var d in S.wins) if (weekIndex(d) === w) c += S.wins[d]; bars.push(c); }
  var mx = Math.max.apply(null, bars.concat([1])), sel = S.week < 0 ? 7 : S.week;
  h += '<div class="wrap app"><aside class="side"><div class="top"><div><span class="logo">little world</span> <span style="font-size:14px;color:#5B4D85">by amaris ct</span></div><div class="lvl"><span>Level ' + lvl + '</span><div class="bar" style="width:100px"><i style="width:' + (S.earned % 100) + '%;background:#E8A200"></i></div><span>' + S.sparks + ' sparks</span></div></div>';
  h += '<div style="display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:12px"><b>Hi ' + esc(S.name || 'friend') + '!</b><button class="btn line" style="min-height:44px" data-a="logout">Log out</button></div>';
  h += '<div class="buddy" role="status"><svg class="bob" viewBox="0 0 60 60" aria-hidden="true" width="44" height="44"><circle cx="30" cy="32" r="24" fill="#FF9EC4"/><circle cx="22" cy="28" r="4" fill="#241748"/><circle cx="38" cy="28" r="4" fill="#241748"/><path d="M21 39q9 9 18 0" stroke="#241748" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 8V2" stroke="#FFD34E" stroke-width="5" stroke-linecap="round"/></svg><span>' + esc(ui.buddy) + '</span></div><nav class="appnav" aria-label="Jump to"><a href="#home">Home</a><a href="#weather">Weather and island</a><a href="#one">One tiny thing</a><a href="#focus">Focus timer</a><a href="#fidget">Fidget break</a><a href="#treats">Dopamine menu</a><a href="#braindump">Brain dump</a><a href="#progress">Progress</a><a href="#notes">Doing now and next</a><button class="link" data-a="export">Download my data</button><button class="link" data-a="erase">Delete my account</button></nav></aside><div class="main">';
  var hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var strk = 0, now0 = new Date(), i0 = (S.wins[today()] || 0) > 0 ? 0 : 1;
  for (var q = i0; q < 400; q++) { if ((S.wins[iso(new Date(now0.getFullYear(), now0.getMonth(), now0.getDate() - q, 12))] || 0) > 0) strk++; else break; }
  var plan = [['Check in with your mood', S.trail.length > 0, '#weather'], ['Finish one tiny step', (S.wins[today()] || 0) > 0, '#one'], ['Say hi to Pip', (S.pets || 0) > 0, '#weather']], pd = plan.filter(function (x) { return x[1]; }).length;
  h += '<section class="card w" id="home"><h2>' + greet + ', ' + esc(S.name || 'friend') + '!</h2><p style="color:#5B4D85">' + (pd === 3 ? 'Your whole plan is done. Anything else is a bonus.' : 'Here is your day at a glance. Three small things is a full day.') + '</p><div class="glance"><div class="gl" style="background:#FFE3A3"><span>Level</span><b>' + lvl + '</b><div class="bar"><i style="width:' + (S.earned % 100) + '%;background:#E8A200"></i></div></div><div class="gl" style="background:#FFE0EE"><span>Streak</span><b>' + strk + (strk === 1 ? ' day' : ' days') + '</b><small>' + (strk ? 'Keep it gentle.' : 'Your first win starts it.') + '</small></div><div class="gl" style="background:#DCEBFF"><span>Wins this week</span><b>' + bars[7] + '</b><small>' + S.sparks + ' sparks to spend</small></div><div class="gl" style="background:#DBF5E4"><span>Mood now</span><b>' + MOODS[S.mood][0] + '</b><small>' + (S.energy <= 2 ? 'Low battery, go gentle.' : 'Battery ' + S.energy + ' of 5') + '</small></div></div><div class="plan"><div class="bar" style="height:16px"><i style="width:' + Math.round(pd / 3 * 100) + '%;background:#3FAE6B"></i></div>' + plan.map(function (x) { return '<a class="pl' + (x[1] ? ' on' : '') + '" href="' + x[2] + '"><span class="dot"></span>' + x[0] + '</a>'; }).join('') + '<a class="btn mint" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="#one">Next: ' + TASKS[S.task][0] + '</a></div></section>';
  h += '<section class="hero" id="weather" style="background:' + MOODS[S.mood][1] + '">' + ui.conf.map(function (c) { return '<span class="conf" aria-hidden="true" style="left:' + c.x + '%;top:' + c.y + '%;background:' + c.c + ';border-radius:' + c.r + '"></span>'; }).join('');
  h += '<div><h1>How\'s the weather in your head?</h1><div class="chips">' + MOODS.map(function (m, i) { return '<button class="pill' + (i === S.mood ? ' on' : '') + '" aria-pressed="' + (i === S.mood) + '" data-a="mood" data-v="' + i + '">' + m[0] + '</button>'; }).join('') + '</div><p class="tip">' + MOODS[S.mood][2] + '</p>';
  h += '<div class="chips"><b>Mood trail:</b>' + S.trail.map(function (t, i) { return '<button class="chip" data-a="untrail" data-v="' + i + '" aria-label="Delete ' + t + ' from mood trail">' + t + ' ✕</button>'; }).join('') + (S.trail.length ? '<button class="chip" style="background:transparent;border:2px solid #241748" data-a="cleartrail">Clear all</button>' : '') + '</div>';
  h += '<div class="chips"><b>Energy battery:</b>' + [1, 2, 3, 4, 5].map(function (v) { return '<button class="batt' + (v <= S.energy ? ' on' : '') + '" aria-label="Energy ' + v + ' of 5" aria-pressed="' + (v === S.energy) + '" data-a="energy" data-v="' + v + '"></button>'; }).join('') + '</div></div>';
  h += '<div>' + island(S.mood, Math.min(Object.keys(S.paid).length + Math.floor((S.pets || 0) / 8), 6), S.owned, 'app') + '<p style="text-align:center;font-weight:800">Spend sparks to decorate</p><div class="chips" style="justify-content:center">' + SHOP.map(function (s) { return '<button class="pill" style="' + (S.owned[s[0]] ? 'background:#9BE5B5' : '') + '" data-a="buy" data-v="' + s[0] + '">' + s[1] + (S.owned[s[0]] ? ' added' : ' · ' + s[2]) + '</button>'; }).join('') + '</div></div></section>';
  h += '<div class="row"><section class="card dark" id="one"><h2>Just one thing</h2><p class="fred" style="font-size:20px;color:#FFD34E">' + T[0] + '</p>' + T[1].map(function (l, i) { return '<button class="step' + (S.done[i] ? ' on' : '') + '" aria-pressed="' + S.done[i] + '" data-a="step" data-v="' + i + '"><span class="dot"></span>' + l + '</button>'; }).join('') + '<button class="btn gold" data-a="spin">' + (ui.spinning ? 'Spinning...' : "Can't choose? Spin for me") + '</button></section>';
  h += '<section class="card w" id="focus" style="align-items:center"><h2>Focus with me</h2><div class="ring" id="ring" style="background:conic-gradient(#6B47D6 ' + Math.round((1 - ui.secs / (S.mins * 60)) * 360) + 'deg,#ECE6FF 0)"><b id="clock">' + Math.floor(ui.secs / 60) + ':' + String(ui.secs % 60).padStart(2, '0') + '</b></div><div class="chips">' + [2, 5, 15].map(function (v) { return '<button class="pill' + (v === S.mins ? ' on' : '') + '" style="background:#F4F0FF" data-a="len" data-v="' + v + '">' + v + ' min</button>'; }).join('') + '</div><button class="btn mint" style="width:100%" data-a="startstop">' + (ui.running ? 'Pause' : 'Start focusing') + '</button></section>';
  h += '<section class="card blu" id="fidget"><h2>Fidget break</h2><p>Pop all the ' + shape[0] + '. ' + left + ' left.</p><div class="grid5">' + Array.apply(null, Array(20)).map(function (_, i) { var p = S.popped[i]; return '<button data-a="pop" data-v="' + i + '" aria-label="' + (p ? 'Popped' : 'Pop number ' + (i + 1)) + '"><svg viewBox="0 0 48 48" aria-hidden="true" style="transform:scale(' + (p ? .6 : 1) + ')"><path d="' + shape[3] + '" fill="' + (p ? 'none' : shape[1]) + '" stroke="' + shape[2] + '" stroke-width="3" stroke-linejoin="round"/></svg></button>'; }).join('') + '</div><button class="btn" style="background:#fff;color:#241748;min-height:44px" data-a="sheet">New sheet</button></section></div>';
  h += '<div class="row"><section class="card pink" id="treats"><h2>Dopamine menu</h2><p>Need a boost? Pick a healthy little treat.</p><div class="chips">' + TREATS.map(function (t, i) { return '<button class="pill" style="border-radius:16px;min-height:48px" data-a="treat" data-v="' + i + '">' + t + '</button>'; }).join('') + '</div></section>';
  h += '<section class="card yel" id="braindump"><h2>Brain dump</h2><label for="dump">Park it, then sort it when you are ready.</label><div class="inline"><input id="dump" class="inp" maxlength="200" value="' + esc(ui.draft) + '" placeholder="wait, I need to..."><button class="btn" style="min-height:48px" data-a="park">Park it</button></div>' + S.thoughts.map(function (t) { return '<div class="thought"><span>' + esc(t.t) + '</span><button class="pill" style="background:#9BE5B5" data-a="donow" data-v="' + t.id + '">Do now</button><button class="pill" style="background:#DCEBFF" data-a="later" data-v="' + t.id + '">Later</button><button class="pill" style="background:#FFE0EE" data-a="toss" data-v="' + t.id + '">Let go</button></div>'; }).join('') + '</section></div>';
  h += '<div class="row"><section class="card w" id="progress" style="flex-grow:2"><h2>Am I moving up?</h2><p style="color:#5B4D85">Wins per week for the last 8 weeks. Tap a week. Dips are allowed.</p><div class="weeks">' + bars.map(function (b, i) { return '<button class="' + (i === sel ? 'on' : '') + '" style="height:' + (8 + b / mx * 92) + '%" data-a="week" data-v="' + i + '" aria-label="' + (i === 7 ? 'This week' : (7 - i) + ' weeks ago') + ': ' + b + ' wins"></button>'; }).join('') + '</div><p style="font-weight:800">' + (sel === 7 ? 'This week' : (7 - sel) + ' week' + (7 - sel > 1 ? 's' : '') + ' ago') + ': ' + bars[sel] + ' win' + (bars[sel] === 1 ? '' : 's') + (bars[7] === 0 && S.earned <= 20 ? '. Your first win starts the climb.' : '') + '</p></section>';
  h += '<section class="card w"><h2>How I am doing in life</h2>' + S.areas.map(function (a, i) { return '<div class="area"><label for="ar' + i + '"><span>' + esc(a.n) + '</span><span>' + a.p + '%</span></label><input id="ar' + i + '" type="range" min="0" max="100" value="' + a.p + '" data-area="' + i + '"></div>'; }).join('') + '</section></div>';
  h += '<div class="row" id="notes"><section class="card pink"><h2>Doing now</h2><label class="field" for="now">What I am working on</label><input id="now" class="inp" data-field="now" maxlength="120" value="' + esc(S.now) + '"></section><section class="card blu"><h2>Next quest</h2><label class="field" for="next">What I want to do next</label><input id="next" class="inp" data-field="next" maxlength="120" value="' + esc(S.next) + '"></section></div>';
  h += privacy() + '<div class="chips" style="justify-content:center"><button class="link" data-a="export">Download my data</button><button class="link" data-a="erase">Delete my account</button></div><footer>little world by <a href="https://amarisct.github.io/Amaris/">amaris ct</a> · ' + (LIVE ? 'synced to your account' : 'demo mode, saved on this device') + '</footer></div></div>';
  return h;
}


var STARS = [[8, 20], [24, 55], [40, 15], [55, 60], [70, 25], [85, 58], [15, 78], [62, 82]];
var TILES = [['Mood weather', 'Tell it how your head feels and the sky changes with you. No wrong answers.', '#FFE3A3'], ['One tiny thing', "Can't choose? Spin once and get three small steps.", '#FFE0EE'], ['Focus and fidget', 'A 2, 5 or 15 minute timer, plus pop-it sheets that change shape.', '#DCEBFF'], ['Brain dump', 'Park a random thought, then do it, save it for later or let it go.', '#FFE9A8'], ['Pip and your island', 'Wins earn sparks. Sparks decorate your island and Pip cheers you on.', '#DBF5E4']];
var HM = { sun: ['Sun says: you showed up. That counts.', 0], cloud: ['Cloud drifts by. Brain fog is allowed here.', 2], tree: ['Splash! Your tree grew a little.', 0], pet: ['Pip purrs. Mrrp!', 0], balloon: ['Pop! Balloons float back for free.', 0] };
var H = {
  sun: function () { ui.h.mood = ui.h.mood === 0 ? 1 : 0; ui.h.msg = HM.sun[0]; burst(['#FFD34E', '#FFE3A3']); },
  cloud: function () { ui.h.mood = ui.h.mood === 3 ? 1 : 3; ui.h.msg = HM.cloud[0]; },
  tree: function () { ui.h.trees = ui.h.trees >= 6 ? 1 : ui.h.trees + 1; ui.h.msg = ui.h.trees >= 6 ? 'Full bloom! Tap again to replant.' : HM.tree[0]; burst(['#3FAE6B', '#9BE5B5']); },
  pet: function () { ui.h.pets++; ui.h.msg = HM.pet[0] + ' (' + ui.h.pets + ' pets)'; hearts(); },
  balloon: function () { ui.h.msg = HM.balloon[0]; burst(); },
  mood: function (i) { ui.h.mood = +i; ui.h.msg = MOODS[i][2]; },
  star: function (i) { ui.h.caught[i] = true; var n = Object.keys(ui.h.caught).length; ui.h.msg = n === STARS.length ? 'All the stars! Pip is doing a happy dance.' : n + ' of ' + STARS.length + ' caught.'; if (n === STARS.length) { hearts(); } else burst(['#FFD34E']); },
  sprinkle: function () { ui.h.caught = {}; ui.h.msg = 'More stars appeared!'; },
  tile: function (i) { ui.h.tile = ui.h.tile === +i ? -1 : +i; },
  ring: function () { ui.h.ring = ui.h.ring >= 4 ? 0 : ui.h.ring + 1; ui.h.msg = ui.h.ring === 4 ? 'Focus round done! Pip is proud.' : 'Focusing... ' + (4 - ui.h.ring) + ' to go.'; if (ui.h.ring === 4) burst(); },
  enter: function () { ui.home = false; window.scrollTo(0, 0); }
};
function homeView() {
  var h = ui.h, mood = MOODS[h.mood], n = Object.keys(h.caught).length;
  var out = '<div class="wrap home"><div class="top"><div><span class="logo">little world</span> <span style="font-size:14px;color:#5B4D85">by amaris ct</span></div><nav class="deskn" aria-label="Page sections"><a href="#peek">A peek inside</a><a href="#inside">What is inside</a><a href="#how">How it works</a><a href="#privacy">Privacy</a></nav><button class="btn line" style="min-height:44px" data-h="enter">' + (LIVE ? 'Log in' : 'Open my world') + '</button></div>';
  out += '<section class="hero big" style="background:' + mood[1] + '">' + ui.conf.map(function (c) { return '<span class="conf" aria-hidden="true" style="left:' + c.x + '%;top:' + c.y + '%;background:' + c.c + ';border-radius:' + c.r + '"></span>'; }).join('');
  out += '<div><h1>A tiny world that grows with your wins.</h1><p style="font-size:18px">A life tracker made for ADHD brains. Playful on purpose. No day is ever wrong.</p><p class="tip" role="status">' + esc(h.msg) + '</p><div class="chips"><button class="btn gold" style="min-height:56px;font-size:18px" data-h="enter">' + (LIVE ? 'Start for free' : 'Start my world') + '</button><span style="font-weight:800">or poke the island! ☝</span></div><p class="desk hint">Keyboard: press 1 to 5 to change the weather, S for more stars.</p></div>';
  out += '<div>' + island(h.mood, h.trees, { cat: true, pond: true, balloon: true, rainbow: h.mood === 0 }, 'home') + '<p style="text-align:center;font-weight:800">Tap the sun, the cloud, the tree, Pip and the balloon.</p></div></section>';
  out += '<div class="row"><section class="card w"><h2>Pick your weather</h2><p>This is how little world starts every day.</p><div class="chips">' + MOODS.map(function (m, i) { return '<button class="pill' + (i === h.mood ? ' on' : '') + '" style="background:' + m[1] + '" aria-pressed="' + (i === h.mood) + '" data-h="mood" data-v="' + i + '">' + m[0] + '</button>'; }).join('') + '</div><p class="tip" style="background:' + mood[1] + '">' + mood[2] + '</p><div class="desk" style="margin-top:6px">' + island(h.mood, h.trees, { cat: true, pond: true, balloon: true, rainbow: h.mood === 0 }, '').replace('<svg ', '<svg style="width:100%;border-radius:20px;background:' + mood[1] + '" ') + '</div></section>';
  out += '<section class="card dark"><h2>Catch the stars</h2><p>' + (n === STARS.length ? 'You got them all!' : n + ' of ' + STARS.length + ' caught') + '</p><div class="sky">' + STARS.map(function (p, i) { return h.caught[i] ? '' : '<button class="star" style="left:' + p[0] + '%;top:' + p[1] + '%;animation-delay:' + (i * .3) + 's" data-h="star" data-v="' + i + '" aria-label="Catch star ' + (i + 1) + '"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3l6 13 15 2-11 10 3 15-13-8-13 8 3-15L3 18l15-2z" fill="#FFD34E" stroke="#8A5A00" stroke-width="3" stroke-linejoin="round"/></svg></button>'; }).join('') + '</div><button class="btn gold" data-h="sprinkle">Sprinkle more stars</button></section></div>';
  var rp = h.ring * 25, wk = [3, 5, 4, 7, 6, 9, 11];
  out += '<section class="card w desk peek" id="peek"><h2>A peek inside</h2><p>This is what your world looks like once you are in. Try the focus ring.</p><div class="win"><div class="winbar"><i></i><i></i><i></i><span>little world</span></div><div class="winbody"><div class="mini"><b>Level 3</b><div class="bar"><i style="width:62%;background:#E8A200"></i></div><span>240 sparks</span></div><div class="mini ringc"><button class="ring" style="width:130px;height:130px;border:0;background:conic-gradient(#6B47D6 ' + (rp * 3.6) + 'deg,#ECE6FF 0)" data-h="ring" aria-label="Focus round: tap to advance"><b style="width:100px;height:100px;font-size:26px">' + (rp ? rp + '%' : 'Start') + '</b></button></div><div class="mini"><b>This week</b><div class="weeks" style="height:90px">' + wk.map(function (v, i) { return '<button class="' + (i === 6 ? 'on' : '') + '" style="height:' + (v * 8) + '%" tabindex="-1" aria-hidden="true"></button>'; }).join('') + '</div></div><div class="mini"><b>Mood trail</b><div class="chips"><span class="chip">Okay</span><span class="chip">Sunny</span><span class="chip">Foggy</span></div></div></div></div></section>';
  out += '<section class="card w" id="inside"><h2>What is inside</h2><p>Tap a card.</p><div class="tiles">' + TILES.map(function (t, i) { var o = h.tile === i; return '<button class="tile' + (o ? ' open' : '') + '" style="background:' + t[2] + '" aria-expanded="' + o + '" data-h="tile" data-v="' + i + '"><b>' + t[0] + '</b>' + (o ? '<span>' + t[1] + '</span>' : '') + '</button>'; }).join('') + '</div></section>';
  out += '<section class="card yel desk" id="how"><h2>How it works</h2><div class="steps">' + [['1', 'Check in', 'Pick the weather in your head. It takes five seconds.'], ['2', 'Do one tiny thing', 'Spin, get three small steps, and start a timer.'], ['3', 'Watch it grow', 'Sparks decorate your island and your weekly climb shows up.']].map(function (x) { return '<div class="stp"><span>' + x[0] + '</span><b>' + x[1] + '</b><p>' + x[2] + '</p></div>'; }).join('') + '</div></section>';
  out += privacy() + '<footer>little world by <a href="https://amarisct.github.io/Amaris/">amaris ct</a> · ' + (LIVE ? 'free to join' : 'saves on your device') + '</footer></div>';
  return out;
}

/* ---------- render + events ---------- */
function render() {
  var ae = document.activeElement, id = ae && ae.id, pos = ae && ae.selectionStart, sc = window.scrollY;
  $app.innerHTML = user && S ? appView() : ui.home ? homeView() : authView();
  if (id) { var el = document.getElementById(id); if (el && el.tagName === 'INPUT') { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
  window.scrollTo(0, sc);
}
$app.addEventListener('click', function (e) {
  var hb = e.target.closest('[data-h]'); if (hb && !S) { H[hb.dataset.h](hb.dataset.v); return render(); }
  var go = e.target.closest('[data-go]'); if (go) { if (go.dataset.go === 'home') ui.home = true; else ui.mode = go.dataset.go; ui.err = ui.msg = ''; return render(); }
  var b = e.target.closest('[data-a]'); if (!b || !S) return;
  A[b.dataset.a](b.dataset.v); if (b.dataset.a !== 'logout' && b.dataset.a !== 'erase') { save(); render(); }
});
$app.addEventListener('submit', function (e) { if (e.target.id === 'authform') { e.preventDefault(); authSubmit(e.target); } });
$app.addEventListener('input', function (e) {
  var t = e.target;
  if (t.id === 'dump') ui.draft = t.value;
  else if (t.dataset.field) { S[t.dataset.field] = t.value; save(); }
  else if (t.dataset.area) { S.areas[+t.dataset.area].p = +t.value; var lab = t.previousElementSibling.lastElementChild; lab.textContent = t.value + '%'; save(); }
});
document.addEventListener('keydown', function (e) {
  if (S || !ui.home || /INPUT|TEXTAREA|SUMMARY/.test(e.target.tagName) || e.metaKey || e.ctrlKey) return;
  if (e.key >= '1' && e.key <= '5') { H.mood(+e.key - 1); render(); } else if (e.key === 's' || e.key === 'S') { H.sprinkle(); render(); }
});
$app.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('role') === 'button') { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; } if (e.key === 'Enter' && e.target.id === 'dump') { e.preventDefault(); A.park(); save(); render(); } });

document.addEventListener('pointerdown', function (e) {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sp = document.createElement('i'); sp.className = 'spark'; sp.style.left = e.pageX + 'px'; sp.style.top = e.pageY + 'px'; document.body.appendChild(sp); setTimeout(function () { sp.remove(); }, 700);
});
if (LIVE) {
  sb.auth.onAuthStateChange(function (ev, session) {
    if (ev === 'PASSWORD_RECOVERY') { ui.recovery = true; ui.home = false; }
    if (session && session.user) { if (!user || user.id !== session.user.id) enter(session.user, session.user.user_metadata && session.user.user_metadata.name); }
    else if (user) leave();
    else render();
  });
} else { try { var last = localStorage.getItem('littleworld:last'); } catch (e) {} render(); }
})();
