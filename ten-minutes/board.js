/* ═══════════════════════════════════════════════════════
   Ten minutes — the board
   It assembles itself. At first there is one record; each
   control arrives when it is introduced, and what is
   already there moves aside to make room.
   ═══════════════════════════════════════════════════════ */

const Board = (() => {
    const { A, B, STEMS, NAMES, TRACKS } = Engine;
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const open = new Set(['a']);
    const listeners = {};
    const on = (e, fn) => { (listeners[e] = listeners[e] || []).push(fn); };
    const emit = (e, ...a) => (listeners[e] || []).forEach(fn => fn(...a));
    const ctl = {};
    const heard = new Set();
    let spot = null;

    const ICON = {
        play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',
        pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>'
    };

    /* ─── Markup ─── */
    const deckHTML = s => {
        const S = s.toUpperCase();
        return `
        <div class="deck" id="deck-${s}" data-side="${s}" data-lock="${s === 'a' ? 'a' : 'deck-b'}">
            <div class="d-head"><span class="d-id">${S}</span><span class="d-title"></span><span class="bpm" data-lock="bpm-${s}"><b>—</b>bpm</span></div>
            <div class="map" data-lock="map"><div class="map-b"></div><i class="map-h"></i></div>
            <div class="d-mid">
                <div class="platter" aria-hidden="true"><div class="disc"><i class="disc-mark"></i><span class="disc-label">${S}</span></div></div>
                <div class="tempo" data-lock="tempo-${s}"><div class="fader v tempo-fader" id="tmp-${s}"></div><span class="tempo-read"></span></div>
            </div>
            <div class="count" data-auto>
                <div class="beats" data-lock="beats">${'<i></i>'.repeat(4)}</div>
                <div class="bars" data-lock="bars">${'<i></i>'.repeat(8)}</div>
            </div>
            <div class="transport" data-auto>
                <button class="t-cue" data-lock="cue-${s}" aria-label="Cue deck ${S}">Cue</button>
                <button class="t-play" data-lock="${s === 'a' ? 'play-a' : 'deck-b'}" aria-label="Play deck ${S}">${ICON.play}</button>
                <span class="nudge" data-lock="nudge-${s}"><button class="n-slow" aria-label="Nudge deck ${S} back">‹</button><button class="n-fast" aria-label="Nudge deck ${S} forward">›</button></span>
                <button class="t-sync" data-lock="sync" aria-label="Sync deck ${S}">Sync</button>
            </div>
            <div class="stems" data-lock="stems-${s}"></div>
        </div>`;
    };
    const knob = (id, lab, lock) => `<div class="kn" data-lock="${lock}"><div class="knob" id="${id}"><span class="knob-ring"></span><span class="knob-cap"><i></i></span></div><span class="k-lab">${lab}</span></div>`;
    const stripHTML = s => `
        <div class="strip" data-side="${s}" data-auto>
            ${knob('eqh-' + s, 'high', 'eq-mh')}${knob('eqm-' + s, 'mid', 'eq-mh')}${knob('eql-' + s, 'low', 'eq-low')}${knob('flt-' + s, 'filter', 'filter')}
            <div class="chan" data-lock="fader"><div class="meter" aria-hidden="true">${'<i></i>'.repeat(10)}</div><div class="fader v chan-fader" id="vol-${s}"></div></div>
            <span class="strip-id">${s.toUpperCase()}</span>
        </div>`;

    function build() {
        $('#board').innerHTML = `
            ${deckHTML('a')}
            <div class="mixer" data-auto>
                <div class="phase" data-lock="phase"><div class="ph-track"><i class="ph-mid"></i><i class="ph-dot"></i></div><p class="ph-read"></p></div>
                <div class="strips" data-auto>${stripHTML('a')}${stripHTML('b')}</div>
                <div class="xf" data-lock="xfader"><span>A</span><div class="fader h" id="xf"></div><span>B</span></div>
            </div>
            ${deckHTML('b')}
            <div class="crate" data-lock="crate"></div>`;

        const bind = (D, s) => {
            const eq = (id, k, lab) => control($('#' + id), { label: `Deck ${D.id} ${lab}`, min: -1, max: 1, value: 0, def: 0, bipolar: true, fmt: dbText,
                input: v => { D.eq[k] = v; D.apply(); emit('input', id, v, D); } });
            eq('eqh-' + s, 'high', 'high'); eq('eqm-' + s, 'mid', 'mid'); eq('eql-' + s, 'low', 'low');
            control($('#flt-' + s), { label: `Deck ${D.id} filter`, min: -1, max: 1, value: 0, def: 0, bipolar: true, fmt: filterText,
                input: v => { D.filter = v; D.apply(); emit('input', 'flt-' + s, v, D); } });
            control($('#vol-' + s), { kind: 'v', label: `Deck ${D.id} volume`, min: 0, max: 1, value: 1, def: 1, fmt: v => Math.round(v * 100) + '%',
                input: v => { D.fader = v; D.apply(); emit('input', 'vol-' + s, v, D); } });
            control($('#tmp-' + s), { kind: 'v', label: `Deck ${D.id} tempo`, min: -1, max: 1, value: 0, def: 0, bipolar: true, fine: 0.35, step: 0.005,
                fmt: v => D.track ? (D.track.bpm * (1 + v * 0.08)).toFixed(1) + ' BPM' : '',
                input: v => {
                    /* a soft detent: within a hair of the other record, the speeds lock */
                    const O = D === A ? B : A; let r = 1 + v * 0.08;
                    if (O.track && D.track && Math.abs(D.track.bpm * r - O.shown) < 0.15) r = O.shown / D.track.bpm;
                    D.rate = r; emit('input', 'tmp-' + s, v, D);
                } });

            const deck = $('#deck-' + s);
            $('.t-play', deck).addEventListener('click', () => { D.playing ? D.stop() : D.play(); emit('press', 'play-' + s, D); });
            $('.t-cue', deck).addEventListener('click', () => { D.toCue(); emit('press', 'cue-' + s, D); });
            $('.t-sync', deck).addEventListener('click', () => { Engine.sync(D); tempoTo(D); emit('press', 'sync-' + s, D); });
            const hold = (btn, amt) => {
                const go = e => { e.preventDefault(); D.nudge = amt; btn.classList.add('held'); emit('press', 'nudge-' + s, D); };
                const end = () => { D.nudge = 0; btn.classList.remove('held'); };
                btn.addEventListener('pointerdown', go); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, end));
                btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') go(e); });
                btn.addEventListener('keyup', end);
            };
            hold($('.n-slow', deck), -0.04); hold($('.n-fast', deck), 0.04);

            /* push the record round to nudge it, once nudging is taught */
            const pl = $('.platter', deck); let px = null;
            pl.addEventListener('pointerdown', e => { if (!D.playing || !open.has('nudge-' + s)) return; px = e.clientX; pl.setPointerCapture(e.pointerId); pl.classList.add('held'); });
            pl.addEventListener('pointermove', e => { if (px !== null) D.nudge = Math.max(-0.06, Math.min(0.06, (e.clientX - px) * 0.0015)); });
            const rel = () => { px = null; D.nudge = 0; pl.classList.remove('held'); };
            pl.addEventListener('pointerup', rel); pl.addEventListener('pointercancel', rel);

            $('.stems', deck).addEventListener('click', e => {
                const b = e.target.closest('[data-stem]'); if (!b) return;
                const k = b.dataset.stem; D.muted.has(k) ? D.muted.delete(k) : D.muted.add(k);
                b.setAttribute('aria-pressed', !D.muted.has(k)); emit('press', 'stem-' + s, D, k);
            });
        };
        bind(A, 'a'); bind(B, 'b');
        control($('#xf'), { kind: 'h', label: 'Crossfader', min: -1, max: 1, value: 0, def: 0, bipolar: true,
            fmt: v => Math.abs(v) < 0.04 ? 'centre' : v < 0 ? 'towards A' : 'towards B',
            input: v => { A.xf = v <= 0 ? 1 : Math.cos(v * Math.PI / 2); B.xf = v >= 0 ? 1 : Math.cos(-v * Math.PI / 2); A.apply(); B.apply(); emit('input', 'xf', v); } });

        $('.crate').innerHTML = TRACKS.map((t, i) => `<span class="cr"><b>${t.title}</b><i>${t.bpm}</i><button data-load="${i}" data-to="a" aria-label="Load ${t.title} on deck A">A</button><button data-load="${i}" data-to="b" aria-label="Load ${t.title} on deck B">B</button></span>`).join('');
        $('.crate').addEventListener('click', e => {
            const b = e.target.closest('[data-load]'); if (!b) return;
            const D = b.dataset.to === 'a' ? A : B;
            if (D.playing) { emit('toast', 'Not while it’s playing. Stop that deck first.'); return; }
            D.override = null; D.load(TRACKS[+b.dataset.load]); emit('press', 'load-' + b.dataset.to, D);
        });

        Engine.on('load', D => { if (D !== Engine.P) paintDeck(D); });
        Engine.on('start', D => D !== Engine.P && paintPlay(D));
        Engine.on('stop', D => D !== Engine.P && paintPlay(D));
        apply([], false);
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

    /* ─── What's on the board ─── */
    const MOVERS = ['#deck-a', '.mixer', '#deck-b', '.crate'];
    function apply(fresh, animate) {
        const was = new Map($$('[data-lock],[data-auto]').map(el => [el, el.classList.contains('off')]));
        $$('[data-lock]').forEach(el => el.classList.toggle('off', !el.dataset.lock.split(/\s+/).every(k => open.has(k))));
        $$('[data-auto]').reverse().forEach(el => el.classList.toggle('off', !el.querySelector('[data-lock]:not(.off)')));
        if (!animate) return;
        was.forEach((off, el) => {
            if (off && !el.classList.contains('off') && !el.closest('.arrive')) { el.classList.remove('arrive'); void el.offsetWidth; el.classList.add('arrive'); }
        });
    }
    function setOpen(keys, animate = true) {
        const before = MOVERS.map(s => { const el = $(s); return el && !el.classList.contains('off') ? [el, el.getBoundingClientRect()] : null; }).filter(Boolean);
        const fresh = keys.filter(k => !open.has(k));
        open.clear(); open.add('a'); keys.forEach(k => open.add(k));
        apply(fresh, animate);
        $('#board').classList.toggle('dense', open.has('eq-low') || open.has('crate'));
        $('#board').classList.toggle('denser', open.has('crate'));
        if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        before.forEach(([el, r]) => {
            if (el.classList.contains('off')) return;
            const n = el.getBoundingClientRect(), dx = r.left - n.left, dy = r.top - n.top;
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
            el.style.transition = 'none'; el.style.transform = `translate(${dx}px, ${dy}px)`;
            void el.offsetWidth;
            el.style.transition = 'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)'; el.style.transform = '';
        });
    }

    /* ─── The tutorial ring: points at one thing, with a word ─── */
    function focus(sel, tag, where) {
        spot = sel ? { sel, tag } : null;
        const s = $('#spot'); s.classList.toggle('show', !!spot);
        s.className = s.className.replace(/\bt-\w+/g, '').trim(); if (where) s.classList.add('t-' + where);
        if (spot) { $('span', s).textContent = tag || ''; s.classList.remove('pulse'); void s.offsetWidth; s.classList.add('pulse'); const t = $(sel); t && setTimeout(() => t.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' }), 120); }
    }
    function placeSpot() {
        if (!spot) return;
        const t = $(spot.sel), s = $('#spot');
        if (!t || t.closest('.off')) { s.classList.remove('show'); return; }
        const r = t.getBoundingClientRect(), pad = 8, cap = $('#cap').getBoundingClientRect();
        s.classList.toggle('show', !(r.bottom > cap.top && r.top < cap.bottom));
        s.style.left = (r.left - pad) + 'px'; s.style.top = (r.top - pad) + 'px';
        s.style.width = (r.width + pad * 2) + 'px'; s.style.height = (r.height + pad * 2) + 'px';
    }

    /* ─── Painting ─── */
    function paintDeck(D) {
        const s = D === A ? 'a' : 'b', deck = $('#deck-' + s), T = D.track;
        $('.d-title', deck).textContent = T ? T.title : 'No record';
        $('.map-b', deck).innerHTML = T ? T.phrases.map(p => `<i style="--h:${(0.18 + 0.82 * p.length / 8).toFixed(2)}"${p.includes('kick') ? '' : ' class="brk"'}></i>`).join('') : '';
        paintStems(D); tempoTo(D); paintPlay(D);
    }
    function paintStems(D) {
        const s = D === A ? 'a' : 'b', T = D.track;
        $(`#deck-${s} .stems`).innerHTML = (T ? T.stems : STEMS).filter(k => heard.has(k)).map(k =>
            `<button data-stem="${k}" aria-pressed="${!D.muted.has(k)}"><i></i>${k === 'clap' && T && T.voice && T.voice.clap ? 'Dembow' : NAMES[k]}</button>`).join('');
    }
    const tempoTo = D => { const s = D === A ? 'a' : 'b'; if (ctl['tmp-' + s]) ctl['tmp-' + s].set((D.rate - 1) / 0.08, true); };
    function paintPlay(D) {
        const s = D === A ? 'a' : 'b', deck = $('#deck-' + s), b = $('.t-play', deck);
        b.innerHTML = D.playing ? ICON.pause : ICON.play;
        b.setAttribute('aria-label', (D.playing ? 'Pause' : 'Play') + ' deck ' + D.id);
        deck.classList.toggle('on', D.playing);
    }
    function hear(k, still) {
        heard.add(k); paintStems(A); paintStems(B);
        if (!still) $$(`[data-stem="${k}"]`).forEach(b => b.classList.add('lit'));
    }
    const setControl = (id, v) => { if (ctl[id]) ctl[id].set(v); };
    const setQuiet = (id, v) => { if (ctl[id]) ctl[id].set(v, true); };

    function frame() {
        const now = Engine.now();
        [A, B].forEach(D => {
            const s = D === A ? 'a' : 'b', deck = $('#deck-' + s), T = D.track;
            if (!T || deck.classList.contains('off')) return;
            const p = D.pos(now), beat = Math.floor(p / 4) % 4, bar = Math.floor(p / 16), inPh = bar % 8;
            $('.disc', deck).style.transform = `rotate(${(p / 16 * 360) % 360}deg)`;
            $('.map-h', deck).style.left = Math.min(100, p / (T.bars * 16) * 100) + '%';
            $$('.beats i', deck).forEach((e, i) => e.classList.toggle('now', D.playing && i === beat));
            $$('.bars i', deck).forEach((e, i) => { e.classList.toggle('past', i < inPh); e.classList.toggle('now', i === inPh); });
            $('.bars', deck).classList.toggle('ready', D.playing && inPh === 7);
            $('.bpm b', deck).textContent = D.shown.toFixed(1);
            $('.tempo-read', deck).textContent = ((D.rate - 1) * 100 >= 0 ? '+' : '−') + Math.abs((D.rate - 1) * 100).toFixed(1) + '%';
            const L = D.playing ? D.layers(bar) : [];
            $$('.stems [data-stem]', deck).forEach(b => b.classList.toggle('act', L.includes(b.dataset.stem) && !D.muted.has(b.dataset.stem)));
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
                : ph.phrased ? 'In step, on the phrase' : 'In step, phrases crossed';
        } else { dot.style.left = '50%'; $('.phase').classList.remove('tight'); read.textContent = 'Waiting for both records'; }
        placeSpot();
        emit('frame', now, ph);
        requestAnimationFrame(frame);
    }

    return { build, setOpen, open, on, emit, paintDeck, hear, heard, setControl, setQuiet, tempoTo, focus, ctl, start: () => requestAnimationFrame(frame) };
})();
