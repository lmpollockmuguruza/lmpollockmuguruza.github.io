/* ═══════════════════════════════════════════════════════
   Ten minutes — show me
   A ghost hand: an outlined cursor with the accent dot,
   the same L-and-dot idea as the mark. It zooms in on the
   part that matters, does the move for real, puts the board
   back as it was, and hands over. Any touch on the board,
   or Skip, stops it.
   ═══════════════════════════════════════════════════════ */

const Demo = (() => {
    const $ = s => document.querySelector(s);
    const CANCEL = Symbol('cancel');
    const SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle class="g-ring" cx="6" cy="4" r="7"/><path class="g-arrow" d="M6 4v21.5l5.6-5.2 3.9 8.4 3.9-1.8-3.8-8.2h7.9z"/><circle class="g-dot" cx="24.5" cy="7.5" r="3.1"/></svg>';
    const TIP = [6, 4];
    let run = null, restoring = false;
    const hands = [];

    function hand(i) {
        if (!hands[i]) {
            const el = document.createElement('div'); el.className = 'ghost'; el.innerHTML = SVG;
            document.body.appendChild(el);
            hands[i] = { el, x: innerWidth / 2 + (i ? 60 : -60), y: innerHeight * 0.62 };
        }
        return hands[i];
    }
    const put = (h, x, y, ms) => {
        h.x = x; h.y = y;
        h.el.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s` : 'opacity 0.3s';
        h.el.style.transform = `translate(${x - TIP[0]}px, ${y - TIP[1]}px)`;
    };
    const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const check = tok => { if (tok !== run) throw CANCEL; };

    function make(tok) {
        const sleep = ms => new Promise((res, rej) => setTimeout(() => tok === run ? res() : rej(CANCEL), ms));
        const frames = (ms, fn) => new Promise((res, rej) => {
            const t0 = performance.now();
            const f = now => {
                if (tok !== run) return rej(CANCEL);
                const u = Math.min(1, (now - t0) / ms); fn(u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
                u < 1 ? requestAnimationFrame(f) : res();
            };
            requestAnimationFrame(f);
        });
        const d = {
            wait: sleep,
            say(h) { $('#demoSay').innerHTML = h; },
            async until(fn, max = 20000) { const t0 = performance.now(); while (!fn()) { if (performance.now() - t0 > max) return false; await sleep(40); } return true; },
            /* bring one part of the board up close */
            async zoom(sel, s = 1.6) {
                check(tok);
                const b = $('#board'), t = $(sel); if (!t) return;
                if (matchMedia('(max-width: 760px), (max-height: 560px)').matches) { t.scrollIntoView({ block: 'center' }); await sleep(450); }
                const was = b.style.transform; b.style.transition = 'none'; b.style.transform = ''; void b.offsetWidth;
                const br = b.getBoundingClientRect(), tr = t.getBoundingClientRect(), sr = $('#stage').getBoundingClientRect(), cr = $('#cap').getBoundingClientRect();
                const top = Math.max(sr.top, 64), bot = Math.min(sr.bottom, cr.top), vw = Math.min(sr.width, innerWidth);
                b.style.transform = was; void b.offsetWidth;
                s = Math.max(1, Math.min(s, (bot - top) * 0.78 / tr.height, vw * 0.8 / tr.width));
                const cx = tr.left + tr.width / 2 - br.left, cy = tr.top + tr.height / 2 - br.top;
                const dx = (sr.left + sr.width / 2) - (br.left + cx), dy = (top + bot) / 2 - (br.top + cy);
                b.style.transformOrigin = `${cx}px ${cy}px`;
                b.style.transition = 'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)';
                b.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;
                await sleep(950);
            },
            async unzoom() { const b = $('#board'); b.style.transform = ''; await sleep(800); },
            /* move a hand to something */
            async to(i, sel, ms = 900, off = [0, 0]) {
                const h = hand(i), el = typeof sel === 'string' ? $(sel) : sel; if (!el) return;
                h.el.classList.add('on'); const [x, y] = centre(el);
                put(h, x + off[0], y + off[1], ms); await sleep(ms + 60);
            },
            async tap(i) { const h = hand(i); h.el.classList.remove('tap'); void h.el.offsetWidth; h.el.classList.add('tap', 'down'); await sleep(160); h.el.classList.remove('down'); await sleep(200); },
            async click(i, sel) {
                await d.to(i, sel, 800); await d.tap(i);
                const m = sel.match(/#deck-([ab]) \.t-play/); if (m) { const D = m[1] === 'a' ? Engine.A : Engine.B; if (!D.playing) tok.started.add(D); }
                $(sel).click();
            },
            /* turn a knob or slide a fader, for real */
            async drag(i, id, to, ms = 1200) {
                const c = Board.ctl[id], el = document.getElementById(id), h = hand(i), v0 = c.value;
                tok.touched.add(id);
                const grip = () => {
                    const cap = el.querySelector('.f-cap');
                    if (cap) return centre(cap);
                    const [x, y] = centre(el); return [x + 6, y - (c.value - v0) * 34];
                };
                h.el.classList.add('on'); const [gx, gy] = grip(); put(h, gx, gy, 700); await sleep(760);
                h.el.classList.add('down');
                await frames(ms, e => { c.set(v0 + (to - v0) * e); const [x, y] = grip(); put(h, x, y, 0); });
                h.el.classList.remove('down');
            },
            /* hold a button down: the nudge */
            async hold(i, sel, until, max = 6000) {
                const btn = $(sel); await d.to(i, btn, 700);
                const h = hand(i); h.el.classList.add('down');
                btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
                try { await d.until(until, max); } finally { btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); h.el.classList.remove('down'); }
            },
            /* how long until A's next phrase begins */
            msToOne() { const A = Engine.A, x = Math.ceil((A.pos() + 6) / 128) * 128; return (x - A.pos()) * A.dur() * 1000; }
        };
        return d;
    }

    /* what the board looked like, so it can be put back */
    function snapshot() {
        const ctl = {}; Object.keys(Board.ctl).forEach(k => ctl[k] = Board.ctl[k].value);
        const decks = [Engine.A, Engine.B].map(D => ({ D, playing: D.playing, step: D.step }));
        return { ctl, decks };
    }
    function restore(s, tok) {
        restoring = true;
        try {
            tok.touched.forEach(k => { if (Math.abs(Board.ctl[k].value - s.ctl[k]) > 1e-6) Board.setControl(k, s.ctl[k]); });
            tok.started.forEach(D => D.toCue());
            [Engine.A, Engine.B].forEach(D => D.nudge = 0);
        } finally { restoring = false; }
    }
    function hideHands() { hands.forEach(h => h && h.el.classList.remove('on', 'down')); }

    /* put the board back to how the step began, so a replay starts in the right place */
    function rewind(s) {
        restoring = true;
        try {
            Object.keys(s.ctl).forEach(k => { if (Board.ctl[k] && Math.abs(Board.ctl[k].value - s.ctl[k]) > 1e-6) Board.setControl(k, s.ctl[k]); });
            s.decks.forEach(({ D, playing }) => { D.nudge = 0; if (!playing && D.playing) D.toCue(); else if (playing && !D.playing) D.play(); });
        } finally { restoring = false; }
    }

    async function play(script, L, base) {
        stop();
        const snap = base || snapshot();
        if (base) rewind(base);
        const tok = run = { touched: new Set(), started: new Set() };
        document.body.classList.add('demoing');
        let done = false;
        try { await script(make(tok), L); done = true; }
        catch (e) { if (e !== CANCEL) console.error(e); }
        if (run === tok) run = null;
        hideHands();
        const b = $('#board'); b.style.transform = '';
        await new Promise(r => setTimeout(r, 350));
        restore(snap, tok);
        if (script.after) { restoring = true; try { script.after(); } finally { restoring = false; } }
        document.body.classList.remove('demoing');
        return done;
    }
    function stop() { run = null; }

    return { snapshot, play, stop, busy: () => !!run || restoring, running: () => !!run };
})();
