/* ═══════════════════════════════════════════════════════
   Ten minutes — the board
   Two decks and a mixer. Everything is drawn from the start,
   but ghosted: a control inks in when its lesson is learned.
   ═══════════════════════════════════════════════════════ */

const Board = (() => {
    const { A, B, STEMS, NAMES, TRACKS } = Engine;
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const open = new Set();
    const listeners = {};
    const on = (e, fn) => { (listeners[e] = listeners[e] || []).push(fn); };
    const emit = (e, ...a) => (listeners[e] || []).forEach(fn => fn(...a));
    const ctl = {};
    const heard = new Set();
    let quiz = false;

    const ICON = {
        play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',
        pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>'
    };

    /* ─── Markup ─── */
    const deckHTML = s => {
        const S = s.toUpperCase(), lockB = s === 'b' ? 'deck-b ' : '';
        return `
        <div class="deck" id="deck-${s}" data-side="${s}" data-lock="${lockB.trim()}">
            <div class="deck-head">
                <span class="deck-id">${S}</span>
                <div class="deck-title"><b class="title">No record</b><span class="sub"></span></div>
                <div class="bpm" data-lock="${s === 'a' ? 'bpm-a' : 'tempo'}"><b>—</b><span>BPM</span></div>
            </div>
            <div class="overview" data-lock="count" title="Click a phrase to set the cue point while stopped"><div class="ov-blocks"></div><i class="ov-head"></i></div>
            <div class="deck-mid">
                <div class="platter" data-lock="${lockB}play-${s}" aria-hidden="true"><div class="disc"><i class="disc-mark"></i><span class="disc-label">${S}</span></div></div>
                <div class="tempo" data-lock="tempo">
                    <div class="fader v tempo-fader" id="tmp-${s}"></div>
                    <span class="tempo-read">0.0%</span>
                </div>
            </div>
            <div class="counter" data-lock="count">
                <div class="beats">${'<i></i>'.repeat(4)}</div>
                <div class="bars">${'<i></i>'.repeat(8)}</div>
                <span class="where">Phrase 1 · bar 1</span>
            </div>
            <div class="transport">
                <button class="t-cue" data-lock="cue" aria-label="Cue: back to the cue point">Cue</button>
                <button class="t-play" data-lock="play-${s}" aria-label="Play deck ${S}">${ICON.play}</button>
                <div class="nudge" data-lock="nudge-${s}"><button class="n-slow" aria-label="Nudge deck ${S} back">‹</button><button class="n-fast" aria-label="Nudge deck ${S} forward">›</button></div>
                <button class="t-sync" data-lock="sync" aria-label="Sync deck ${S} to the other">Sync</button>
            </div>
            <div class="stems" data-lock="stems-${s}" aria-label="Parts of the record on deck ${S}"></div>
        </div>`;
    };
    const knob = (id, lab, lock) => `<div class="kn" data-lock="${lock}"><div class="knob" id="${id}"><span class="knob-ring"></span><span class="knob-cap"><i></i></span></div><span class="k-lab">${lab}</span></div>`;
    const stripHTML = s => `
        <div class="strip" data-side="${s}">
            <span class="strip-id">${s.toUpperCase()}</span>
            ${knob('eqh-' + s, 'High', 'eq-mh')}
            ${knob('eqm-' + s, 'Mid', 'eq-mh')}
            ${knob('eql-' + s, 'Low', 'eq-low')}
            ${knob('flt-' + s, 'Filter', 'filter')}
            <div class="chan" data-lock="fader">
                <div class="meter" aria-hidden="true">${'<i></i>'.repeat(10)}</div>
                <div class="fader v chan-fader" id="vol-${s}"></div>
            </div>
        </div>`;

    function build() {
        $('#board').innerHTML = `
            ${deckHTML('a')}
            <div class="mixer">
                <div class="strips">${stripHTML('a')}${stripHTML('b')}</div>
                <div class="phase" data-lock="phase">
                    <div class="ph-track"><i class="ph-mid"></i><i class="ph-dot"></i></div>
                    <p class="ph-read">Play both records to compare</p>
                </div>
                <div class="xf" data-lock="xfader"><span>A</span><div class="fader h" id="xf"></div><span>B</span></div>
            </div>
            ${deckHTML('b')}
            <div class="crate" data-lock="crate"><p class="crate-h">The crate</p><div class="crate-rows"></div></div>`;

        /* controls */
        const bind = (D, s) => {
            const eq = (id, k, lab) => control($('#' + id), { label: `Deck ${D.id} ${lab}`, min: -1, max: 1, value: D.eq[k], def: 0, bipolar: true, fmt: dbText,
                input: v => { D.eq[k] = v; D.apply(); emit('input', id, v, D); } });
            eq('eqh-' + s, 'high', 'high EQ'); eq('eqm-' + s, 'mid', 'mid EQ'); eq('eql-' + s, 'low', 'low EQ');
            control($('#flt-' + s), { label: `Deck ${D.id} filter`, min: -1, max: 1, value: 0, def: 0, bipolar: true, fmt: filterText,
                input: v => { D.filter = v; D.apply(); emit('input', 'flt-' + s, v, D); } });
            control($('#vol-' + s), { kind: 'v', label: `Deck ${D.id} volume`, min: 0, max: 1, value: D.fader, def: 1, fmt: v => Math.round(v * 100) + '%',
                input: v => { D.fader = v; D.apply(); emit('input', 'vol-' + s, v, D); } });
            control($('#tmp-' + s), { kind: 'v', label: `Deck ${D.id} tempo`, min: -1, max: 1, value: 0, def: 0, bipolar: true, fine: 0.35, step: 0.005,
                fmt: v => D.track ? (D.track.bpm * (1 + v * 0.08)).toFixed(1) + ' BPM' : (v * 8).toFixed(1) + '%',
                input: v => { D.rate = 1 + v * 0.08; emit('input', 'tmp-' + s, v, D); } });

            const deck = $('#deck-' + s);
            $('.t-play', deck).addEventListener('click', () => { D.playing ? D.stop() : D.play(); emit('press', 'play-' + s, D); });
            $('.t-cue', deck).addEventListener('click', () => { D.toCue(); emit('press', 'cue-' + s, D); });
            $('.t-sync', deck).addEventListener('click', () => { Engine.sync(D); ctl['tmp-' + s].set((D.rate - 1) / 0.08, true); emit('press', 'sync-' + s, D); });
            const hold = (btn, amt) => {
                const go = e => { e.preventDefault(); D.nudge = amt; btn.classList.add('held'); emit('press', 'nudge-' + s, D); };
                const end = () => { D.nudge = 0; btn.classList.remove('held'); };
                btn.addEventListener('pointerdown', go); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, end));
                btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') go(e); });
                btn.addEventListener('keyup', end);
            };
            hold($('.n-slow', deck), -0.04); hold($('.n-fast', deck), 0.04);

            /* the platter: push it round to nudge, the way you would a record */
            const pl = $('.platter', deck); let px = null;
            pl.addEventListener('pointerdown', e => { if (!D.playing || !open.has('nudge-' + s)) return; px = e.clientX; pl.setPointerCapture(e.pointerId); pl.classList.add('held'); });
            pl.addEventListener('pointermove', e => { if (px === null) return; D.nudge = Math.max(-0.06, Math.min(0.06, (e.clientX - px) * 0.0015)); });
            const rel = () => { px = null; D.nudge = 0; pl.classList.remove('held'); };
            pl.addEventListener('pointerup', rel); pl.addEventListener('pointercancel', rel);

            $('.stems', deck).addEventListener('click', e => {
                const b = e.target.closest('[data-stem]'); if (!b) return;
                const k = b.dataset.stem; D.muted.has(k) ? D.muted.delete(k) : D.muted.add(k);
                b.setAttribute('aria-pressed', !D.muted.has(k)); emit('press', 'stem-' + s, D, k);
            });
            $('.overview', deck).addEventListener('click', e => {
                if (!D.track || D.playing) return;
                const r = e.currentTarget.getBoundingClientRect(), ph = Math.floor((e.clientX - r.left) / r.width * D.track.arr.length);
                D.seek(Math.max(0, ph) * 128); emit('press', 'seek-' + s, D);
            });
        };
        bind(A, 'a'); bind(B, 'b');
        control($('#xf'), { kind: 'h', label: 'Crossfader', min: -1, max: 1, value: 0, def: 0, bipolar: true,
            fmt: v => Math.abs(v) < 0.04 ? 'centre' : v < 0 ? 'towards A' : 'towards B',
            input: v => { A.xf = v <= 0 ? 1 : Math.cos(v * Math.PI / 2); B.xf = v >= 0 ? 1 : Math.cos(-v * Math.PI / 2); A.apply(); B.apply(); emit('input', 'xf', v); } });

        /* the crate */
        $('.crate-rows').innerHTML = TRACKS.map((t, i) => `
            <div class="crate-row"><span class="cr-t"><b>${t.title}</b><span>${t.bpm} · ${t.note}</span></span>
            <button data-load="${i}" data-to="a" aria-label="Load ${t.title} on deck A">A</button><button data-load="${i}" data-to="b" aria-label="Load ${t.title} on deck B">B</button></div>`).join('');
        $('.crate').addEventListener('click', e => {
            const b = e.target.closest('[data-load]'); if (!b) return;
            const D = b.dataset.to === 'a' ? A : B;
            if (D.playing) { emit('toast', 'Not while it’s playing. Stop the deck first.'); return; }
            D.override = null; D.load(TRACKS[+b.dataset.load]); emit('press', 'load-' + b.dataset.to, D);
        });

        Engine.on('load', D => { if (D !== Engine.P) paintDeck(D); });
        Engine.on('start', D => D !== Engine.P && paintPlay(D));
        Engine.on('stop', D => D !== Engine.P && paintPlay(D));
        applyLocks(false);
    }

    const dbText = v => v <= -0.98 ? 'off' : (v < 0 ? (v * 26).toFixed(0) : '+' + (v * 6).toFixed(1)) + ' dB';
    const filterText = v => Math.abs(v) < 0.04 ? 'open' : v < 0 ? 'low-pass ' + Math.round(-v * 100) + '%' : 'high-pass ' + Math.round(v * 100) + '%';

    /* ─── A knob or a fader: drag, keys, double-click to reset ─── */
    function control(el, o) {
        o = Object.assign({ kind: 'knob', step: 0.02, fine: 1 }, o);
        let v = o.value;
        el.setAttribute('role', 'slider'); el.tabIndex = 0;
        el.setAttribute('aria-label', o.label); el.setAttribute('aria-valuemin', o.min); el.setAttribute('aria-valuemax', o.max);
        if (o.kind !== 'knob') el.innerHTML = '<span class="f-groove"></span><span class="f-fill"></span><span class="f-cap"></span>';
        if (o.kind === 'v') el.setAttribute('aria-orientation', 'vertical');
        const paint = () => {
            const p = (v - o.min) / (o.max - o.min);
            el.style.setProperty('--p', p.toFixed(4));
            if (o.kind === 'knob') {
                const a = -135 + 270 * p;
                el.style.setProperty('--rot', a + 'deg');
                el.style.setProperty('--from', (a >= 0 ? 0 : 360 + a) + 'deg');
                el.style.setProperty('--len', Math.abs(a) + 'deg');
            }
            el.classList.toggle('centred', o.bipolar && Math.abs(v) < 0.03);
            el.setAttribute('aria-valuenow', v.toFixed(3));
            el.setAttribute('aria-valuetext', o.fmt ? o.fmt(v) : v.toFixed(2));
        };
        const set = (nv, silent) => {
            nv = Math.max(o.min, Math.min(o.max, nv));
            if (o.bipolar && Math.abs(nv) < 0.025 && o.kind !== 'v') nv = 0;
            if (nv === v && !silent) return;
            v = nv; paint(); if (!silent) o.input(v);
        };
        el.addEventListener('pointerdown', e => {
            if (e.button) return; e.preventDefault(); el.focus({ preventScroll: true });
            el.setPointerCapture(e.pointerId); el.classList.add('grab');
            const sx = e.clientX, sy = e.clientY, sv = v;
            const len = o.kind === 'knob' ? 170 : o.kind === 'v' ? el.clientHeight : el.clientWidth;
            const mv = ev => {
                const d = o.kind === 'h' ? ev.clientX - sx : o.kind === 'v' ? sy - ev.clientY : (sy - ev.clientY) + (ev.clientX - sx) * 0.4;
                set(sv + d / len * (o.max - o.min) * o.fine * (ev.shiftKey ? 0.2 : 1));
            };
            const up = () => { el.classList.remove('grab'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
            el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
        });
        el.addEventListener('dblclick', () => set(o.def));
        el.addEventListener('keydown', e => {
            const k = e.key, st = o.step * (o.max - o.min) / 2;
            const m = { ArrowUp: st, ArrowRight: st, ArrowDown: -st, ArrowLeft: -st, PageUp: st * 10, PageDown: -st * 10 }[k];
            if (m !== undefined) { e.preventDefault(); set(v + m * (e.shiftKey ? 0.2 : 1)); }
            else if (k === 'Home') { e.preventDefault(); set(o.min); }
            else if (k === 'End') { e.preventDefault(); set(o.max); }
            else if (k === 'Delete' || k === 'Backspace' || k === '0') { e.preventDefault(); set(o.def); }
        });
        paint();
        el.ctl = ctl[el.id] = { get value() { return v; }, set, el };
        return el.ctl;
    }

    /* ─── Locks ─── */
    function applyLocks(animate, fresh = []) {
        $$('[data-lock]').forEach(el => {
            const keys = el.dataset.lock.split(/\s+/).filter(Boolean);
            const locked = keys.some(k => !open.has(k));
            const was = el.classList.contains('lk');
            el.classList.toggle('lk', locked);
            if (locked) el.setAttribute('inert', ''); else el.removeAttribute('inert');
            if (animate && was && !locked && keys.some(k => fresh.includes(k))) {
                el.classList.remove('inked'); void el.offsetWidth; el.classList.add('inked');
            }
        });
    }
    const unlock = (keys, animate = true) => { const fresh = keys.filter(k => !open.has(k)); keys.forEach(k => open.add(k)); applyLocks(animate, fresh); };
    const lockAll = () => { open.clear(); applyLocks(false); };
    const isOpen = k => open.has(k);

    /* ─── Painting ─── */
    function paintDeck(D) {
        const s = D === A ? 'a' : 'b', deck = $('#deck-' + s), T = D.track;
        $('.title', deck).textContent = T ? T.title : 'No record';
        $('.sub', deck).textContent = T ? T.note : '';
        $('.disc-label', deck).textContent = D.id;
        $('.ov-blocks', deck).innerHTML = T ? T.phrases.map(p => `<i style="--h:${(0.18 + 0.82 * p.length / 8).toFixed(2)}"${p.includes('kick') ? '' : ' class="brk"'}></i>`).join('') : '';
        $('.stems', deck).innerHTML = (T ? T.stems : STEMS).map(k =>
            `<button data-stem="${k}" aria-pressed="${!D.muted.has(k)}" class="${heard.has(k) ? 'heard' : ''}"><i></i>${k === 'clap' && T && T.voice && T.voice.clap ? 'Dembow' : NAMES[k]}</button>`).join('');
        if (ctl['tmp-' + s]) ctl['tmp-' + s].set((D.rate - 1) / 0.08, true);
        paintPlay(D);
    }
    function paintPlay(D) {
        const s = D === A ? 'a' : 'b', deck = $('#deck-' + s), b = $('.t-play', deck);
        b.innerHTML = D.playing ? ICON.pause : ICON.play;
        b.setAttribute('aria-label', (D.playing ? 'Pause' : 'Play') + ' deck ' + D.id);
        deck.classList.toggle('on', D.playing);
    }
    function hear(k, still) { heard.add(k); $$(`[data-stem="${k}"]`).forEach(b => { b.classList.add('heard'); if (still) return; b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit'); }); }
    const setControl = (id, v) => { if (ctl[id]) ctl[id].set(v); };
    const setQuiet = (id, v) => { if (ctl[id]) ctl[id].set(v, true); };

    function frame() {
        const now = Engine.now();
        [A, B].forEach(D => {
            const s = D === A ? 'a' : 'b', deck = $('#deck-' + s), T = D.track;
            if (!T) return;
            const p = D.pos(now), beat = Math.floor(p / 4) % 4, bar = Math.floor(p / 16), inPh = bar % 8, ph = Math.floor(bar / 8);
            $('.disc', deck).style.transform = `rotate(${(p / 16 * 360) % 360}deg)`;
            $('.ov-head', deck).style.left = Math.min(100, p / (T.bars * 16) * 100) + '%';
            $$('.beats i', deck).forEach((e, i) => e.classList.toggle('now', D.playing && i === beat));
            $$('.bars i', deck).forEach((e, i) => { e.classList.toggle('past', i < inPh); e.classList.toggle('now', i === inPh); });
            $('.where', deck).textContent = `Phrase ${ph + 1} · bar ${inPh + 1}`;
            $('.bpm b', deck).textContent = D.shown.toFixed(1);
            $('.tempo-read', deck).textContent = ((D.rate - 1) * 100 >= 0 ? '+' : '−') + Math.abs((D.rate - 1) * 100).toFixed(1) + '%';
            const L = D.playing ? D.layers(bar) : [];
            $$('.stems [data-stem]', deck).forEach(b => b.classList.toggle('act', L.includes(b.dataset.stem) && !D.muted.has(b.dataset.stem) && (!quiz || heard.has(b.dataset.stem))));
            const lv = D.level() * (D.fader ** 0.5), n = Math.round(Math.min(1, lv * 1.25) * 10);
            $$(`.strip[data-side="${s}"] .meter i`).forEach((e, i) => e.classList.toggle('on', i < n));
        });
        const ph = Engine.phase(), dot = $('.ph-dot'), read = $('.ph-read');
        if (ph) {
            dot.style.left = (50 + ph.beats * 100) + '%';
            const tight = Math.abs(ph.ms) < 20 && Math.abs(ph.bpm) < 0.05;
            $('.phase').classList.toggle('tight', tight);
            read.textContent = Math.abs(ph.bpm) >= 0.05 ? `B is ${Math.abs(ph.bpm).toFixed(2)} BPM ${ph.bpm < 0 ? 'slower' : 'faster'}`
                : !tight ? `B is ${Math.abs(Math.round(ph.ms))} ms ${ph.ms > 0 ? 'behind' : 'ahead'}`
                : ph.phrased ? 'In step, and on the phrase' : 'In step, phrases crossed';
        } else { dot.style.left = '50%'; $('.phase').classList.remove('tight'); read.textContent = 'Play both records to compare'; }
        emit('frame', now, ph);
        requestAnimationFrame(frame);
    }

    return { get quiz() { return quiz; }, set quiz(v) { quiz = !!v; }, build, control, unlock, lockAll, isOpen, open, on, emit, paintDeck, hear, heard, setControl, setQuiet, ctl, start: () => requestAnimationFrame(frame) };
})();
