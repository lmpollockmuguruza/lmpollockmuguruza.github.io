/* ═══════════════════════════════════════════════════════
   Ten minutes — the lessons
   One part at a time. Each lesson opens a little more of
   the board ("needs") and, once learned, may leave
   something behind ("unlocks"). Copy is kept short; the
   board does the explaining.
   ═══════════════════════════════════════════════════════ */

const w = (k, t) => `<button class="w" data-w="${k}">${t}</button>`;
const ORIGINS = [
    ['latin', 'Reggaeton & Latin'], ['hiphop', 'Hip-hop & rap'], ['pop', 'Pop'],
    ['rock', 'Rock & indie'], ['house', 'Already into house'], ['none', 'Nowhere in particular']
];

/* did B start on A's phrase? */
const phrasedStart = info => info.otherStep === null ? null : ((((info.otherStep - info.step) % 128) + 128) % 128) === 0;
/* how a start missed the one, in words */
const miss = info => {
    const beat = ((((info.otherStep - info.step) % 128) + 128) % 128) / 4;
    return beat < 4 ? 'a beat or two after the one' : beat >= 28 ? 'in bar eight, just before the one' : `in bar ${Math.floor(beat / 4) + 1} of A’s phrase`;
};

/* the bass swap, judged kindly */
function swapWatch(done) {
    const { A, B } = Engine;
    let ta = null, tb = null, fired = false;
    return (id, v) => {
        const t = Engine.now();
        if (id === 'eql-a') { if (v <= -0.6) { if (ta === null) ta = t; } else { ta = null; fired = false; } }
        if (id === 'eql-b') { if (v >= -0.4) { if (tb === null) tb = t; } else { tb = null; fired = false; } }
        if (fired || ta === null || tb === null) return;
        if (!A.playing || !B.playing || A.fader < 0.4 || B.fader < 0.4) return;
        fired = true;
        const beat = 60 / A.bpm, gap = Math.abs(ta - tb) / beat;
        const bt = A.pos((ta + tb) / 2) / 4, near = Math.abs(bt - Math.round(bt / 32) * 32);
        done({ clean: gap <= 4 && near <= 2.5, gap, near });
    };
}

const HINT = {
    hat: 'Listen between the kicks: a short <em>tss</em>, exactly halfway. Kick down, hat up.',
    clap: 'On beats two and four, like a room full of hands. Disco’s congregation, kept on.',
    shake: 'Small, fast, sixteen to the bar and slightly lopsided. That lopsidedness is the swing.',
    bass: 'Low and rubbery, never on the kick. It ducks each time the kick lands, which is why the track seems to breathe.',
    metal: 'A clank, like someone tuning a radiator. Techno’s contribution.',
    chord: 'A short stab of harmony. The only part with an opinion about how you feel.',
    vox: 'A fragment of a person: one syllable, cut until it’s a drum with a throat.'
};

const LESSONS = [
/* ─────────── 01 ─────────── */
{
    id: 'kick', rail: 'Kick', kicker: 'the kick', title: 'Find the floor',
    needs: ['play-a'], unlocks: ['bpm-a'],
    body: `<p>Everything in this music hangs off one sound: a ${w('kick', 'kick drum')} on every beat, four to a bar, for hours. It’s the floor everyone stands on, and the one thing a DJ is never allowed to drop by accident.</p>
           <p>Press play on deck A, then tap along with the kick, on the pad or the space bar. Don’t think about it. Your foot already knows how.</p>`,
    bridge: {
        latin: 'You already know this kick. The dembow sits on exactly the same four beats; everything that makes it reggaeton happens around them.',
        hiphop: 'Hip-hop drums lean back, and the snare does the talking. Here the kick stands bolt upright and does all of it. Don’t wait for a snare.',
        pop: 'Most pop since the seventies has borrowed this kick at some point. Here nobody gives it back.',
        rock: 'Think of the bass drum in a disco song, played by a drummer who never tires and has no interest in fills.',
        house: 'You know this already. Tap anyway: you’re calibrating, not learning.',
        none: 'If you’ve ever nodded along to a song without meaning to, you’ve done this part.'
    },
    setup(L) {
        const { A } = Engine;
        L.prep(A, 1, { override: () => ['kick'] });
        const dots = L.dots(8);
        let prev = null, streak = 0;
        L.pad('Tap', 'or space', e => {
            if (!A.playing) { L.say('Press play on deck A first. The kick is waiting.'); return; }
            const t = Engine.clock(e.timeStamp || performance.now()), b = A.pos(t) / 4, off = b - Math.round(b), per = 60 / A.bpm;
            if (prev && Math.abs((t - prev.t) - per) / per < 0.2 && Math.abs(off - prev.off) < 0.13) streak++;
            else {
                if (prev && t - prev.t < per * 0.7) L.say('Just the kick: one tap for each thump.');
                else if (streak > 2) L.say('Lost it for a second. Pick it up again; it hasn’t gone anywhere.');
                streak = 1;
            }
            prev = { t, off };
            dots.set(streak);
            if (streak >= 3 && streak < 8) L.say('That’s it. Keep going.');
            if (streak >= 8) Board.hear('kick'), L.complete(`That’s ${A.shown.toFixed(0)} beats a minute: the pace of a brisk walk through a city you like. You’ll notice it everywhere now.`);
        });
        L.say('Eight taps in time and you’re through.');
    }
},
/* ─────────── 02 ─────────── */
{
    id: 'parts', rail: 'Parts', kicker: 'the parts', title: 'Name what comes in',
    needs: ['stems-a'], unlocks: [],
    body: `<p>A tech house record is a handful of parts, stacked. Nothing is hidden; nobody has introduced you, that’s all. Here they arrive one at a time. When something new comes in, say what it is.</p>
           <p>The cast: the ${w('hat', 'open hat')}, a ${w('clap', 'clap')}, the ${w('shake', 'shaker')}, the ${w('bass', 'bass')}, something ${w('metal', 'metallic')}, a stab of ${w('chord', 'chords')} and a ${w('vox', 'voice')}. Tap any of them to hear it on its own.</p>`,
    bridge: {
        latin: 'Same idea as a reggaeton beat: a few parts, each with one job. The bass will feel familiar; it dodges the kick the way a tumbao does.',
        hiphop: 'If you’ve ever opened a beat in a sampler, this is the same pleasure: parts, not a song.',
        pop: 'In pop the voice is the point and everything else carries it. Here it’s closer to a band where nobody sings for long.',
        rock: 'Think of a band that only plays the riff, with each player allowed one idea.',
        house: 'Name them fast. The interesting pair is the hat and the shaker, which people mix up for years.',
        none: 'Most people in a club could hear all seven and name two. You’re about to be ahead of them.'
    },
    setup(L) {
        const { A } = Engine;
        const order = ['hat', 'clap', 'shake', 'bass', 'metal', 'chord', 'vox'];
        const S = { in: [], pending: null, at: 0, asked: false };
        Board.quiz = true;
        L.prep(A, 1, { override: bar => ['kick', ...S.in, ...(S.pending && bar >= S.at ? [S.pending] : [])] });
        const dots = L.dots(7);
        const box = document.createElement('div'); box.className = 'chips'; L.task.appendChild(box);
        const cue = () => { S.pending = order.find(k => !S.in.includes(k)); S.at = Math.floor(A.pos() / 16) + 2; S.asked = false; box.innerHTML = ''; };
        cue();
        L.say('Press play. Something new will arrive every couple of bars.');
        L.on('frame', () => {
            if (!A.playing || !S.pending || S.asked) return;
            if (Math.floor(A.pos() / 16) >= S.at) {
                S.asked = true;
                L.say('Something just came in. What is it?');
                box.innerHTML = order.filter(k => !S.in.includes(k)).map(k => `<button class="chip" data-k="${k}">${Engine.NAMES[k]}</button>`).join('');
            }
        });
        box.addEventListener('click', e => {
            const b = e.target.closest('[data-k]'); if (!b) return;
            if (b.dataset.k === S.pending) {
                S.in.push(S.pending); Board.hear(S.pending); dots.set(S.in.length);
                L.say(`<strong>${Engine.NAMES[S.pending]}.</strong> ${HINT[S.pending]}`);
                if (S.in.length === order.length) {
                    S.pending = null; box.innerHTML = ''; Board.quiz = false;
                    L.complete('Seven parts. Most people dance to these for years without telling them apart. From now on you can’t not hear them.');
                } else cue();
            } else {
                b.disabled = true;
                L.say(`Not the ${Engine.NAMES[b.dataset.k].toLowerCase()}. ${HINT[S.pending]}`);
            }
        });
        return () => { Board.quiz = false; };
    }
},
/* ─────────── 03 ─────────── */
{
    id: 'phrase', rail: 'Phrase', kicker: 'the phrase', title: 'Count to thirty-two',
    needs: [], unlocks: ['count'],
    body: `<p>Four beats make a bar. Eight bars make a <strong>phrase</strong>: thirty-two beats, about fifteen seconds. Almost every change in this music, a part arriving or leaving, happens on the first beat of a new phrase. DJs call it <strong>the one</strong>.</p>
           <p>Watch the white mark on record A: it passes the top on the first beat of every bar. Count the bars, one to eight, and tap when you feel a new phrase begin. Three in a row and you’re counting like a drummer.</p>`,
    bridge: {
        latin: 'Reggaeton is built in the same blocks of eight; a verse turns over exactly where your body expects it to. You’ve been counting phrases for years, just without the numbers.',
        hiphop: 'A verse is sixteen bars and a hook is eight. Same arithmetic. Here the verses are parts arriving.',
        pop: 'Pop songs turn over every eight bars too. The difference is that here nobody sings to tell you.',
        rock: 'The riff goes round, then something changes. That’s a phrase. This music is just stricter about it.',
        house: 'This is the skill that separates a good blend from a lucky one. Tap anyway.',
        none: 'Counting sounds dull. It’s actually the moment the music stops being weather and becomes architecture.'
    },
    setup(L) {
        const { A } = Engine;
        L.prep(A, 1);
        const dots = L.dots(3);
        let streak = 0, last = -1;
        L.pad('New phrase', 'or space', e => {
            if (!A.playing) { L.say('Press play on deck A first.'); return; }
            const bars = A.pos(Engine.clock(e.timeStamp || performance.now())) / 16, near = Math.round(bars / 8) * 8, d = (bars - near) * 4;
            if (near >= 8 && Math.abs(d) <= 1.3) {
                if (near === last) return;
                last = near; streak++; dots.set(streak);
                L.say(streak < 3 ? `Yes: phrase ${near / 8 + 1}, on the one.` : '');
                if (streak >= 3) L.complete('Borges wrote about Funes, a man who remembered every leaf on every tree and could barely think. You don’t need every bar. Just the one.');
            } else {
                streak = 0; dots.set(0);
                const b = Math.floor(bars) % 8 + 1;
                L.say(b === 1 ? 'Close, but that was the start of a bar, not a phrase. Count to eight.' : `That was bar ${b} of 8. Keep counting.`);
            }
        });
        L.say('Listen for parts arriving and leaving. They wait for the one.');
    }
},
/* ─────────── 04 ─────────── */
{
    id: 'tempo', rail: 'Tempo', kicker: 'the tempo', title: 'Two records, one speed',
    needs: ['deck-b', 'play-b', 'tempo', 'nudge-b', 'phase'], unlocks: ['nudge-a'],
    body: `<p>Here is the whole job in one sentence: make two records sound like one. It starts with speed. Deck B has another record on it, running slower than A. Play both.</p>
           <p>Hear that? Two kicks that don’t agree, like a horse with an extra leg; DJs call it galloping. Move B’s <strong>tempo</strong> fader until the numbers match. The kicks will then drift slowly instead of quickly, and you <strong>nudge</strong> B forward or back, with the arrows or by pushing the record round, until they land as one.</p>`,
    bridge: {
        latin: 'Reggaeton barely changes speed, so tracks often line up by themselves. Tech house moves around more, and DJs line it up by hand.',
        hiphop: 'This is what the first hip-hop DJs did with two copies of the same break to keep it going. Same skill, longer records.',
        pop: 'Every DJ set you’ve heard that sounded seamless was this, done well, dozens of times.',
        rock: 'Like two drummers finding each other at a jam. One of them has to give way; here it’s always B.',
        house: 'Sync exists, and you’ll be given it later. Do this once by hand, so you’ll know when Sync is wrong.',
        none: 'Nobody can hear tempo as a number. Everyone can hear two things falling down the stairs.'
    },
    setup(L) {
        const { A, B } = Engine;
        L.prep(A, 1, { bar: 16 });
        L.prep(B, 2, { bar: 16, bpm: 122.8, mute: ['bass', 'vox', 'chord', 'metal'] });
        const c = L.checks(['Play both records', 'Match the tempo', 'Nudge them into step', 'Hold it there for four bars']);
        let hold = 0, last = 0;
        L.on('frame', (now, ph) => {
            const dt = Math.min(0.1, now - last); last = now;
            const both = A.playing && B.playing, speed = both && Math.abs(B.shown - A.shown) < 0.05;
            const step = speed && ph && Math.abs(ph.ms) < 20;
            c.set(0, both); c.set(1, speed); c.set(2, step);
            hold = step ? hold + dt : 0;
            if (!both) L.say(!A.playing ? 'Start deck A: it’s the record the room is dancing to.' : 'Now press play on deck B.');
            else if (!speed) { const g = B.shown - A.shown; L.say(`B is ${Math.abs(g).toFixed(2)} BPM ${g < 0 ? 'slower: push its tempo fader up' : 'faster: bring its tempo fader down'}. Hold shift for fine moves.`); }
            else if (!step) L.say(`Same speed. B is ${Math.abs(Math.round(ph.ms))} ms ${ph.ms > 0 ? 'behind: nudge it forward ›' : 'ahead: nudge it back ‹'}.`);
            else L.say('In step. Listen: one kick, not two.');
            if (hold >= 16 * 60 / A.bpm) { c.set(3, true); L.complete('That’s beatmatching. People used to spend a whole summer learning it on turntables. You did it before the kettle boiled.'); }
        });
    }
},
/* ─────────── 05 ─────────── */
{
    id: 'one', rail: 'The one', kicker: 'the one', title: 'Start on the one',
    needs: ['cue'], unlocks: [],
    body: `<p>Two records can share a speed and still talk over each other, if one starts halfway through the other’s sentence. So you start the new record on <strong>the one</strong>: the first beat of a phrase on the record that’s playing.</p>
           <p>B is waiting at its first beat, tempo matched. Watch A’s bars. In bar eight, get ready; on the one, press play on B. The board rounds your press to the nearest beat. It’s called quantise, and nobody is above it.</p>`,
    bridge: {
        latin: 'It’s the instinct you already have for when the beat comes back after a break: half a bar late and the floor notices before you do.',
        hiphop: 'Same as a verse coming in after the intro. On the one, or everybody hears it.',
        pop: 'Like a chorus. It never arrives in bar three.',
        rock: 'Like coming back in after a drum fill. You don’t come in on the fill.',
        house: 'You can drop on the one of any phrase. Choosing which phrase is where taste begins.',
        none: 'Timing is mostly a form of good manners towards the people dancing.'
    },
    setup(L) {
        const { A, B } = Engine;
        L.prep(A, 1);
        L.prep(B, 2, { bpm: Engine.TRACKS[1].bpm, mute: ['bass'], fader: 0.85 });
        const c = L.checks(['Play deck A', 'Start B on the one']);
        L.on('frame', () => c.set(0, A.playing));
        L.on('start', (D, info) => {
            if (D !== B) return;
            const ok = phrasedStart(info);
            if (ok === null) { L.say('Start A first. B needs something to join.'); B.toCue(); return; }
            if (ok) { c.set(1, true); L.complete('On the one. Borges imagined a point in a Buenos Aires cellar that held every other point; for the next thirty-two beats, that’s what you just pressed.'); }
            else L.say(`B started ${miss(info)}, so their changes will keep crossing. Press <strong>Cue</strong> on B and catch the next one.`);
        });
        L.say('Count A’s bars on the board. Press B’s play on the one.');
    }
},
/* ─────────── 06 ─────────── */
{
    id: 'faders', rail: 'Faders', kicker: 'the faders', title: 'Let it in slowly',
    needs: ['fader'], unlocks: [],
    body: `<p>The <strong>channel fader</strong> is how loud a record is in the room. B’s is down, so start it on the one again, where nobody can hear a mistake, then bring it up slowly, over a phrase, the way you’d turn up the light in a room where someone is asleep. Then take A down.</p>
           <p>Listen to the middle, when both are up: two basslines in one room. It sounds like a crowded kitchen. Hold that thought.</p>`,
    bridge: {
        latin: 'Reggaeton sets often cut from one song straight into the next. House DJs blend instead, long enough that you can’t say where one ended.',
        hiphop: 'Hip-hop DJs often cut or scratch between records. House DJs blend, sometimes for a minute or more. Both are right; this is the blend.',
        pop: 'Like a crossfade on a playlist, except you decide when, and how long.',
        rock: 'Imagine a second band starting quietly behind the first and gradually taking the stage.',
        house: 'Long blends are a tech house signature. Two or three phrases of both is normal.',
        none: 'Slowly is the whole trick. The room should notice the new record about thirty seconds after it arrived.'
    },
    setup(L) {
        const { A, B } = Engine;
        L.prep(A, 1, { bar: 16 });
        L.prep(B, 2, { bpm: Engine.TRACKS[1].bpm, fader: 0 });
        const c = L.checks(['Start B on the one', 'Bring B up slowly', 'Take A out']);
        let from = null, up = false;
        L.on('start', (D, info) => {
            if (D !== B) return;
            const ok = phrasedStart(info);
            if (ok) { c.set(0, true); L.say('Good. Now B’s fader, slowly.'); }
            else { L.say(ok === null ? 'Start A first.' : `That was ${miss(info)}. Cue B and catch the next one.`); B.toCue(); }
        });
        L.on('input', (id, v) => {
            if (id === 'vol-b' && c.get(0)) {
                if (v <= 0.12) { from = null; return; }
                if (from === null) from = Engine.now();
                if (v >= 0.9 && !up) {
                    const bars = (Engine.now() - from) / (240 / A.bpm);
                    if (bars >= 3.5) { up = true; c.set(1, true); L.say('Both records, one room. Now take A down.'); }
                    else { L.say(`That took ${Math.max(1, Math.round(bars))} bar${bars >= 1.5 ? 's' : ''}: more door slam than dimmer. Pull B back down and try it over a phrase.`); }
                }
            }
            if (id === 'vol-a' && up && v <= 0.08) { c.set(2, true); L.complete('Two records, one room, and nobody saw the join. Except the bass, which is next.'); }
        });
        L.say('Play A. Then B, on the one, with its fader down.');
    }
},
/* ─────────── 07 ─────────── */
{
    id: 'swap', rail: 'Bass swap', kicker: 'the low end', title: 'One bassline at a time',
    needs: ['eq-low'], unlocks: [],
    body: `<p>Two basslines can’t share a room; they fight over the same air and the result is mud. So DJs use the <strong>low</strong> knob to take the bass out of the incoming record, bring it in, and then <strong>swap</strong>: A’s bass out, B’s bass in, at the same moment, on the one.</p>
           <p>B’s low is already off. Start it on the one, bring its fader up, and on a new phrase turn A’s low all the way down and B’s back to the middle, together. Quick and decisive beats slow and polite.</p>`,
    bridge: {
        latin: 'Same rule as two tracks with heavy 808s: one at a time, or the speakers become a car alarm.',
        hiphop: 'You know what two 808s on top of each other sound like. Same rule.',
        pop: 'In mixing-desk terms, you’re giving the low end one owner.',
        rock: 'Two bass players, one amp. Someone has to put theirs down.',
        house: 'The bass swap is most of tech house mixing. People argue about doing it on the one or a beat early. On the one, for now.',
        none: 'Ears forgive almost anything up top. Down low they forgive nothing.'
    },
    setup(L) {
        const { A, B } = Engine;
        L.prep(A, 1, { bar: 8 });
        L.prep(B, 3, { bpm: Engine.TRACKS[1].bpm, fader: 0, low: -1 });
        const c = L.checks(['Start B on the one', 'Bring B up, its low still off', 'Swap the bass on a phrase', 'Take A out']);
        const watch = swapWatch(r => {
            c.set(2, true);
            L.state.line = r.clean ? 'Clean swap. The room felt that as a decision, not a leak.' : 'That works. Next time, both hands at once on the one, and the room will feel it as a decision rather than a leak.';
            L.say(r.clean ? 'Clean. Now A’s fader down.' : `Swapped, ${r.gap > 4 ? 'though the two moves were a little apart' : 'a little off the phrase'}. Now A’s fader down.`);
        });
        L.on('start', (D, info) => {
            if (D !== B) return;
            const ok = phrasedStart(info);
            if (ok) { c.set(0, true); L.say('On the one. Now B’s fader up, leaving its low where it is.'); }
            else { L.say(ok === null ? 'Start A first.' : `Crossed: that was ${miss(info)}. Cue B and try the next one.`); B.toCue(); }
        });
        L.on('input', (id, v) => {
            if (id === 'vol-b' && v >= 0.75 && B.eq.low <= -0.6 && c.get(0)) { c.set(1, true); if (!c.get(2)) L.say('Hear how B sits on top without crowding? Wait for the one, then swap the lows.'); }
            if (id === 'eql-a' || id === 'eql-b') watch(id, v);
            if (id === 'vol-a' && v <= 0.08 && c.get(2)) { c.set(3, true); L.complete(L.state.line); }
        });
        L.say('Play A, then B on the one.');
    }
},
/* ─────────── 08 ─────────── */
{
    id: 'colour', rail: 'Colour', kicker: 'colour', title: 'Filters, highs and mids',
    needs: ['filter', 'eq-mh'], unlocks: [],
    body: `<p>The rest of the mixer is colour. The <strong>filter</strong> is one knob with two directions: turn it left and the record goes underwater, low end only; turn it right and it thins to a rattle. DJs use it to make an outgoing record sound like it’s leaving, and an incoming one like it’s arriving from the next room.</p>
           <p>The <strong>high</strong> and <strong>mid</strong> knobs work like the low: take A’s highs out and its hats disappear; take the mids out and the voice and chords go. Try three things on A while it plays. Double-click any knob to send it home.</p>`,
    bridge: {
        latin: 'That underwater sound is the one producers love just before a drop. Now it’s in your hands rather than theirs.',
        hiphop: 'Same trick as a beat cutting to just the low end before the hook comes back.',
        pop: 'You’ve heard this on every song that sounds like it’s playing next door just before the chorus.',
        rock: 'Think of a wah pedal someone left in one position.',
        house: 'Filters are seasoning. A set that’s all filter is a meal that’s all salt.',
        none: 'None of this is compulsory. Taste starts where the rules run out.'
    },
    setup(L) {
        const { A, B } = Engine;
        B.stop();
        L.prep(A, 0, { bar: 64 });
        const c = L.checks(['Filter A to the left', 'Filter A to the right', 'Cut A’s highs']);
        L.on('input', (id, v) => {
            if (!A.playing) { L.say('Play A, so you can hear what you’re doing.'); return; }
            if (id === 'flt-a' && v <= -0.5) c.set(0, true);
            if (id === 'flt-a' && v >= 0.5) c.set(1, true);
            if (id === 'eqh-a' && v <= -0.9) c.set(2, true);
            if ([0, 1, 2].every(i => c.get(i))) L.complete('That’s the whole mixer. Most of it, most of the time, should be left alone; the restraint is the skill.');
        });
        L.say('Press play on A, then turn things.');
    }
},
/* ─────────── 09 ─────────── */
{
    id: 'mix', rail: 'The mix', kicker: 'the mix', title: 'Your first mix',
    needs: ['xfader', 'stems-b'], unlocks: [],
    body: `<p>Everything at once, in order. A is playing out its last minute. B is the next record, at the wrong speed, with nothing done to it. Take the room from one to the other.</p>
           <p>The <strong>crossfader</strong> is on now too. Most house DJs leave it in the middle and mix on the channel faders; it’s for scratching and emergencies. You can ignore it with a clear conscience.</p>`,
    bridge: {
        latin: 'B is the dembow record. Listen to how it sits on A’s kick: the same four beats, a different conversation.',
        hiphop: 'People who come to this from hip-hop tend to cut fast. Try going slow once, on purpose.',
        pop: 'A few minutes ago this was a sentence in a lesson. Now it’s a thing your hands do.',
        rock: 'No one plays a mix the same way twice. That isn’t a flaw.',
        house: 'Thirty-two bars of both is a good, unshowy length. Longer if the records like each other.',
        none: 'If it goes wrong, that’s a trainwreck, and everyone you admire has had one in public.'
    },
    setup(L) {
        const { A, B } = Engine;
        L.prep(A, 1, { bar: 72 });
        L.prep(B, 2, { bpm: 123.4, fader: 0 });
        const c = L.checks(['Match B’s tempo to A', 'Start B on the one', 'Bring B in, its low end out', 'Swap the bass on a phrase', 'Take A out']);
        const watch = swapWatch(r => { if (c.get(2)) { c.set(3, true); L.state.clean = r.clean; L.say(r.clean ? 'Clean swap. Now let A go.' : 'Swapped. Now let A go.'); } });
        L.on('frame', () => { if (Math.abs(B.shown - A.shown) < 0.05) c.set(0, true); });
        L.on('start', (D, info) => {
            if (D !== B) return;
            if (!c.get(0)) { L.say('Match the tempo first, or they’ll gallop. Cue B.'); B.toCue(); return; }
            const ok = phrasedStart(info);
            if (ok) { c.set(1, true); L.say('On the one. Low end out, then bring it up.'); }
            else { L.say(ok === null ? 'Play A first.' : `B started ${miss(info)}. Cue B and wait for the one.`); B.toCue(); }
        });
        L.on('input', (id, v) => {
            if (id === 'vol-b' && v >= 0.7 && B.eq.low <= -0.6 && c.get(1)) c.set(2, true);
            if (id === 'eql-a' || id === 'eql-b') watch(id, v);
            if (id === 'vol-a' && v <= 0.08 && c.get(3)) { c.set(4, true); L.complete('That’s a mix. Borges wrote about a man who rewrote Don Quixote word for word and made a different book, because of when, and who. A DJ does it every night: the record is the same; the one before it isn’t.'); }
        });
        L.on('stop', (D, ended) => { if (D === A && ended && c.get(3)) { c.set(4, true); L.complete('That’s a mix, and A ran out on its own, which is also allowed.'); } });
        L.say('A is playing out its last minute once you press play. Start there.');
    }
},
/* ─────────── 10 ─────────── */
{
    id: 'set', rail: 'Ten minutes', kicker: 'the set', title: 'Ten minutes',
    needs: ['crate', 'sync'], unlocks: [],
    body: `<p>That’s all of it. The crate under the board has four records, and there’s a clock on this card. Play ten minutes: start one record, mix into the next, then the next. No checklist. The board will keep a quiet note of what happened.</p>
           <p>A little order helps: start with the warmest record and end with the driest, so the room rises. You’ve also earned <strong>Sync</strong>, which matches tempo and beat in one press. Everyone uses it. You’ll know when it’s lying, because you did it by hand first.</p>`,
    bridge: {
        latin: '“Terraza” is the dembow one. Put it in the middle of the set, where a room starts to loosen.',
        hiphop: 'Ten minutes is about three records. A good opening verse does about the same job.',
        pop: 'Ten minutes is three songs on the radio. Here it’s one long one, written with other people’s records.',
        rock: 'Like a three-song set at an open mic, except the songs never stop between.',
        house: 'Ten minutes is a short set. It’s also about how long people give a DJ before deciding whether to stay.',
        none: 'Nobody is listening. It’s the best possible condition for a first set.'
    },
    setup(L) {
        const { A, B } = Engine;
        L.prep(A, 0, { fader: 1 }); L.prep(B, 1, { fader: 0 });
        const box = document.createElement('div'); box.className = 'task-line';
        box.innerHTML = '<span class="clock">10:00</span><div class="log"><span>Mixes <b data-l="mix">0</b></span><span>On the phrase <b data-l="ph">0</b></span><span>Silence <b data-l="sil">0s</b></span></div>';
        L.task.appendChild(box);
        const S = { left: 600, mix: 0, ph: 0, sil: 0, started: false, last: 0, entering: null };
        const put = (k, v) => box.querySelector(`[data-l="${k}"]`).textContent = v;
        L.on('start', (D, info) => {
            if (!S.started) L.say('The clock is running. Mind the silences.');
            S.started = true;
            if (phrasedStart(info)) { S.ph++; put('ph', S.ph); }
            if (info.otherStep !== null) S.entering = D;
        });
        L.on('frame', now => {
            const dt = Math.min(0.1, now - S.last); S.last = now;
            if (!S.started || S.left <= 0) return;
            const audible = [A, B].some(D => D.playing && D.fader > 0.1 && D.xf > 0.1);
            if (!audible) { S.sil += dt; put('sil', Math.round(S.sil) + 's'); }
            S.left -= dt;
            const m = Math.max(0, Math.ceil(S.left));
            box.querySelector('.clock').textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
            const E = S.entering, O = E === A ? B : A;
            if (E && E.playing && E.fader >= 0.7 && (!O.playing || O.fader <= 0.1)) { S.mix++; put('mix', S.mix); S.entering = null; }
            if (S.left <= 0) {
                const sil = S.sil < 3 ? 'no silence' : `${Math.round(S.sil)} seconds of silence`;
                L.complete(`Ten minutes: ${S.mix} mix${S.mix === 1 ? '' : 'es'}, ${S.ph} on the phrase, ${sil}. You can be left alone with a pair of decks now, which is all any DJ is, at first.`, true);
            }
        });
        L.say('The clock starts with the first record. Load from the crate, under the board.');
    }
}
];
