/* ═══════════════════════════════════════════════════════
   Ten minutes — the helper
   On the free board (and in the ten-minute set) it watches
   what's happening and, when something's off for a few
   seconds, offers one short tip: what's wrong, which control
   to touch, a fix, and the lesson that teaches it.
   ═══════════════════════════════════════════════════════ */

function Helper(L) {
    const { A, B } = Engine;
    const box = L.box('tip'); box.hidden = true;
    let later = B, shown = null, gone = 0;
    const since = {}, snooze = {};
    const side = D => D === A ? 'a' : 'b';
    const live = D => D.playing && D.fader > 0.15 && D.xf > 0.1 && (D.startAt || 0) <= Engine.now();
    const both = () => live(A) && live(B);
    const newer = () => later;
    const sync = () => { const D = newer(); Engine.sync(D); Board.tempoTo(D); };
    const lesson = n => () => chapter(n);
    let wasPlaying = false;

    L.on('start', D => { if ((D === A ? B : A).playing) later = D; wasPlaying = true; });

    const TIPS = [
        { id: 'start', after: 2, when: () => !A.playing && !B.playing && !wasPlaying,
          text: () => 'Press play on either deck to start.', focus: () => '#deck-a .t-play' },
        { id: 'tempo', after: 3, when: () => both() && Math.abs(A.shown - B.shown) >= 0.05,
          text: () => `The kicks are clashing. ${newer().id} is ${newer().shown < (newer() === A ? B : A).shown ? 'slower' : 'faster'} than ${(newer() === A ? B : A).id}.`,
          focus: () => '#tmp-' + side(newer()), acts: [['Sync it', sync], ['Lesson 4', lesson(4)]] },
        { id: 'step', after: 2.5, when: () => { const p = Engine.phase(); return both() && p && Math.abs(p.bpm) < 0.05 && Math.abs(p.ms) > 25; },
          text: () => `Same speed, but out of step. Nudge ${newer().id}.`,
          focus: () => `#deck-${side(newer())} .nudge`, acts: [['Sync it', sync], ['Lesson 4', lesson(4)]] },
        { id: 'phrase', after: 5, when: () => { const p = Engine.phase(); return both() && p && Math.abs(p.ms) <= 25 && !p.phrased; },
          text: () => `In step, but the phrases don’t line up. Cue ${newer().id} and start it on the one.`,
          focus: () => `#deck-${side(newer())} .t-cue`, acts: [['Lesson 5', lesson(5)]] },
        { id: 'bass', after: 5, when: () => both() && A.eq.low > -0.6 && B.eq.low > -0.6 && A.fader > 0.5 && B.fader > 0.5,
          text: () => 'Two basslines at once. Turn one low knob down.',
          focus: () => '#eql-' + side(newer()), acts: [['Lesson 7', lesson(7)]] },
        { id: 'quiet', after: 3, when: () => wasPlaying && !live(A) && !live(B),
          text: () => 'Silence. Press play, or bring a fader up.', focus: () => null },
        { id: 'next', after: 60, when: () => (live(A) !== live(B)),
          text: () => 'Ready for another record? Load one on the other deck from the crate.',
          focus: () => '.crate', acts: [['Lesson 9', lesson(9)]] }
    ];

    function show(t) {
        shown = t;
        box.innerHTML = `<p>${t.text()}</p><div class="tip-acts">${(t.acts || []).map(([n], i) => `<button class="chip" data-a="${i}">${n}</button>`).join('')}<button class="chip quiet" data-x>Got it</button></div>`;
        box.hidden = false; document.querySelector('#cap').classList.add('tipping'); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
        const f = t.focus(); Board.focus(f, '', 'left');
    }
    function hide() { shown = null; box.hidden = true; document.querySelector('#cap').classList.remove('tipping'); Board.focus(null); }

    box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || !shown) return;
        if (b.dataset.x !== undefined) { snooze[shown.id] = clock() + 40; hide(); return; }
        const act = shown.acts[+b.dataset.a]; snooze[shown.id] = clock() + 8; hide(); act[1]();
    });

    const clock = () => performance.now() / 1000;
    L.on('frame', () => {
        const now = clock();
        const t = TIPS.find(x => x.when());
        TIPS.forEach(x => { if (x !== t) delete since[x.id]; });
        if (!t) { if (shown && now - gone > 0.6) hide(); else if (!shown) gone = now; return; }
        gone = now;
        if (since[t.id] === undefined) since[t.id] = now;
        if (shown === t) { box.querySelector('p').textContent = t.text(); return; }
        if (now - since[t.id] >= t.after && !(snooze[t.id] > now)) show(t);
        else if (shown && shown !== t) hide();
    });
}
