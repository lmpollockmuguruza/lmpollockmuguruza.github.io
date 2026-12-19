/* ═══════════════════════════════════════════════════════
   Diyéi — the sound engine
   Two decks and a mixer, synthesised in the browser.
   Every record is a set of stems (kick, hat, clap…) and an
   arrangement written in eight-bar phrases, so the changes
   always land where a DJ expects them.
   ═══════════════════════════════════════════════════════ */

const Engine = (() => {
    let ctx = null, master, noise, timer, impulse, curve;
    const listeners = {};
    const on = (e, fn) => { (listeners[e] = listeners[e] || []).push(fn); };
    const emit = (e, ...a) => (listeners[e] || []).forEach(fn => fn(...a));

    /* The parts, in the order the ear usually learns them */
    const STEMS = ['kick', 'hat', 'clap', 'shake', 'bass', 'metal', 'chord', 'vox'];
    const NAMES = { kick: 'Kick', hat: 'Hat', clap: 'Clap', shake: 'Shaker', bass: 'Bass', metal: 'Metal', chord: 'Chords', vox: 'Voice' };
    const CODE = { K: 'kick', H: 'hat', C: 'clap', S: 'shake', B: 'bass', M: 'metal', P: 'chord', V: 'vox' };

    /* ─── Records ───
       arr: one string per eight-bar phrase, each letter a part that plays.
       prog: chords, one per bar, as semitones above the key; roots: where the bass sits each bar.
       Fourteen phrases: 112 bars, about three and a half minutes. */
    const S16 = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15];
    const TRACKS = [
        {
            id: 'jefferson', title: 'Midday, Jefferson St.', note: 'Chicago-warm. Organ chords, congas, a voice.',
            bpm: 123, swing: 0.14, root: 55, key: 220, open: 900, ticks: false, fill: 'clap',
            kick: { f: 140, d: 0.34 }, bassType: 'organ', chordType: 'organ', metalType: 'conga',
            names: { metal: 'Congas', chord: 'Organ' },
            vox: { f: 233, v: ['ah', 'eh'] },
            prog: [[0, 3, 7, 10, 14], [0, 3, 7, 10, 14], [5, 8, 12, 15, 19], [5, 8, 12, 15, 19]], roots: [0, 0, 5, 5],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12], shake: S16, bass: [0, 3, 6, 10, 11, 14], chord: [2, 5, 10, 13], vox: [7], metal: [3, 7, 11, 14, 15] },
            notes: { 0: 0, 3: 12, 6: 7, 10: 0, 11: 12, 14: 10 },
            arr: ['K', 'KH', 'KHM', 'KHMS', 'KHMSB', 'KHMSBC', 'KHMSBCP', 'PV', 'KHMSBCPV', 'KHMSBCP', 'KHMSBC', 'KHMSB', 'KHM', 'K']
        },
        {
            id: 'tape', title: 'Side B of the Tape', note: 'London tech house. Dry room, rubbery bass.',
            bpm: 126, swing: 0.2, root: 49, key: 196, open: 640, ticks: true, fill: 'clap',
            kick: { f: 150, d: 0.3 }, bassType: 'saw', chordType: 'stab', metalType: 'fm',
            vox: { f: 165, v: ['eh', 'oh'] },
            prog: [[0, 3, 7, 10], [0, 3, 7, 10], [0, 3, 7, 10], [-2, 2, 5, 8]], roots: [0, 0, 0, -2],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12], shake: S16, bass: [2, 3, 6, 10, 11, 14], chord: [3, 11], vox: [6, 9], metal: [0, 3, 6, 8, 11, 14] },
            notes: { 3: 3, 11: 3, 14: -2 },
            arr: ['K', 'KH', 'KHS', 'KHSB', 'KHSBC', 'KHSBCM', 'KHSBCMV', 'SPV', 'KHSBCMPV', 'KHSBCMV', 'KHSBCM', 'KHSB', 'KH', 'K']
        },
        {
            id: 'terraza', title: 'Terraza, 5pm', note: 'Latin tech house. A dembow snare and a guitar-ish pluck.',
            bpm: 127, swing: 0.1, root: 55, key: 440, open: 760, ticks: true, fill: 'clap',
            kick: { f: 145, d: 0.3 }, bassType: 'saw', chordType: 'pluck', metalType: 'conga',
            voice: { clap: 'snare' }, names: { clap: 'Dembow', metal: 'Congas', chord: 'Pluck' },
            vox: { f: 247, v: ['eh', 'ee'] },
            prog: [[0, 3, 7, 12], [-4, 0, 3, 8], [3, 7, 10, 15], [-2, 2, 5, 10]], roots: [0, -4, 3, -2],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [3, 6, 11, 14], shake: S16, bass: [2, 6, 9, 10, 14], chord: [0, 2, 4, 6, 8, 10, 12, 14], vox: [7, 15], metal: [5, 7, 13, 15] },
            notes: { 9: 7, 10: 12 },
            arr: ['K', 'KH', 'KHC', 'KHCS', 'KHCSB', 'KHCSBM', 'KHCSBMV', 'CPV', 'KHCSBMP', 'KHCSBMPV', 'KHCSBM', 'KHSB', 'KH', 'K']
        },
        {
            id: 'baile', title: 'Baile Room', note: 'Baile funk in a tech house coat. Toms, an 808, a shout.',
            bpm: 128, swing: 0.06, root: 41.2, key: 330, open: 500, ticks: false, fill: 'metal',
            kick: { f: 160, d: 0.28 }, bassType: 'sub', chordType: 'stab', metalType: 'tom',
            names: { metal: 'Toms', bass: '808' },
            vox: { f: 196, v: ['ah', 'oh'] },
            prog: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], roots: [0, 0, -4, -2],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12], shake: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], bass: [0, 3, 6, 10, 12], chord: [14], vox: [6, 14], metal: [0, 3, 6, 10, 13] },
            notes: { 3: 7, 6: 0, 10: 12, 12: 10 }, slide: [3, 10],
            arr: ['K', 'KM', 'KMH', 'KMHS', 'KMHSB', 'KMHSBC', 'KMHSBCV', 'MV', 'KMHSBCV', 'KMHSBCVP', 'KMHSBC', 'KMHSB', 'KMH', 'K']
        },
        {
            id: 'peak', title: 'Four Hundred People', note: 'Peak-time tech house. Rolling bass, a chant, room to breathe.',
            bpm: 129, swing: 0.08, root: 43.65, key: 349.2, open: 700, ticks: true, fill: 'clap',
            kick: { f: 150, d: 0.3 }, bassType: 'saw', chordType: 'stab', metalType: 'rim',
            names: { metal: 'Rim' },
            vox: { f: 175, v: ['oh', 'oh', 'eh'] },
            prog: [[0, 3, 7, 10], [0, 3, 7, 10], [-4, 0, 3, 7], [-5, -2, 2, 5]], roots: [0, 0, -4, -5],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12], shake: S16, bass: [2, 3, 6, 7, 10, 11, 14, 15], chord: [10], vox: [4, 5, 12], metal: [3, 7, 11, 13] },
            notes: { 3: 12, 7: 10, 11: 12, 15: 7 },
            arr: ['K', 'KH', 'KHS', 'KHSB', 'KHSBM', 'KHSBMC', 'KHSBMCV', 'PV', 'KHSBMCPV', 'KHSBMCV', 'KHSBMC', 'KHSBM', 'KHS', 'K']
        },
        {
            id: 'dry', title: 'Dry Room', note: 'Techier. Upright, metallic, a stab that echoes.',
            bpm: 130, swing: 0.04, root: 41.2, key: 164.8, open: 520, ticks: true, fill: 'metal',
            kick: { f: 135, d: 0.36 }, bassType: 'saw', chordType: 'stab', metalType: 'fm',
            vox: { f: 147, v: ['oh'] },
            prog: [[0, 3, 7], [0, 3, 7], [0, 3, 8], [0, 3, 7]], roots: [0, 0, 0, 1],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12], shake: S16, bass: [2, 6, 10, 14], chord: [3], vox: [10], metal: [0, 3, 6, 8, 11, 14] },
            notes: { 10: 3 },
            arr: ['K', 'KH', 'KHM', 'KHMS', 'KHMSB', 'KHMSBC', 'KHMSBCP', 'MPV', 'KHMSBCP', 'KHMSBCPV', 'KHMSBC', 'KHMSB', 'KHM', 'K']
        }
    ];
        TRACKS.forEach(t => {
        t.bars = t.arr.length * 8;
        t.phrases = t.arr.map(s => [...s].map(c => CODE[c]));
        t.layers = bar => t.phrases[Math.min(t.phrases.length - 1, Math.floor(bar / 8))];
        t.stems = STEMS.filter(k => t.phrases.some(p => p.includes(k)));
    });

    /* ─── Building blocks ─── */
    const env = (t, v, d, to, a = 0.003) => {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(Math.max(v, 0.0002), t + a);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        g.connect(to); return g;
    };
    const osc = (type, f, t, d, to) => {
        const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
        o.connect(to); o.start(t); o.stop(t + d + 0.05); return o;
    };
    const nz = (t, v, d, type, f, q, to) => {
        const s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
        s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q || 1;
        s.connect(b); b.connect(env(t, v, d, to)); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
        return b;
    };
    /* a gain that feeds the dry path and, optionally, the room and the echo */
    const out = (D, dry, rv = 0, dl = 0) => {
        const g = ctx.createGain(); g.connect(dry);
        if (rv && D.rv) { const s = ctx.createGain(); s.gain.value = rv; g.connect(s); s.connect(D.rv); }
        if (dl && D.dl) { const s = ctx.createGain(); s.gain.value = dl; g.connect(s); s.connect(D.dl); }
        return g;
    };
    const hz = (base, n) => base * 2 ** (n / 12);
    const chordAt = (T, bar) => T.prog[bar % T.prog.length];
    const FORMANT = { ah: [800, 1150, 2900], eh: [550, 1770, 2490], oh: [450, 800, 2830], ee: [300, 2300, 3000] };

    /* ─── Voices: (deck, time, step, track, bar) ─── */
    const V = {
        kick(D, t, s, T) {
            const k = T.kick || { f: 150, d: 0.32 };
            const o = osc('sine', k.f, t, k.d, env(t, 0.95, k.d, D.in));
            o.frequency.exponentialRampToValueAtTime(44, t + 0.075);
            nz(t, 0.12, 0.012, 'highpass', 2500, 1, D.in);
            const g = D.duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(0.22, t); g.linearRampToValueAtTime(1, t + 0.2);
        },
        hat(D, t) { nz(t, 0.15, 0.13, 'highpass', 7800, 1, out(D, D.in, 0.08)); },
        tick(D, t, s) { nz(t, s % 4 === 3 ? 0.05 : 0.03, 0.03, 'highpass', 9500, 1, D.in); },
        clap(D, t) {
            const o = out(D, D.in, 0.35);
            [0, 0.011, 0.022].forEach(x => nz(t + x, 0.28, 0.03, 'bandpass', 1500, 1.4, o));
            nz(t + 0.03, 0.28, 0.14, 'bandpass', 1400, 1.1, o);
        },
        snare(D, t) {
            const o = out(D, D.in, 0.25);
            nz(t, 0.28, 0.1, 'bandpass', 2300, 0.8, o);
            osc('triangle', 210, t, 0.07, env(t, 0.22, 0.07, o));
        },
        shake(D, t, s) { nz(t, [0.08, 0.028, 0.05, 0.036][s % 4], 0.045, 'highpass', 6200, 1, D.in); },
        bass(D, t, s, T, bar) {
            const n = (T.notes[s] || 0) + (T.roots ? T.roots[bar % T.roots.length] : 0), f = hz(T.root, n);
            if (T.bassType === 'sub') {             /* an 808 with a little grit and a slide */
                const d = 0.34, sh = ctx.createWaveShaper(); sh.curve = curve; sh.connect(env(t, 0.55, d, D.duck));
                const o = osc('sine', T.slide && T.slide.includes(s) ? f * 1.5 : f, t, d, sh);
                o.frequency.exponentialRampToValueAtTime(f, t + 0.07); return;
            }
            const d = T.bassType === 'organ' ? 0.2 : 0.17;
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = T.bassType === 'organ' ? 1 : 5;
            lp.frequency.setValueAtTime(T.open, t); lp.frequency.exponentialRampToValueAtTime(150, t + d);
            lp.connect(env(t, 0.44, d, D.duck));
            if (T.bassType === 'organ') { osc('square', f, t, d, lp); osc('sine', f * 2, t, d, lp); }
            else { osc('sawtooth', f, t, d, lp); osc('square', f * 2.004, t, d, lp); }
            osc('sine', f, t, d, env(t, 0.3, d, D.duck));
        },
        metal(D, t, s, T) {
            const type = T.metalType || 'fm';
            if (type === 'conga') {                 /* high and low, alternating */
                const f = s % 4 === 3 ? 330 : 240, o = osc('sine', f * 1.3, t, 0.2, env(t, 0.32, 0.2, out(D, D.in, 0.12)));
                o.frequency.exponentialRampToValueAtTime(f, t + 0.03); nz(t, 0.05, 0.01, 'bandpass', 3000, 1, D.in); return;
            }
            if (type === 'tom') {
                const f = [140, 110, 165, 120, 95][[0, 3, 6, 10, 13].indexOf(s)] || 120, o = osc('sine', f * 1.6, t, 0.24, env(t, 0.5, 0.24, out(D, D.in, 0.1)));
                o.frequency.exponentialRampToValueAtTime(f, t + 0.05); return;
            }
            if (type === 'rim') {
                const o = out(D, D.in, 0.15, 0.12);
                nz(t, 0.18, 0.02, 'bandpass', 1900, 3, o); osc('triangle', 480, t, 0.03, env(t, 0.12, 0.03, o)); return;
            }
            const d = 0.12, g = env(t, 0.1, d, out(D, D.in, 0.1)), c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain();
            c.frequency.value = s % 3 ? 392 : 415; m.frequency.value = 557; mg.gain.value = 420;
            m.connect(mg); mg.connect(c.frequency); c.connect(g);
            [c, m].forEach(o => { o.start(t); o.stop(t + d + 0.03); });
        },
        chord(D, t, s, T, bar) {
            const ch = chordAt(T, bar), type = T.chordType || 'stab';
            if (type === 'pluck') {                 /* one note at a time, up and down the chord */
                const i = (s / 2) | 0, n = ch[[0, 1, 2, 3, 2, 1, 3, 2][i % 8] % ch.length] + (i % 8 === 6 ? 12 : 0);
                const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.2);
                lp.connect(env(t, 0.13, 0.24, out(D, D.duck, 0.2, 0.25)));
                osc('triangle', hz(T.key, n), t, 0.24, lp); osc('sawtooth', hz(T.key, n) * 1.004, t, 0.24, lp); return;
            }
            const d = type === 'organ' ? 0.26 : 0.2;
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
            lp.frequency.setValueAtTime(type === 'organ' ? 2200 : 3400, t); lp.frequency.exponentialRampToValueAtTime(type === 'organ' ? 1400 : 500, t + d);
            lp.connect(env(t, type === 'organ' ? 0.09 : 0.1, d, out(D, D.duck, 0.25, type === 'stab' ? 0.3 : 0.1)));
            ch.forEach(n => {
                const f = hz(T.key, n);
                if (type === 'organ') { osc('square', f, t, d, lp); osc('sine', f * 2, t, d, lp); }
                else { osc('sawtooth', f * 0.997, t, d, lp); osc('sawtooth', f * 1.004, t, d, lp); }
            });
        },
        /* in a breakdown the chords hold as a pad */
        pad(D, t, s, T, bar) {
            const d = 8 * D.dur() * 4, ch = chordAt(T, bar), lp = ctx.createBiquadFilter();
            lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2200, t + d * 0.6);
            lp.connect(env(t, 0.07, d, out(D, D.duck, 0.45), d * 0.35));
            ch.forEach(n => { const f = hz(T.key, n) / 2; osc('sawtooth', f * 0.995, t, d, lp); osc('sawtooth', f * 1.006, t, d, lp); });
        },
        vox(D, t, s, T, bar) {
            const vx = T.vox || { f: 165, v: ['eh'] }, vowel = vx.v[(bar + s) % vx.v.length], up = (s + bar) % 3 === 0;
            const g = env(t, 0.75, 0.16, out(D, D.duck, 0.3, 0.35)), src = ctx.createGain(); src.gain.value = 0.45;
            const o = osc('sawtooth', vx.f * (up ? 1.19 : 1), t, 0.16, src);
            o.frequency.linearRampToValueAtTime(vx.f * (up ? 1 : 1.12), t + 0.14);
            FORMANT[vowel].forEach((f, i) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = [8, 9, 10][i]; src.connect(b); b.connect(g); });
        },
        crash(D, t) { const o = out(D, D.in, 0.3); nz(t, 0.07, 1.6, 'highpass', 5200, 0.7, o); nz(t, 0.04, 0.5, 'bandpass', 9000, 0.5, o); },
        /* noise that rises out of a breakdown */
        riser(D, t) {
            const d = 2 * 16 * D.dur(), src = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
            src.buffer = noise; src.loop = true; b.type = 'bandpass'; b.Q.value = 3;
            b.frequency.setValueAtTime(350, t); b.frequency.exponentialRampToValueAtTime(7500, t + d);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + d * 0.97); g.gain.linearRampToValueAtTime(0.0001, t + d);
            src.connect(b); b.connect(g); g.connect(out(D, D.in, 0.3)); src.start(t); src.stop(t + d + 0.05);
        }
    };

    /* ─── A deck: a record, a pitch control and a channel on the mixer ─── */
    class Deck {
        constructor(id, direct) {
            this.id = id; this.direct = direct;
            this.track = null; this.playing = false; this.step = 0; this.next = 0;
            this.rate = 1; this.nudge = 0; this.cue = 0; this.limit = 0;
            this.muted = new Set(); this.override = null;
            this.eq = { low: 0, mid: 0, high: 0 }; this.filter = 0; this.fader = 1; this.xf = 1;
        }
        build() {
            const c = ctx;
            const bq = (type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; };
            this.in = c.createGain(); this.in.gain.value = 0.8; this.duck = c.createGain(); this.duck.connect(this.in);
            /* a small room and a tempo echo, both inside the channel so the EQ and filter shape them too */
            this.rv = c.createConvolver(); this.rv.buffer = impulse;
            const rvOut = c.createGain(); rvOut.gain.value = 0.55; this.rv.connect(rvOut); rvOut.connect(this.in);
            this.dl = c.createDelay(1); this.dl.delayTime.value = 0.36;
            const fb = c.createGain(), dlf = bq('lowpass', 2800), dlOut = c.createGain(); fb.gain.value = 0.3; dlOut.gain.value = 0.55;
            this.dl.connect(dlf); dlf.connect(fb); fb.connect(this.dl); dlf.connect(dlOut); dlOut.connect(this.in);
            if (this.direct) { this.in.connect(master); return; }
            this.low = bq('lowshelf', 220); this.mid = bq('peaking', 1100, 0.7); this.high = bq('highshelf', 3200);
            this.lp = bq('lowpass', 20000, 0.8); this.hp = bq('highpass', 18, 0.8);
            this.vol = c.createGain(); this.x = c.createGain();
            this.an = c.createAnalyser(); this.an.fftSize = 512; this.buf = new Float32Array(512);
            this.in.connect(this.low); this.low.connect(this.mid); this.mid.connect(this.high);
            this.high.connect(this.lp); this.lp.connect(this.hp); this.hp.connect(this.vol);
            this.vol.connect(this.x); this.x.connect(master); this.x.connect(this.an);
            this.apply();
        }
        /* push every control onto the audio graph */
        apply() {
            if (!ctx || this.direct) return;
            const t = ctx.currentTime, set = (p, v) => p.setTargetAtTime(v, t, 0.012);
            const db = v => v < 0 ? (v <= -0.98 ? -40 : v * 26) : v * 6;
            set(this.low.gain, db(this.eq.low)); set(this.mid.gain, db(this.eq.mid)); set(this.high.gain, db(this.eq.high));
            const f = this.filter;
            set(this.lp.frequency, f < -0.03 ? 20000 * Math.pow(160 / 20000, -f) : 20000);
            set(this.hp.frequency, f > 0.03 ? 18 * Math.pow(5000 / 18, f) : 18);
            const q = 0.8 + Math.abs(f) * 4; set(this.lp.Q, q); set(this.hp.Q, q);
            set(this.vol.gain, this.fader ** 1.8); set(this.x.gain, this.xf);
        }
        get bpm() { return this.track ? this.track.bpm * this.rate * (1 + this.nudge) : 0; }
        get shown() { return this.track ? this.track.bpm * this.rate : 0; }
        dur() { return 60 / this.bpm / 4; }
        /* position in sixteenths, fractional */
        pos(t) {
            if (!this.playing || !ctx) return this.step;
            return Math.max(0, this.step - (this.next - (t ?? ctx.currentTime)) / this.dur());
        }
        level() {
            if (!this.an || !this.playing) return 0;
            this.an.getFloatTimeDomainData(this.buf); let p = 0;
            for (let i = 0; i < this.buf.length; i++) p = Math.max(p, Math.abs(this.buf[i]));
            return p;
        }
        load(track, at = 0) {
            this.stop(); this.track = track; this.step = this.cue = at; this.rate = 1; this.nudge = 0;
            this.muted.clear(); emit('load', this);
        }
        layers(bar) { return this.override ? this.override(bar, this) : this.track.layers(bar); }
        tick(now) {
            if (this.next < now - 0.25) this.next = now + 0.05;
            while (this.playing && this.next < now + 0.12) {
                const end = this.limit || this.track.bars * 16;
                if (this.step >= end) { this.stop(true); return; }
                this.play16(this.step, this.next);
                this.next += this.dur(); this.step++;
            }
        }
        play16(step, t) {
            const T = this.track, s = step % 16, bar = Math.floor(step / 16), L = this.layers(bar);
            const ts = t + (s % 2 ? this.dur() * T.swing : 0), brk = !L.includes('kick'), voice = k => V[(T.voice && T.voice[k]) || k];
            if (s === 0 && this.dl) this.dl.delayTime.setTargetAtTime(Math.min(0.95, 3 * this.dur()), t, 0.05);
            for (const k of L) {
                if (this.muted.has(k)) continue;
                if (k === 'chord' && brk && !this.override) { if (s === 0 && bar % 2 === 0) V.pad(this, t, s, T, bar); continue; }
                if (k === 'hat' && T.ticks && s % 2 === 1 && !T.pat.hat.includes(s)) V.tick(this, ts, s);
                if (!T.pat[k] || !T.pat[k].includes(s)) continue;
                voice(k)(this, ts, s, T, bar);
            }
            if (this.override) return;
            const ph = bar % 8, p = Math.floor(bar / 8), changes = T.arr[p + 1] && T.arr[p + 1] !== T.arr[p];
            /* a fill into the next phrase */
            if (ph === 7 && changes && !brk && T.fill && s >= 13 && L.includes(T.fill) && !this.muted.has(T.fill)) voice(T.fill)(this, ts, s, T, bar);
            /* a riser out of a breakdown */
            if (brk && ph === 6 && s === 0 && T.layers(bar + 2).includes('kick')) V.riser(this, t);
            if (s === 0 && ph === 0 && bar > 0 && L.includes('kick') && !this.muted.has('kick')) V.crash(this, t);
        }
        play() {
            boot(); ctx.resume();
            if (this.playing || !this.track) return;
            /* a record that has run out starts again from the top */
            if (this.step >= (this.limit || this.track.bars * 16) - 1) this.step = 0;
            const now = ctx.currentTime, o = this === A ? B : this === B ? A : null;
            let at = now + 0.05, otherStep = null;
            /* Quantise: land on the other record's beat grid */
            if (o && o.playing) {
                const od = o.dur(); let t = o.next, st = o.step;
                while (t - od > now + 0.03) { t -= od; st--; }
                const sub = ((st % 4) + 4) % 4, mine = this.step % 4;
                if (sub <= 1) { this.step += sub - mine; at = t; otherStep = st; }
                else { this.step += (mine ? 4 - mine : 0); at = t + (4 - sub) * od; otherStep = st + 4 - sub; }
                this.step = Math.max(0, this.step);
            }
            this.next = at; this.startAt = at; this.playing = true;
            emit('start', this, { at, step: this.step, otherStep });
        }
        stop(ended) {
            if (!this.playing) return;
            if (ctx) this.step = Math.max(0, Math.floor(this.pos()));
            this.playing = false; emit('stop', this, !!ended);
        }
        toCue() { this.stop(); this.step = this.cue; emit('cue', this); }
        seek(step) { this.step = this.cue = step; if (this.playing && ctx) this.next = ctx.currentTime + 0.05; }
    }

    const A = new Deck('A'), B = new Deck('B'), P = new Deck('P', true);

    function boot() {
        if (ctx) return ctx;
        ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.15;
        master = ctx.createGain(); master.gain.value = 0.78; master.connect(comp); comp.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.2), ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = impulse.getChannelData(ch), n = d.length; for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4); }
        curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 511.5 - 1) * 2.4);
        [A, B, P].forEach(x => x.build());
        timer = setInterval(() => { const n = ctx.currentTime; [A, B, P].forEach(x => x.playing && x.tick(n)); }, 25);
        return ctx;
    }

    /* Hear one part on its own, over a quiet kick */
    function preview(stem) {
        boot(); ctx.resume();
        const T = stem === 'snare' ? TRACKS[2] : TRACKS[1], k = stem === 'snare' ? 'clap' : stem;
        P.stop(); P.track = T; P.rate = 1; P.nudge = 0; P.muted.clear();
        P.override = () => k === 'kick' ? ['kick'] : ['kick', k];
        P.step = 0; P.limit = 32; P.play();
    }
    const previewing = () => P.playing;
    const stopPreview = () => P.stop();

    /* How far apart the two records are, in beats and milliseconds */
    function phase() {
        if (!ctx || !A.playing || !B.playing) return null;
        if ((A.startAt || 0) > ctx.currentTime || (B.startAt || 0) > ctx.currentTime) return null;
        const now = ctx.currentTime, pa = A.pos(now) / 4, pb = B.pos(now) / 4;
        const d = (((pa - pb) % 1) + 1.5) % 1 - 0.5;
        const k = Math.round(pa - pb), bars = ((k % 32) + 32) % 32;
        return { beats: d, ms: d * 60000 / A.bpm, bpm: B.shown - A.shown, phraseOff: bars, phrased: bars === 0 };
    }

    /* Align B to A at once: tempo and beat. Earned, not given. */
    function sync(D) {
        const O = D === A ? B : A;
        if (!O.track || !D.track) return;
        D.rate = O.shown / D.track.bpm;
        const p = phase();
        if (p) { const d = D === B ? p.beats : -p.beats; D.next -= d * 60 / D.bpm; }
        emit('sync', D);
    }

    /* Start D exactly on the other record's next phrase, at its tempo: the board doing a lesson you've already done */
    function startOnPhrase(D) {
        boot(); ctx.resume();
        const O = D === A ? B : A;
        if (!D.track) return;
        if (!O.playing || !O.track) { D.play(); return; }
        if (D.playing) D.stop();
        D.rate = O.shown / D.track.bpm; D.step = D.cue;
        const t0 = ctx.currentTime + 0.15, p = O.pos(t0), x = Math.ceil(p / 128) * 128;
        D.next = D.startAt = t0 + (x - p) * O.dur(); D.playing = true;
        emit('start', D, { at: D.next, step: D.step, otherStep: x });
    }

    /* Join the other record right now, already in step and on its phrase, so there's no wait */
    function joinNow(D, phraseOffset = 2) {
        boot(); ctx.resume();
        const O = D === A ? B : A;
        if (!D.track) return;
        if (!O.playing || !O.track) { D.play(); return; }
        if (D.playing) D.stop();
        D.rate = O.shown / D.track.bpm;
        const t = O.next, st = O.step;
        D.step = Math.min(D.track.bars * 16 - 256, phraseOffset * 128) + (((st % 128) + 128) % 128);
        D.next = D.startAt = t; D.playing = true;
        emit('start', D, { at: t, step: D.step, otherStep: st });
    }

    const now = () => ctx ? ctx.currentTime : 0;
    const latency = () => ctx ? (ctx.outputLatency || ctx.baseLatency || 0) : 0;
    /* turn an event's timeStamp into audio-clock time */
    function clock(ts) {
        if (!ctx) return 0;
        if (ctx.getOutputTimestamp) {
            const o = ctx.getOutputTimestamp();
            if (o && o.performanceTime) return o.contextTime + (ts - o.performanceTime) / 1000;
        }
        return ctx.currentTime - latency();
    }

    const resume = () => ctx && ctx.state !== 'running' && ctx.resume();

    return { joinNow, resume, STEMS, NAMES, TRACKS, A, B, P, boot, preview, previewing, stopPreview, phase, sync, startOnPhrase, on, now, latency, clock, ready: () => !!ctx };
})();
