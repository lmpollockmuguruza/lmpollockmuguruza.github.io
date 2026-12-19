/* ═══════════════════════════════════════════════════════
   Ten minutes — the sound engine
   Two decks and a mixer, synthesised in the browser.
   Every record is a set of stems (kick, hat, clap…) and an
   arrangement written in eight-bar phrases, so the changes
   always land where a DJ expects them.
   ═══════════════════════════════════════════════════════ */

const Engine = (() => {
    let ctx = null, master, noise, timer;
    const listeners = {};
    const on = (e, fn) => { (listeners[e] = listeners[e] || []).push(fn); };
    const emit = (e, ...a) => (listeners[e] || []).forEach(fn => fn(...a));

    /* The parts, in the order the ear usually learns them */
    const STEMS = ['kick', 'hat', 'clap', 'shake', 'bass', 'metal', 'chord', 'vox'];
    const NAMES = { kick: 'Kick', hat: 'Hat', clap: 'Clap', shake: 'Shaker', bass: 'Bass', metal: 'Metal', chord: 'Chords', vox: 'Voice' };
    const CODE = { K: 'kick', H: 'hat', C: 'clap', S: 'shake', B: 'bass', M: 'metal', P: 'chord', V: 'vox' };

    /* ─── Records ───
       arr: one string per eight-bar phrase, each letter a part that plays.
       Fourteen phrases: 112 bars, about three and a half minutes. */
    const TRACKS = [
        {
            id: 'jefferson', title: 'Midday, Jefferson St.', note: 'Chicago-warm. Chords, a clap, somebody’s aunt.',
            bpm: 123, swing: 0.13, root: 55, open: 900, vox: 220, metalHz: 440,
            chord: [220, 261.63, 329.63, 392],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12], shake: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15], bass: [3, 6, 10, 11, 14], chord: [3, 6, 11], vox: [6, 9], metal: [7, 15] },
            notes: { 3: 0, 6: 0, 10: 7, 11: 5, 14: 3 },
            arr: ['K', 'KH', 'KHS', 'KHSC', 'KHSCB', 'KHSCBP', 'KHSCBPV', 'PV', 'KHSCBPV', 'KHSCBPM', 'KHSCBP', 'KHSB', 'KH', 'K']
        },
        {
            id: 'tape', title: 'Side B of the Tape', note: 'London tech house. Dry room, loose hips.',
            bpm: 126, swing: 0.2, root: 49, open: 640, vox: 165, metalHz: 392,
            chord: [196, 233.08, 293.66, 349.23],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12], shake: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15], bass: [2, 3, 6, 10, 11, 14], chord: [3, 11], vox: [6, 9], metal: [0, 3, 6, 8, 11, 14] },
            notes: { 3: 3, 11: 3, 14: -2, 15: 5 },
            arr: ['K', 'KH', 'KHS', 'KHSB', 'KHSBC', 'KHSBCM', 'KHSBCMV', 'SPV', 'KHSBCMPV', 'KHSBCMV', 'KHSBCM', 'KHSB', 'KH', 'K']
        },
        {
            id: 'terraza', title: 'Terraza, 5pm', note: 'Latin tech house. The snare is a dembow.',
            bpm: 127, swing: 0.1, root: 55, open: 760, vox: 247, metalHz: 523,
            voice: { clap: 'snare' }, chord: [220, 277.18, 329.63, 415.3],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [3, 6, 11, 14], shake: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15], bass: [2, 6, 9, 10, 14], chord: [7], vox: [7, 15], metal: [5, 13] },
            notes: { 6: 3, 9: 5, 10: 7, 14: -2 },
            arr: ['K', 'KH', 'KHC', 'KHCS', 'KHCSB', 'KHCSBV', 'KHCSBVM', 'CV', 'KHCSBVM', 'KHCSBVMP', 'KHCSBV', 'KHSB', 'KH', 'K']
        },
        {
            id: 'dry', title: 'Dry Room', note: 'Techier. Upright, metallic, not here to chat.',
            bpm: 129, swing: 0.04, root: 41.2, open: 520, vox: 147, metalHz: 349,
            chord: [164.81, 196, 246.94],
            pat: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12], shake: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15], bass: [2, 6, 10, 14], chord: [11], vox: [10], metal: [0, 3, 6, 8, 11, 14] },
            notes: { 10: 3 },
            arr: ['K', 'KH', 'KHM', 'KHMS', 'KHMSB', 'KHMSBC', 'KHMSBCV', 'MV', 'KHMSBC', 'KHMSBCV', 'KHMSBC', 'KHMSB', 'KHM', 'K']
        }
    ];
    TRACKS.forEach(t => {
        t.bars = t.arr.length * 8;
        t.phrases = t.arr.map(s => [...s].map(c => CODE[c]));
        t.layers = bar => t.phrases[Math.min(t.phrases.length - 1, Math.floor(bar / 8))];
        t.stems = STEMS.filter(k => t.phrases.some(p => p.includes(k)));
    });

    /* ─── Building blocks ─── */
    const env = (t, v, d, to) => {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(Math.max(v, 0.0002), t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        g.connect(to); return g;
    };
    const osc = (type, f, t, d, to) => {
        const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
        o.connect(to); o.start(t); o.stop(t + d + 0.03); return o;
    };
    const nz = (t, v, d, type, f, q, to) => {
        const s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
        s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q || 1;
        s.connect(b); b.connect(env(t, v, d, to)); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.03);
    };

    /* ─── Voices: (deck, time, step, track) ─── */
    const V = {
        kick(D, t) {
            const o = osc('sine', 150, t, 0.32, env(t, 0.95, 0.32, D.in));
            o.frequency.exponentialRampToValueAtTime(46, t + 0.07);
            nz(t, 0.14, 0.012, 'highpass', 2500, 1, D.in);
            const g = D.duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(0.25, t); g.linearRampToValueAtTime(1, t + 0.19);
        },
        hat(D, t) { nz(t, 0.16, 0.12, 'highpass', 7800, 1, D.in); },
        clap(D, t) {
            [0, 0.011, 0.022].forEach(x => nz(t + x, 0.3, 0.03, 'bandpass', 1500, 1.4, D.in));
            nz(t + 0.03, 0.3, 0.13, 'bandpass', 1400, 1.1, D.in);
        },
        snare(D, t) {
            nz(t, 0.3, 0.09, 'bandpass', 2300, 0.8, D.in);
            osc('triangle', 210, t, 0.07, env(t, 0.22, 0.07, D.in));
        },
        shake(D, t, s) { nz(t, [0.085, 0.03, 0.055, 0.04][s % 4], 0.045, 'highpass', 6200, 1, D.in); },
        bass(D, t, s, T) {
            const n = T.notes[s] || 0, f = T.root * 2 ** (n / 12), d = 0.17;
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 5;
            lp.frequency.setValueAtTime(T.open, t); lp.frequency.exponentialRampToValueAtTime(140, t + d);
            lp.connect(env(t, 0.46, d, D.duck));
            osc('sawtooth', f, t, d, lp); osc('square', f * 2.004, t, d, lp);
            osc('sine', f, t, d, env(t, 0.32, d, D.duck));
        },
        metal(D, t, s, T) {
            const d = 0.12, g = env(t, 0.1, d, D.in), c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain();
            c.frequency.value = s % 3 ? T.metalHz : T.metalHz * 1.06; m.frequency.value = 557; mg.gain.value = 420;
            m.connect(mg); mg.connect(c.frequency); c.connect(g);
            [c, m].forEach(o => { o.start(t); o.stop(t + d + 0.03); });
        },
        chord(D, t, s, T) {
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
            lp.connect(env(t, 0.12, 0.28, D.duck));
            T.chord.forEach(f => { osc('triangle', f, t, 0.28, lp); osc('sawtooth', f * 1.003, t, 0.28, lp); });
        },
        vox(D, t, s, T) {
            const g = env(t, 0.8, 0.15, D.duck), src = ctx.createGain(); src.gain.value = 0.45;
            const hi = s === 6 || s === 15, f0 = T.vox * (hi ? 1.19 : 1);
            const o = osc('sawtooth', f0, t, 0.15, src); o.frequency.linearRampToValueAtTime(hi ? f0 * 0.89 : f0 * 1.19, t + 0.13);
            [[720, 8], [1180, 9], [2600, 10]].forEach(([f, k]) => {
                const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = k; src.connect(b); b.connect(g);
            });
        },
        crash(D, t) { nz(t, 0.07, 1.5, 'highpass', 5200, 0.7, D.in); nz(t, 0.04, 0.5, 'bandpass', 9000, 0.5, D.in); }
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
            this.in = c.createGain(); this.duck = c.createGain(); this.duck.connect(this.in);
            if (this.direct) { this.in.connect(master); return; }
            const bq = (type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; };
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
            const sw = s % 2 ? this.dur() * T.swing : 0;
            for (const k of L) {
                if (this.muted.has(k) || !T.pat[k] || !T.pat[k].includes(s)) continue;
                V[(T.voice && T.voice[k]) || k](this, t + sw, s, T);
            }
            if (s === 0 && bar % 8 === 0 && bar > 0 && !this.override && L.includes('kick') && !this.muted.has('kick')) V.crash(this, t);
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
