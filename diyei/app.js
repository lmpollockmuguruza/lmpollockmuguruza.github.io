/* ═══════════════════════════════════════════════════════
   Diyéi — the page
   One screen. A stage that assembles itself and a caption
   underneath, like a subtitle: one sentence, one thing to
   do, then the next.
   ═══════════════════════════════════════════════════════ */

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const KEY = 'tenMinutes';

const INTRO = {
    id: 'intro', rail: 'Before',
    setup(L) { L.prep(Engine.A, 1, { override: () => ['kick'] }); },
    steps: [
        { big: true, t: 'Diyéi', s: 'Learn how DJs mix, from scratch, one piece at a time. Ten minutes of music by the end.', go: 'Start the lessons',
          run(L) { const b = L.box('alt'); b.innerHTML = '<button class="link" id="toFree">Or skip ahead and just play</button>'; b.firstChild.addEventListener('click', () => chapter(CH.length - 1)); } },
        { t: 'Where are you coming from?', s: 'Optional. It tweaks a few comparisons.',
          run(L) {
              const box = L.box('chips');
              const paint = () => box.innerHTML = ORIGINS.map(([k, n]) => `<button class="chip" role="radio" data-o="${k}" aria-checked="${S.origin === k}">${n}</button>`).join('');
              paint();
              box.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b) return; S.origin = S.origin === b.dataset.o ? null : b.dataset.o; save(); paint(); });
          } },
        { t: 'Headphones help.', s: `Phone speakers can’t play bass. On an iPhone, turn off silent mode. Test: ${w('kick', 'kick')}, ${w('bass', 'bass')}.`, go: 'Start' }
    ]
};
const FREE = {
    id: 'free', rail: 'Free play', free: true,
    setup(L) { const { A, B } = Engine; L.prep(A, 0, {}); L.prep(B, 1, { fader: 0 }); },
    steps: [{ t: 'The whole board.', s: 'Play with anything. If something sounds off, a tip will show up here.', go: 'Lessons', run(L) { Helper(L); } }]
};
const CH = [INTRO, ...LESSONS, FREE];
const ALL = [...new Set(CH.flatMap(c => c.steps.flatMap(s => s.show || [])))];
const FROM = { latin: 'From reggaeton', hiphop: 'From hip-hop', pop: 'From pop', rock: 'From rock', house: 'From house', none: 'For anyone' };

/* ─── Saved place ─── */
const S = (() => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    return { cur: Math.min(CH.length - 1, s.cur | 0), done: new Set(s.done || []), origin: s.origin || null, all: !!s.all, passed: new Set(s.passed || []), demos: s.demos !== false, seen: new Set(s.seen || []) };
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ cur: S.cur, done: [...S.done], origin: S.origin, all: S.all, passed: [...S.passed], demos: S.demos, seen: [...S.seen] })); } catch (e) {} };

/* ─── Theme, as on the rest of the site ─── */
(function () {
    const html = document.documentElement;
    const ls = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const initial = () => { const s = ls('theme'); return s === 'dark' || s === 'light' ? s : (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); };
    const apply = t => t === 'dark' ? html.setAttribute('data-theme', 'dark') : html.removeAttribute('data-theme');
    const custom = () => !!(window.SitePalette && SitePalette.active());
    if (!custom()) apply(initial());
    document.addEventListener('DOMContentLoaded', () => $('#themeToggle').addEventListener('click', () => {
        const t = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; apply(t); try { localStorage.setItem('theme', t); } catch (e) {}
    }));
})();

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2600); }

/* ─── The kit each chapter and step gets ─── */
let c = 0, j = 0, L = null;
const fire = (e, ...a) => L && !Demo.busy() && (L.handlers[e] || []).forEach(fn => fn(...a));

function kit() {
    const x = $('#capX'), sideOf = D => D === Engine.A ? 'a' : 'b';
    let row = null;
    const K = {
        handlers: {}, state: {}, line: null, padFn: null,
        on(e, fn) { (K.handlers[e] = K.handlers[e] || []).push(fn); },
        say(h) { $('#capSay').innerHTML = h || ''; },
        box(cls) { const d = document.createElement('div'); d.className = cls; x.appendChild(d); return d; },
        row() { return row || (row = K.box('row')); },
        dots(n) {
            const d = K.row().appendChild(Object.assign(document.createElement('span'), { className: 'dots' }));
            d.innerHTML = '<i></i>'.repeat(n);
            return { set: k => [...d.children].forEach((e, i) => e.classList.toggle('on', i < k)) };
        },
        pad(label, fn) {
            const b = document.createElement('button'); b.className = 'pad'; b.type = 'button'; b.innerHTML = `${label}<span>or space</span>`;
            const hit = e => { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); fn(e); };
            b.addEventListener('pointerdown', e => { e.preventDefault(); hit(e); });
            K.row().prepend(b); K.padFn = hit;
        },
        seq(items) {
            const d = K.box('seq');
            const o = { at: 0, next() { o.at++; K.base = Demo.snapshot(); paint(); if (o.at >= items.length) K.pass(''); } };
            const paint = () => { d.innerHTML = `<span class="seq-n">${Math.min(o.at + 1, items.length)} of ${items.length}</span><span class="seq-t">${items[Math.min(o.at, items.length - 1)]}</span><span class="dots">${items.map((_, i) => `<i class="${i < o.at ? 'on' : ''}"></i>`).join('')}</span>`; K.say(''); };
            paint(); return o;
        },
        pass(msg) {
            if (msg !== undefined) K.say(msg);
            S.passed.add(CH[c].id + ':' + j); save();
            const g = $('#go'); g.disabled = false; g.classList.remove('ready'); void g.offsetWidth; g.classList.add('ready');
            $('#skip').hidden = true;
        },
        prep(D, ti, o = {}) {
            const s = sideOf(D);
            D.stop(); D.override = null; D.load(Engine.TRACKS[ti], (o.bar || 0) * 16);
            D.override = o.override || null;
            if (o.bpm) D.rate = o.bpm / Engine.TRACKS[ti].bpm;
            (o.mute || []).forEach(k => D.muted.add(k));
            D.fader = o.fader ?? 1; D.eq = { low: o.low ?? 0, mid: 0, high: 0 }; D.filter = 0;
            if (Engine.ready()) D.apply();
            ['eqh', 'eqm', 'flt'].forEach(k => Board.setQuiet(`${k}-${s}`, 0));
            Board.setQuiet('vol-' + s, D.fader); Board.setQuiet('eql-' + s, D.eq.low);
            Board.paintDeck(D);
        },
        mix(o) {
            [['a', Engine.A], ['b', Engine.B]].forEach(([s, D]) => {
                const m = o[s]; if (!m) return;
                if (m.fader !== undefined) { D.fader = m.fader; Board.setQuiet('vol-' + s, m.fader); }
                if (m.low !== undefined) { D.eq.low = m.low; Board.setQuiet('eql-' + s, m.low); }
                if (Engine.ready()) D.apply();
            });
        }
    };
    return K;
}

/* which pieces are on the board at chapter c, step j */
function keysAt(ci, sj) {
    if (S.all || CH[ci].free) return ALL;
    const k = [];
    CH.forEach((C, i) => C.steps.forEach((st, n) => { if (i < ci || (i === ci && n <= sj)) k.push(...(st.show || [])); }));
    return k;
}
function earsAt(ci) {
    Board.heard.clear();
    if (S.all || ci > 2 || CH[ci].free) Engine.STEMS.forEach(k => Board.heard.add(k)); else if (ci === 2) Board.heard.add('kick');
    Board.paintDeck(Engine.A); Board.paintDeck(Engine.B);
}

function chapter(ci, sj = 0) {
    Demo.stop();
    Engine.stopPreview();
    c = ci; S.cur = ci; save();
    earsAt(ci);
    Board.setQuiet('xf', 0); Engine.A.xf = Engine.B.xf = 1;
    L = kit();
    if (CH[ci].setup) CH[ci].setup(L);
    step(sj);
    menu();
}

function step(sj) {
    const C = CH[c], n = C.steps.length;
    Demo.stop(); clearTimeout(step.auto); $('#cap').classList.remove('demo'); $('#showMe').hidden = true;
    j = sj; L.handlers = {}; L.padFn = null;
    $('#capX').innerHTML = ''; L.say(''); L.row = (() => { let r = null; return () => r || (r = L.box('row')); })();
    const cap = $('#cap'); cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
    cap.classList.toggle('big', !!(C.steps[sj] && C.steps[sj].big));
    cap.classList.toggle('fin', sj >= n);
    cap.classList.toggle('free', !!C.free); cap.classList.remove('tipping');

    $('#kNum').textContent = C.free ? 'Free play' : c ? `${C.rail}, lesson ${c} of ${LESSONS.length}` : '';
    $('#pips').innerHTML = c && !C.free ? Array.from({ length: n + 1 }, (_, i) => `<i class="${i < sj ? 'on' : i === sj ? 'now' : ''}"></i>`).join('') : '';
    $('#wNum').textContent = c && !C.free ? String(c) : ''; $('#wName').textContent = c ? C.rail : 'Lessons';
    $('#back').hidden = sj === 0;
    $('#again').hidden = c === 0 || !!C.free;
    const bridge = sj === 0 && S.origin && C.bridge && C.bridge[S.origin];
    $('#capB').hidden = !bridge; if (bridge) $('#capB').innerHTML = `<b>${FROM[S.origin]}</b> ${bridge}`;

    const go = $('#go'); go.disabled = false; go.classList.remove('ready');
    $('#skip').hidden = true;

    if (sj >= n) {                       /* the lesson, done */
        Board.setOpen(keysAt(c, n - 1)); Board.focus(null);
        if (c) { S.done.add(C.id); save(); }
        $('#capT').textContent = L.line || C.done;
        const nx = CH[c + 1];
        $('#capS').textContent = nx ? `Next: ${nx.rail.toLowerCase()}.` : 'That’s the course. There’s more out there.';
        $('#goWord').textContent = nx ? (nx.free ? 'Keep playing' : 'Next lesson') : 'Where to go next';
        progress(); menu();
        return;
    }
    const st = C.steps[sj];
    Board.setOpen(keysAt(c, sj));
    $('#capT').innerHTML = typeof st.t === 'function' ? st.t(L) : st.t;
    $('#capS').innerHTML = st.s || '';
    $('#goWord').textContent = st.go || 'Continue';
    Board.focus(st.focus ? st.focus[0] : null, st.focus ? st.focus[1] : '', st.focus && st.focus[2]);
    if (st.run) st.run(L);
    if (st.task) {
        const before = S.passed.has(C.id + ':' + sj);
        go.disabled = !before; $('#skip').hidden = before;
        st.task(L);
    }
    L.base = Demo.snapshot();
    /* show me: the first time here it plays by itself, unless demos are off */
    const key = C.id + ':' + sj;
    if (DEMOS[key]) {
        $('#showMe').hidden = false;
        if (S.demos && !S.seen.has(key)) step.auto = setTimeout(() => { if (CH[c].id + ':' + j === key) demo(); }, 1100);
    }
}

async function demo() {
    const key = CH[c].id + ':' + j, script = DEMOS[key]; if (!script) return;
    S.seen.add(key); save();
    const cap = $('#cap'); cap.classList.add('demo'); $('#demoSay').textContent = 'Watch.';
    Board.focus(null);
    const done = await Demo.play(script, L, L.base);
    if (CH[c].id + ':' + j !== key) return;
    cap.classList.remove('demo');
    const st = CH[c].steps[j]; if (st && st.focus) Board.focus(st.focus[0], st.focus[1], st.focus[2]);
    /* let the lesson see the board as it really is now, not as it was before the demo */
    Object.keys(Board.ctl).forEach(k => fire('input', k, Board.ctl[k].value));
    L.say('Your turn.');
}
const demoWord = () => { $('#demoToggle').textContent = S.demos ? 'Show-me demos: on' : 'Show-me demos: off'; };

let resuming = false;
function advance() {
    if (resuming) { resuming = false; chapter(c); return; }
    const C = CH[c];
    if (C.free) { sheet('#menu'); return; }
    if (c === 0 && j >= C.steps.length - 1) { chapter(1); return; }
    if (j >= C.steps.length) { if (CH[c + 1]) chapter(c + 1); else sheet('#after'); return; }
    step(j + 1);
}

/* ─── Menu ─── */
function menu() {
    $('#lessons').innerHTML = LESSONS.map((l, i) => `<li class="${S.done.has(l.id) ? 'done' : ''} ${c === i + 1 ? 'cur' : ''}"><button data-c="${i + 1}"><span class="n">${String(i + 1).padStart(2, '0')}</span>${l.rail}</button></li>`).join('');
}
const progress = () => { $('#bar').style.width = (S.done.size / LESSONS.length * 100) + '%'; };
function sheet(sel) { $$('.sheet').forEach(s => s.hidden = true); if (sel) { $(sel).hidden = false; $(sel + ' .x').focus(); } }

const CRATE = [
    ['PAWSA', 'Room Service (24 Hour Mix)', 130, 'Co-founder of Solid Grooves.'],
    ['Michael Bibi', 'Mobile Groove', 129, 'The other co-founder.'],
    ['Beltran', 'Smack Yo’', 127, 'Brazilian, and it shows in the drums.'],
    ['Mochakk', 'Maria', 128, 'Brazilian too, on Ninja Tune.'],
    ['Brunello & Connan', 'The Clown’s Corridor', 127, ''],
    ['Dennis Cruz', 'Samples On The Deck', 124, 'A record about the job you’re learning.'],
    ['The Martinez Brothers', 'TAKE YOU HOME', 130, 'From the Bronx: house with a hip-hop accent.'],
    ['Patrick Topping & Kevin Saunderson', 'Frisk', 128, 'Saunderson was one of the three Belleville teenagers who invented techno.']
];

/* ─── Go ─── */
document.addEventListener('DOMContentLoaded', () => {
    Board.build(); Board.start();
    Board.on('input', (...a) => fire('input', ...a));
    Board.on('press', (...a) => fire('press', ...a));
    Board.on('frame', (...a) => fire('frame', ...a));
    Board.on('toast', toast);
    Engine.on('start', (D, info) => D !== Engine.P && fire('start', D, info));
    Engine.on('stop', (D, ended) => D !== Engine.P && fire('stop', D, ended));

    $('#crateList').innerHTML = CRATE.map(([a, t, b, n]) => `<li><b>${a}</b><span><em>${t}</em>${n ? ' · ' + n : ''}</span><i>${b}</i></li>`).join('');
    $('#go').addEventListener('click', advance);
    $('#skip').addEventListener('click', () => step(j + 1));
    $('#back').addEventListener('click', () => j > 0 && step(j - 1));
    $('#again').addEventListener('click', () => chapter(c));
    $('#where').addEventListener('click', () => sheet('#menu'));
    $$('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-close]')) sheet(null); }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') sheet(null); });
    $('#lessons').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { sheet(null); chapter(+b.dataset.c); } });
    $('#openAll').addEventListener('click', () => { sheet(null); chapter(CH.length - 1); });
    $('#showMe').addEventListener('click', demo);
    $('#demoSkip').addEventListener('click', () => Demo.stop());
    $('#stage').addEventListener('pointerdown', e => { if (e.isTrusted && Demo.running()) Demo.stop(); }, true);
    demoWord();
    $('#demoToggle').addEventListener('click', () => { S.demos = !S.demos; save(); demoWord(); toast(S.demos ? 'Demos will play the first time you reach a tricky step.' : 'Demos off. “Show me” is still there when you want one.'); });
    $('#showAfter').addEventListener('click', () => sheet('#after'));
    $('#restart').addEventListener('click', e => {
        const b = e.currentTarget;
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Clear my progress? Tap again'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Start everything over'; }, 4000); return; }
        delete b.dataset.sure; b.textContent = 'Start everything over';
        [Engine.A, Engine.B].forEach(D => D.stop());
        S.done.clear(); S.passed.clear(); S.all = false; save(); progress(); sheet(null); chapter(0);
    });

    document.addEventListener('click', e => {
        const b = e.target.closest('.w'); if (!b) return;
        $$('.w.playing').forEach(x => x.classList.remove('playing'));
        Engine.preview(b.dataset.w); b.classList.add('playing');
        clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('playing'), 3800);
    });
    document.addEventListener('keydown', e => {
        if (e.code !== 'Space' || e.repeat || !L || !L.padFn) return;
        const t = e.target;
        if (t.closest && (t.closest('[role="slider"]') || (t.tagName === 'BUTTON' && !t.classList.contains('pad')))) return;
        e.preventDefault(); L.padFn(e);
    });

    document.addEventListener('pointerdown', Engine.resume, true);
    progress();
    /* coming back: one tap first, so the sound is allowed to start */
    if (S.cur > 0) {
        c = S.cur; earsAt(c); L = kit(); L.prep(Engine.A, 1, {}); if (c >= 4) L.prep(Engine.B, 2, {});
        Board.setOpen(keysAt(c, -1), false); menu();
        $('#cap').classList.add('in');
        $('#kNum').textContent = ''; $('#capT').textContent = 'Welcome back.';
        $('#capS').textContent = CH[c].free ? 'You were on the free board.' : `You were on lesson ${c}, ${CH[c].rail.toLowerCase()}.`;
        $('#goWord').textContent = 'Carry on'; $('#back').hidden = true; $('#again').hidden = true; $('#skip').hidden = true;
        $('#wNum').textContent = CH[c].free ? '' : String(c); $('#wName').textContent = CH[c].rail;
        resuming = true;
    } else chapter(0);
});
