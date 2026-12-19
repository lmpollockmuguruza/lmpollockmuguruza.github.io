/* ═══════════════════════════════════════════════════════
   Ten minutes — the demonstrations
   One per step that is hard to describe in words. Keyed
   "lesson:step". Each one does the move for real; the board
   is put back afterwards, so the reader does it next.
   ═══════════════════════════════════════════════════════ */

const bothPlaying = async d => {
    if (!Engine.A.playing) await d.click(0, '#deck-a .t-play');
    if (!Engine.B.playing) await d.click(0, '#deck-b .t-play');
};
const matchValue = () => (Engine.A.shown / Engine.B.track.bpm - 1) / 0.08;
const barsMs = n => n * 240000 / Engine.A.bpm;

/* wait for a phrase with at least `lead` ms to spare */
async function nextOne(d, lead) {
    let ms = d.msToOne();
    if (ms < lead) { await d.wait(ms + 150); ms = d.msToOne(); }
    return ms;
}

const tempo = async d => {
    d.say('B’s tempo fader goes up until the two numbers match.');
    await d.zoom('#deck-b', 1.35);
    const t = matchValue(), v = Board.ctl['tmp-b'].value;
    await d.drag(0, 'tmp-b', t + (t - v) * 0.15, 1800);
    d.say('A touch too far. Back a little…');
    await d.drag(0, 'tmp-b', t, 900);
    d.say('Same number on both decks. Now the kicks drift slowly instead of galloping.');
    await d.wait(2600); await d.unzoom();
};

const onTheOne = async d => {
    const B = Engine.B;
    if (!Engine.A.playing) await d.click(0, '#deck-a .t-play');
    if (B.playing) B.toCue();
    await nextOne(d, 5200);
    d.say('Watch A’s bars fill up towards eight.');
    await d.zoom('#deck-a .count', 2.4);
    await d.until(() => d.msToOne() < 2600, 16000);
    d.say('Eight is glowing. Get ready…');
    await d.unzoom();
    await d.to(0, '#deck-b .t-play', 700);
    await d.wait(Math.max(0, d.msToOne() - 40));
    await d.tap(0); document.querySelector('#deck-b .t-play').click();
    d.say('On the one. Both records turn their corners together now.');
    await d.wait(3200);
};

const swap = async d => {
    d.say('One hand on each low knob. Wait for the one…');
    await d.zoom('.strips', 1.7);
    await Promise.all([d.to(0, '#eql-a', 800, [-4, 2]), d.to(1, '#eql-b', 800, [4, 2])]);
    const ms = await nextOne(d, 2600);
    await d.wait(Math.max(0, ms - 1300));
    await Promise.all([d.drag(0, 'eql-a', -1, 480), d.drag(1, 'eql-b', 0, 480)]);
    d.say('A’s bass out, B’s in, on the same beat.');
    await d.wait(2800); await d.unzoom();
};

const DEMOS = {
    'tempo:1': async d => { await bothPlaying(d); await tempo(d); },
    'tempo:2': Object.assign(async d => {
        await bothPlaying(d);
        d.say('Hold the arrow and watch the dot drift into the middle.');
        const p = Engine.phase();
        await d.hold(0, p && p.ms < 0 ? '#deck-b .n-slow' : '#deck-b .n-fast', () => { const q = Engine.phase(); return q && Math.abs(q.ms) < 8; });
        d.say('In step: one kick, not two. Let go.');
        await d.wait(2600);
    }, { after: () => { if (Engine.B.playing) Engine.B.next += 0.09; } }),
    'one:1': onTheOne,
    'faders:1': async d => {
        d.say('Slowly, over about four bars, like a light coming up.');
        await d.zoom('.strips', 1.6);
        await d.drag(0, 'vol-b', 1, barsMs(4));
        d.say('Both records are in the room now.');
        await d.wait(2000); await d.unzoom();
    },
    'swap:1': swap,
    'colour:0': async d => {
        await d.zoom('#flt-a', 2.4);
        d.say('Left: underwater.'); await d.drag(0, 'flt-a', -0.85, 1500); await d.wait(1700);
        d.say('Right: thin, all rattle.'); await d.drag(0, 'flt-a', 0.85, 2000); await d.wait(1700);
        d.say('And home.'); await d.drag(0, 'flt-a', 0, 900); await d.unzoom();
    },
    'colour:1': async d => {
        await d.zoom('#eqh-a', 2.4);
        d.say('Highs all the way down…'); await d.drag(0, 'eqh-a', -1, 1300);
        d.say('…and the hats are gone.'); await d.wait(2400);
        await d.drag(0, 'eqh-a', 0, 800); await d.unzoom();
    },
    /* the first mix: one demonstration per part */
    'mix:1': async (d, L) => {
        const at = L.state.seq ? L.state.seq.at : 0;
        if (at === 0) return tempo(d);
        if (at === 1) return onTheOne(d);
        if (at === 2) {
            d.say('Low knob down first, then the fader up, slowly.');
            await d.zoom('.strips', 1.6);
            await d.drag(0, 'eql-b', -1, 900); await d.drag(0, 'vol-b', 0.85, barsMs(3));
            await d.wait(1500); return d.unzoom();
        }
        if (at === 3) {
            if (Engine.B.eq.low > -0.6) { await d.zoom('.strips', 1.6); await d.drag(1, 'eql-b', -1, 700); await d.unzoom(); }
            return swap(d);
        }
        d.say('A’s fader down. The room is B’s.');
        await d.zoom('.strips', 1.6); await d.drag(0, 'vol-a', 0, 3000); await d.wait(1200); return d.unzoom();
    }
};
