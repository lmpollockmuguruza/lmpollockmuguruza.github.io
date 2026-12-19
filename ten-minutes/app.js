/* ═══════════════════════════════════════════════════════
   Ten minutes — the page
   Holds the reader's place, draws the rail and the lesson
   card, and hands each lesson a small kit: say, dots, pad,
   checks, prep, complete.
   ═══════════════════════════════════════════════════════ */

const $ = s => document.querySelector(s);
const KEY = 'tenMinutes';
const ALL = [...new Set(LESSONS.flatMap(l => [...l.needs, ...l.unlocks]))];

/* ─── Saved place ─── */
const S = (() => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    return { cur: Math.min(LESSONS.length - 1, s.cur || 0), done: new Set(s.done || []), origin: s.origin || null, all: !!s.all };
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ cur: S.cur, done: [...S.done], origin: S.origin, all: S.all })); } catch (e) {} };

/* ─── Theme, as on the rest of the site ─── */
(function () {
    const html = document.documentElement;
    const ls = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const initial = () => { const s = ls('theme'); return s === 'dark' || s === 'light' ? s : (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); };
    const apply = t => t === 'dark' ? html.setAttribute('data-theme', 'dark') : html.removeAttribute('data-theme');
    const custom = () => !!(window.SitePalette && SitePalette.active());
    if (!custom()) apply(initial());
    document.addEventListener('DOMContentLoaded', () => {
        $('#themeToggle').addEventListener('click', () => { const t = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; apply(t); try { localStorage.setItem('theme', t); } catch (e) {} });
    });
    matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => { if (!custom() && !ls('theme')) apply(e.matches ? 'light' : 'dark'); });
})();

function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ─── The lesson runtime ─── */
let cur = null;
const fire = (e, ...a) => cur && (cur.handlers[e] || []).forEach(fn => fn(...a));

function kit(lesson, index) {
    const task = $('#cTask');
    task.innerHTML = '';
    const say = document.createElement('p'); say.className = 'task-say'; task.appendChild(say);
    let line = null;
    const add = n => { task.insertBefore(n, say); return n; };
    const row = () => line || (line = add(Object.assign(document.createElement('div'), { className: 'task-line' })));
    const L = {
        task: { appendChild: add }, handlers: {}, state: {}, lesson, index, finished: false, padFn: null,
        on(e, fn) { (this.handlers[e] = this.handlers[e] || []).push(fn); },
        say(h) { say.innerHTML = h; },
        dots(n) {
            const d = row().appendChild(Object.assign(document.createElement('div'), { className: 'dots' }));
            d.innerHTML = '<i></i>'.repeat(n);
            return { set: k => [...d.children].forEach((x, i) => x.classList.toggle('on', i < k)) };
        },
        pad(label, sub, fn) {
            const b = document.createElement('button'); b.className = 'pad'; b.type = 'button';
            b.innerHTML = `${label}<span>${sub}</span>`;
            const hit = e => { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); fn(e); };
            b.addEventListener('pointerdown', e => { e.preventDefault(); hit(e); });
            row().prepend(b); L.padFn = hit; return b;
        },
        checks(items) {
            const ul = add(Object.assign(document.createElement('ul'), { className: 'checks' }));
            ul.innerHTML = items.map(t => `<li>${t}</li>`).join('');
            const li = [...ul.children];
            return { set: (i, v) => li[i].classList.toggle('ok', !!v), get: i => li[i].classList.contains('ok') };
        },
        prep(D, ti, o = {}) {
            const s = D === Engine.A ? 'a' : 'b';
            D.stop(); D.override = null; D.load(Engine.TRACKS[ti], (o.bar || 0) * 16);
            D.override = o.override || null;
            if (o.bpm) D.rate = o.bpm / Engine.TRACKS[ti].bpm;
            (o.mute || []).forEach(k => D.muted.add(k));
            D.fader = o.fader ?? 1; D.eq = { low: o.low ?? 0, mid: 0, high: 0 }; D.filter = 0;
            if (Engine.ready()) D.apply();
            Board.setQuiet('vol-' + s, D.fader); Board.setQuiet('eql-' + s, D.eq.low); Board.setQuiet('eqm-' + s, 0);
            Board.setQuiet('eqh-' + s, 0); Board.setQuiet('flt-' + s, 0);
            Board.paintDeck(D);
        },
        complete(text, final) {
            if (L.finished) return;
            L.finished = true;
            say.innerHTML = '';
            S.done.add(lesson.id); save();
            if (lesson.unlocks.length) Board.unlock(lesson.unlocks, true);
            $('#cDoneLine').textContent = text;
            const next = LESSONS[index + 1];
            $('#cNext').firstChild.textContent = final || !next ? 'Where next ' : `Next: ${next.rail.toLowerCase()} `;
            $('#cDone').hidden = false;
            rail(index); progress();
        },
        toast
    };
    return L;
}

function start(i) {
    if (cur && cur.teardown) cur.teardown();
    Engine.stopPreview();
    Board.quiz = false;
    S.cur = i; save();
    const lesson = LESSONS[i];
    const keys = new Set(S.all ? ALL : []);
    LESSONS.forEach((l, j) => { if (j < i || S.done.has(l.id)) [...l.needs, ...l.unlocks].forEach(k => keys.add(k)); });
    lesson.needs.forEach(k => keys.add(k));
    Board.unlock([...keys], true);
    Board.setControl('xf', 0);

    $('#cNum').textContent = String(i + 1).padStart(2, '0');
    $('#cKicker').textContent = lesson.kicker;
    $('#cTitle').textContent = lesson.title;
    $('#cBody').innerHTML = lesson.body;
    $('#cDone').hidden = true;
    bridge();
    cur = kit(lesson, i);
    cur.teardown = lesson.setup(cur);
    if (S.done.has(lesson.id) && LESSONS[i + 1]) {
        const b = document.createElement('button'); b.className = 'btn alt'; b.textContent = 'Done this one. Skip ahead';
        b.addEventListener('click', () => go(i + 1));
        cur.task.appendChild(b);
    }
    rail();
}

function go(i) {
    start(i);
    $('#coach').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function bridge() {
    const el = $('#cBridge'), l = LESSONS[S.cur], o = ORIGINS.find(x => x[0] === S.origin);
    const text = o && l.bridge && l.bridge[S.origin];
    el.hidden = !text;
    if (text) el.innerHTML = `<b>${FROM[S.origin]}</b>${text}`;
}

/* ─── The rail ─── */
function rail(fresh) {
    const firstOpen = LESSONS.findIndex(l => !S.done.has(l.id));
    $('#rail').innerHTML = LESSONS.map((l, i) => {
        const done = S.done.has(l.id), reach = done || i === S.cur || i === firstOpen || S.all;
        return `<li class="${done ? 'done' : ''} ${i === S.cur ? 'cur' : ''} ${i === fresh ? 'fresh' : ''}"><button data-i="${i}" ${reach ? '' : 'disabled'} aria-current="${i === S.cur ? 'step' : 'false'}"><span class="r-dot">${done ? '' : i + 1}</span>${l.rail}</button></li>`;
    }).join('');
}
const FROM = { latin: 'If you’re coming from reggaeton', hiphop: 'If you’re coming from hip-hop', pop: 'If you’re coming from pop', rock: 'If you’re coming from rock or indie', house: 'If you’re already into house', none: 'For anyone' };
const progress = () => { $('#bar').style.width = (S.done.size / LESSONS.length * 100) + '%'; };

/* ─── Origin ─── */
function origins() {
    const box = $('#origin');
    box.innerHTML = ORIGINS.map(([k, n]) => `<button class="chip" role="radio" data-o="${k}" aria-checked="${S.origin === k}">${n}</button>`).join('');
    box.onclick = e => {
        const b = e.target.closest('[data-o]'); if (!b) return;
        S.origin = S.origin === b.dataset.o ? null : b.dataset.o; save();
        box.querySelectorAll('[data-o]').forEach(x => x.setAttribute('aria-checked', x.dataset.o === S.origin));
        bridge();
    };
}

/* ─── Real records to practise with ─── */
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
    Board.build();
    Board.start();
    Board.on('input', (...a) => fire('input', ...a));
    Board.on('press', (...a) => fire('press', ...a));
    Board.on('frame', (...a) => fire('frame', ...a));
    Board.on('toast', toast);
    Engine.on('start', (D, info) => D !== Engine.P && fire('start', D, info));
    Engine.on('stop', (D, ended) => D !== Engine.P && fire('stop', D, ended));

    origins(); progress();
    $('#crateList').innerHTML = CRATE.map(([a, t, b, n]) => `<li><span><b>${a}</b>, <em>${t}</em>${n ? `<br><span>${n}</span>` : ''}</span><span class="bpmn">${b}</span></li>`).join('');
    if (S.done.size) $('#beginWord').textContent = 'Carry on';

    $('#rail').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b && !b.disabled) go(+b.dataset.i); });
    $('#cNext').addEventListener('click', () => {
        const n = cur.index + 1;
        if (n >= LESSONS.length || cur.lesson.id === 'set') $('#after').scrollIntoView({ behavior: 'smooth' });
        else go(n);
    });
    $('#openAll').addEventListener('click', () => { S.all = true; save(); go(LESSONS.length - 1); toast('The whole board is open. Lesson ten is the free set.'); });
    /* two taps, no dialog: a sandboxed frame refuses confirm() */
    $('#restart').addEventListener('click', e => {
        const b = e.currentTarget;
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Clear my progress? Tap again'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Start over'; }, 4000); return; }
        delete b.dataset.sure; b.textContent = 'Start over';
        [Engine.A, Engine.B].forEach(D => D.stop());
        S.done.clear(); S.all = false; S.cur = 0; save();
        Board.lockAll(); Board.heard.clear(); progress(); $('#beginWord').textContent = 'Begin'; go(0);
    });

    /* words that make a noise */
    document.addEventListener('click', e => {
        const b = e.target.closest('.w'); if (!b) return;
        document.querySelectorAll('.w.playing').forEach(x => x.classList.remove('playing'));
        Engine.preview(b.dataset.w); b.classList.add('playing');
        clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('playing'), 3800);
    });
    /* space bar taps the pad */
    document.addEventListener('keydown', e => {
        if (e.code !== 'Space' || e.repeat || !cur || !cur.padFn) return;
        const t = e.target;
        if (t.closest && (t.closest('[role="slider"]') || (t.tagName === 'BUTTON' && !t.classList.contains('pad')) || /INPUT|TEXTAREA/.test(t.tagName))) return;
        e.preventDefault(); cur.padFn(e);
    });

    const topbar = $('#topbar'), onScroll = () => topbar.classList.toggle('scrolled', scrollY > 12);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    start(S.cur);
    /* restore what's been learned by ear */
    if (S.done.has('parts')) ['hat', 'clap', 'shake', 'bass', 'metal', 'chord', 'vox', 'kick'].forEach(k => Board.hear(k, true));
    else if (S.done.has('kick')) Board.hear('kick', true);
});
