// ===== SFX: the birds' songs, the other sounds and the music, all made in code with WebAudio (no recordings) =====
// SFX.init()                     once at the start: listens for taps (the first one starts the sound) and for the page being hidden
// SFX.unlock()                   from any tap, as often as you like. iPhones count a finger going up or a click, not one going down
// SFX.play(name, {v, pan})       an effect. v = loudness 0..1 (1 if left out), pan = -1 left .. 1 right
// SFX.song(cardId, {v, pan, when, b}) -> seconds   a bird's song. when = seconds from now. The answer is how long it lasts
//                                (without `when`), also when nothing is heard: off, held, not unlocked yet, no such bird.
//                                b = the habitat it wakes in, 0 1 2: it sings in that habitat's key, and the birds of the same row that
//                                sang just before answer softly from further off, so a row grows into a chorus. Without b it sings alone
// SFX.chorus([ids], {b, v, gap, when}) -> seconds  a whole row one after another, then all together once, softly
// SFX.ready([ids], b)            gets songs made in spare moments, so the first one costs nothing. Optional
// SFX.music('home'|'dawn'|'day'|'late'|null)   fades between moods, over the valley's air (wind, leaves, water)
// SFX.place(0|1|2|null)          which habitat is looked at: colours the music, the air and the room the birds sing in
// SFX.on(bool)                   effects and songs.  SFX.musicOn(bool)   music and air.  Off is silent at once
// SFX.hold(bool)                 silent at once and lets go of the audio session (play by sound uses the microphone)
// SFX.names, SFX.moods, SFX.has(cardId) -> written by hand or not, SFX.plan(cardId, {b, seed}) -> {len, notes}, SFX.stats()
// SFX.render(what, seconds, {seed, b, v, raw}) -> Promise<Float32Array>   for tests: 'egg', 'song:0k', 'chorus:02,06,0n', 'music:day',
//                                'air:2', or several, 'egg+song:02@.5+music:day' (@ = starts at). It carries .L, .R and .peak
// Nothing here throws, and nothing is created before the first unlock.
//
// A song is one line of text in SONG (the notation is explained there). It is worked out into notes, moved into the habitat's key,
// sung into a buffer by a small voice synthesiser, levelled by ear-weighted loudness, and played as a single source: five birds at
// once cost the phone almost nothing. Effects and music are recipes made of T (tone) and N (noise).
const SFX = (() => {
  'use strict';
  const W = typeof window !== 'undefined' ? window : {}, DOC = typeof document !== 'undefined' ? document : null;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);          // MIDI note to Hz
  const num = (v, d, lo, hi) => { v = v == null ? NaN : +v; return v === v ? Math.min(hi, Math.max(lo, v)) : d; };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const ms = () => W.performance ? performance.now() : Date.now();
  const quiet = p => { try { if (p && p.catch) p.catch(() => {}); } catch (_) {} };
  const seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };
  let dice = Math.random;                                    // render() swaps in a seeded one, so tests repeat
  const rnd = (a, b) => a + dice() * (b - a);

  // ---------- the three habitats ----------
  // One ground note, D, for the whole valley, and three neighbouring five-note scales over it. No two notes of a scale are a semitone
  // apart, so any birds of a row sound well together. E and A are in all three, and D fits all three: the effects keep to those.
  // room: [lowpass, reverb send, echo seconds, echo level] is the space the birds sing in; air: [wind, leaves, water]
  const PLACE = [
    {name: 'canopy', set: [2, 4, 7, 9, 11], room: [4200, .34, .061, .1], air: [.55, 1, .1]},         // E F# A B C#: shimmering, close under the trees
    {name: 'meadow', set: [0, 2, 4, 7, 9], room: [6500, .13, .23, .055], air: [1, .5, .04]},         // D E F# A B: plain and sunny, open air
    {name: 'shore', set: [0, 2, 5, 7, 10], room: [5600, .3, .34, .12], air: [.6, .12, 1]},           // D E G A C: wide and unresolved, over water
  ];
  const VALLEY = {name: 'valley', set: [0, 2, 4, 7, 9], room: [5200, .24, .19, .06], air: [.7, .6, .45]};
  const D0 = Math.log2(hz(62)) * 12;                         // the ground note, in semitones

  // ---------- bird voices ----------
  // h: harmonic levels. saw [slope, how many]: a rich throat, shaped by formants F [Hz...]. a, r: attack and release (s). am [Hz, depth, how
  // pulsed]: roll or buzz. fm [Hz, cents]: wobble. j: unsteadiness (cents). n: breath. q: how narrow the breath is. only: nothing but breath.
  // tap: a struck thing, whose length is how long it rings
  const VOX = {
    whi: {h: [1, .035, .012], a: .007, r: .018},                                                     // clear whistle: most small songbirds
    flu: {h: [1, .13, .045, .015], a: .014, r: .035, n: .02, j: 7},                                  // flute: blackbird, waders
    ree: {h: [1, .5, .32, .18, .1, .05], a: .006, r: .02, j: 12, n: .04},                            // reedy chirp: sparrows, parrots
    buz: {h: [1, .34, .16, .08], am: [92, .85], a: .01, r: .025, n: .05},                            // buzz: greenfinch, buntings
    coo: {h: [1, .3, .13, .05, .02], a: .05, r: .08, n: .05, q: 1.2, j: 10},                         // doves
    hoo: {h: [1, .2, .1, .035, .012], a: .028, r: .06, n: .035, q: 1.4, j: 6},                       // owls, hoopoe, cuckoo
    hon: {saw: [.75, 22], F: [850, 1700, 2900], a: .012, r: .03, j: 22, n: .06},                     // geese, swans
    tru: {saw: [.7, 24], F: [950, 1850, 2900], a: .02, r: .05, j: 14, am: [27, .6], n: .03},         // cranes: a rolled trumpet
    qua: {saw: [.35, 30], F: [1050, 2150, 3200], a: .008, r: .035, j: 18, n: .1},                    // ducks
    cro: {saw: [.3, 36], F: [900, 1500, 2600], a: .015, r: .05, j: 60, n: .35, q: .8, am: [68, .5]}, // crows, herons
    rat: {saw: [.4, 14], F: [2100, 3100], a: .004, r: .02, j: 90, n: .9, q: 1, am: [105, .55]},      // harsh chatter: magpie, jay
    gul: {saw: [1.05, 12], F: [1500, 2700], a: .012, r: .04, j: 16, n: .06},                         // gulls, falcons
    ter: {h: [1, .5, .25, .12], a: .008, r: .03, am: [118, .55], n: .12, j: 25},                     // terns
    his: {only: 1, n: 1, q: 1.3, a: .06, r: .14},                                                    // hiss, breath, wings
    tap: {tap: 1},                                                                                   // beaks on wood, bills clattering
  };

  // ---------- the notation ----------
  // Pitches are in kHz, times in seconds, close to the real bird's. Parts are separated by spaces:
  //   whi                    the voice (VOX). After it, changes to it: a90,.7 (am)  v6,30 (fm)  j30  n.2  q4  e.01,.05 (attack, release)
  //                          F900,1800 (formants)  h1,.3 (harmonics)  l.5 (quieter from here on). They last until the next voice
  //   3.1>4.4=2>2.8:.06      a note: glide from 3.1 to 4.4, stay there for two shares of the time, glide on to 2.8; .06 s long
  //   ...*8~2/.07>.05%-1!.4>1   eight times (give or take two), every .07 s and quickening to .05, each a semitone lower, growing from .4 to 1
  //   _.1                    a rest
  //   [ ... ]*3~1/..%-1!..   the same for a group (its rests are part of it)
  //   ( ... | ... )          one of these, differently each time
  //   &                      a second voice or bird, from the start again
  //   =.8                    the whole song a little softer than other birds
  const SONG = {
    '01': 'whi [4.1>5.2:.035 _.018 3.5>4.3:.03 _.018 5.6>4.8:.05 _.055]*2~1 buz a64,.7 3.5=2>3.9:.15 _.03 whi 5.4>4.4:.045*3/.07%-1.5 _.03 (4.6>5.5>4.3:.1 | 3.7>4.7:.05 _.02 5.2>4.4:.07)',
    '02': 'whi 5.2>4.6:.06 _.03 5.9>4.9:.05*3/.085 _.03 4.2>5.5>4.4:.07*2/.1 _.02 3.8>4.9>3.8:.034*14~2/.046!.6>1 _.04 5.4>4.6:.08*2/.115 _.02 4.6>3.7:.028*8~1/.041',
    '03': 'flu 2.3>2.45=4>2.35:.13*4~1/.175!.22>1 _.04 1.5>2.6>1.4:.05*6~1/.068 _.04 (whi 5>3.3:.045*5/.066 | whi 3.3>4.8:.03*9/.045 | flu 1.8>3.1:.06*4/.085) _.02 flu 2.6>3.4>2.4:.13',
    '04': 'gul a120,.45 1.4>1.85=2>1.3:.09*8~1/.155!.6>1',
    '05': '=.85 whi 6>5.5:.07 _.09 5.4>6>5.2:.17 _.1 5.8>5.4:.05*5~1/.1!1>.6',
    '06': 'whi 5.6>5.3=2>4.6:.13 _.03 flu 3.1>2.6:.08 _.015 2.8>3.6>2.7:.1 _.04 (whi 5.8=2>5:.12 _.02 4.5:.026*7/.038%-1 | whi 5.2>5.9:.06*2/.08 _.02 3.9>3.1:.05*3/.07%-1) _.04 flu 2.4>3.2>2.3=2:.2 _.05 whi l.6 5.7>4.9:.14',
    '07': '=.8 rat 1.25>1.4>1.05:.32 _.13 1.3>1.4>1:.36',
    '08': 'whi 6>5.7:.085*2/.125 _.03 5>4.7:.07 _.02 4.3>3.9:.03*12~3/.045!1>.6',
    '09': 'hoo e.02,.05 .57>.56:.1*3/.2 _.3 .57>.56:.1*3/.2!.8',
    '0a': 'ree 2.9>4.4>3.1:.09 _.12 3.4>3>4.1:.08 _.11 (2.7>4.3>3.3:.11 | 3.8>2.9:.07 _.05 3.1>4.2:.07) _.11 3>4.5>3.2:.09',
    '0b': '=.9 hon .44>.66=2>.5:.12 _.09 .48>.72>.5:.1 _.12 .44>.66=2>.48:.13 _.09 .5>.74>.52:.1 & _.13 hon l.6 .52>.8=2>.56:.11 _.14 .5>.76>.54:.1 _.2 .54>.82>.56:.12',
    '0c': '=.75 his q1.6 e.22,.34 a46,.45 1.8>2.7=3>2.2:1.2 & his q5 e.3,.4 l.5 2.4>3.4=3>2.8:1.15',
    '0d': 'ree j20 a48,.3 1.15>1.35:.11 _.02 1.4>3.1:.17 _.05 2.2>1.7>2.3:.07*2/.09 _.05 1.3>1.5:.1 1.6>3.3=1>2.9:.22',
    '0e': 'flu 1.7>2.45=2>2.2:.12*5~1/.25!.7>1',
    '0f': '=.85 rat 1>.92:.055*10~2/.105!1>.75',
    '0g': 'ree a58,.5 3.1>4.1>3.3:.1*3/.145 _.05 a0,0 2.4>3.4>2.6:.06*4/.085 _.04 a62,.6 2.9>3.9=2>3.1:.24',
    '0h': '=.8 whi a23,.8 e.06,.12 5.6>5.35:.7 _.08 5.5>5.2:.5 & whi a23,.8 e.06,.12 l.3 6.5>6.2:.7 _.08 6.4>6:.5',
    '0i': 'flu 1.85>3:.11*7~1/.165!.8>1',
    '0j': 'coo .42>.46:.18 _.05 .47>.5=3>.47:.36!1.2 _.04 .45:.28 _.1 .44:.16!.8 _.05 .46>.42:.22!.8',
    '0k': 'hoo .69>.665=4:.2 _.16 .555>.54=4:.27 _.36 .69>.665=4:.2!.7 _.16 .555>.54=4:.27!.7',
    '0l': 'cro F620,1150,2300 .23>.27>.2:.24 _.15 .24>.28>.21:.23 _.15 .23>.26>.19:.3',
    '0m': 'whi [3.4>4.8:.038 _.014 4.3>3.2:.036 _.014 (5.1>4.4:.034 | 3.8>5:.04) _.02]*4~1 3>3.9:.05 _.02 ree a34,.9,2 3.2:.26 _.02 whi 4>5.4:.1',
    '0n': 'flu (1.85>2.1=3>2:.2 _.03 2.55>2.35=2:.15 _.02 1.7>1.85=2:.2 | 2.4>2.1=3:.2 _.02 1.75>2.3=2:.17 _.03 2.05>1.6=2:.19 | 1.6>1.9=2:.14 _.02 1.9>2.4=3>2.2:.24 _.02 2.7>2:.14) _.04 2.1>2.9>2.2:.15 _.04 whi l.3 5>5.8>4.6:.04*5~1/.055',
    '0o': 'flu e.04,.09 1.1>1.38=2>1:.32 _.1 1.05>1.28=2>.9:.38 _.16 l.8 1.1>1.36=2>1:.3 _.08 1.05>1.25=2>.9:.36',
    '0p': 'ter 3.5>3.1:.055*2/.095 _.06 2.9>3.5=2>2.1:.36 _.12 ter l.8 3.4>3:.055 _.05 2.9>3.4=2>2.1:.32',
    '0q': '=.85 qua .33>.4=2>.29:.2 _.04 .32>.38=2>.28:.17!.9 _.04 .31>.36>.27:.14*4~1/.17!.8>.4',
    '0r': 'tap 1.05:.05*17~2/.105>.058!.6>1',
    '0s': 'whi e.01,.03 2.4>3.15>2.6:.09*3/.15!.7>1 _.05 2.5>3.3=2>2.7:.13*4~1/.19!1>.6',
    '0t': 'whi 4.8>1.9=2>2.1:.42 _.04 tap 2.4:.02*6~2/.036!.5 _.03 flu 1.4>2.6>1.5:.05*4/.066 _.03 (ree 3.1>3.9>3.3:.15 | buz a80,.8 3.4>2.8:.18) _.03 whi 3.6>4.8:.08',
    '0u': 'tru .7>.83=4>.76:.42 _.1 .74>.86=4>.78:.5 _.08 .72>.84=3>.74:.4 & _.3 tru l.7 a31,.6 1>1.1=3>1.02:.3 _.2 1>1.12=3>1:.34',
    '0v': 'hoo .74>.83=4>.76:.42 _.32 .78>.76:.07 _.06 a13,.4 v6.5,18 .8>.84=5>.74:.72',
    '0w': '=.8 ree a37,.95,1.6 e.05,.08 1.72:.75 a30,.95,1.6 1.95:.4 a37,.95,1.6 1.7:.5',
    '0x': 'flu [2.6>2.4=2:.1 _.05 1.85>1.95=2:.16 _.13]*4!.7>1',
  };

  // A bird without a line of its own gets one worked out from its name, size and id. f is a likely pitch in kHz for its size
  const KIN = [
    [/\bowl|owlet/i, (k, p) => p([`hoo ${k(.42)}:.12*4~1/.24`, `hoo ${k(.4)}>${k(.44)}=3>${k(.4)}:.4 _.25 ${k(.42)}:.12 _.08 a11,.35 ${k(.42)}=4>${k(.38)}:.5`, `hoo ${k(.55)}>${k(.62)}=2>${k(.5)}:.2 _.2 ${k(.55)}>${k(.6)}=2>${k(.48)}:.3`])],
    [/dove|pigeon/i, (k, p) => p(['coo .5>.52=2:.16 _.05 .55>.58=3>.52:.34 _.06 .5:.26 _.12 .5:.2', 'coo .54>.6=2>.5:.24 _.07 .5:.14*2/.19 _.1 .5>.46:.3', 'coo a22,.6 .52>.56=2>.5:.5 _.12 .52>.55=2>.5:.5'])],
    [/goose|brant|swan/i, (k, p) => p(['hon .42>.6=2>.46:.17*4/.26!.8>1', 'hon .36>.5=3>.42:.3 _.14 .4>.56=3>.44:.36', 'hon .5>.66:.12*2/.16 _.12 .44>.62=2>.48:.2*2/.3'])],
    [/duck|teal|wigeon|pintail|shoveler|gadwall|pochard|scaup|merganser|smew/i, (k, p) => p(['qua .34>.4=2>.3:.18*4/.23!1>.6', 'whi 1.5>2.6=2>1.4:.34 _.1 qua l.5 .4>.34:.1*3/.15', 'qua .42>.36:.09*6/.14!.7>1'])],
    [/gull|kittiwake|skua|jaeger|albatross|petrel|shearwater|fulmar/i, (k, p) => p(['gul .8>1.15=3>.85:.34 _.1 .85>1.2=2>.9:.2*3/.26!1>.7', 'gul 1>1.3=2>.8:.4 _.1 1.05>1.3=2>.85:.4'])],
    [/tern|skimmer/i, (k, p) => p(['ter 3>3.5=2>2.3:.3 _.12 3.1>2.8:.06*4/.1', 'ter 2.6>3.2=2>2.2:.22*3/.32'])],
    [/crow|rook|raven|jackdaw|chough|nutcracker/i, (k, p) => p([`cro ${k(.5)}>${k(.58)}=2>${k(.46)}:.26*3/.4`, `cro a50,.3 ${k(.9)}>${k(.6)}:.14*4/.26`])],
    [/jay|magpie|shrike|treepie/i, (k, p) => p(['rat 1.2>1:.26*3/.36', 'rat 1.1:.06*8/.11 _.08 ree 2>2.8>1.9:.2'])],
    [/woodpecker|flicker|sapsucker|wryneck/i, (k, p) => p(['tap .95:.05*16~3/.05!1>.5', 'tap .8:.06*12~2/.075>.045!.8>.5 _.15 flu 2.2>2.7=2>2.1:.16', 'flu 2.3>2.8>2.1:.08*9~2/.12%-.3'])],
    [/eagle|buzzard|hawk|kite|vulture|condor|harrier/i, (k, p) => p(['gul 1.6>2.1=2>1.3:.6 _.15 l.7 1.5>1.9=2>1.3:.45', 'flu 2.1>2.7=1>1.7:.3 _.08 2.2>2.6:.07*4/.12', 'whi 2.5>3.1=1>2:.5 _.1 2.3>2.8=1>2:.4'])],
    [/falcon|kestrel|hobby|merlin|sparrowhawk|goshawk/i, (k, p) => p(['gul a110,.4 1.7>2.3=2>1.7:.07*9~1/.115', 'gul a90,.35 1.5>2=2>1.5:.1*7/.16'])],
    [/heron|egret|bittern|ibis|spoonbill|cormorant|shag|pelican|gannet|booby|stork|anhinga|flamingo/i, (k, p) => p(['cro .3>.26:.3 _.14 .32>.25:.26 _.1 .3>.24:.2', 'cro a34,.75 .36>.3:.5 _.1 .34>.28:.4'])],
    [/crane|bustard|limpkin|screamer/i, (k, p) => p(['tru .66>.8=3>.7:.4 _.1 .7>.84=3>.72:.5', 'tru a32,.6 .8>.95=3>.82:.3*3/.4'])],
    [/plover|sandpiper|curlew|godwit|snipe|shank|turnstone|oystercatcher|stilt|whimbrel|dunlin|knot|sanderling|avocet|pratincole|courser|dikkop|ruff|willet|rail|crake|jacana/i, (k, p) => p([`flu ${k(.9)}>${k(1.35)}=2>${k(1.15)}:.16*3/.25 _.05 ${k(1)}>${k(1.4)}:.07*5/.095`, `flu ${k(.7)}>${k(1)}=2:.3 _.05 ${k(.75)}>${k(1.15)}:.08*7/.1!1>.6`, `whi ${k(1.2)}>${k(1.4)}=2>${k(1.1)}:.08*6/.13%-.4`])],
    [/parrot|parakeet|macaw|cockatoo|lorikeet|lory|kea|kaka|budgerigar|conure|rosella/i, (k, p) => p([`ree a60,.5 ${k(1.1)}>${k(1.5)}>${k(1.1)}:.13*3/.2 _.05 a0,0 ${k(.9)}>${k(1.3)}:.07*4/.1`, `ree a75,.6 ${k(1.2)}>${k(1.5)}=2>${k(1)}:.36 _.1 ${k(1.2)}>${k(1.5)}=2>${k(1)}:.3`])],
    [/grouse|partridge|pheasant|quail|francolin|ptarmigan|turkey|fowl|capercaillie/i, (k, p) => p(['cro a26,.8 .7>.9>.6:.16*3/.24 _.08 .8>.95=2>.6:.36', 'flu 1.5>2:.08 _.1 1.4>1.6:.06 _.03 1.7>2.1:.12 _.2 1.5>2:.08 _.1 1.4>1.6:.06 _.03 1.7>2.1:.12'])],
    [/hummingbird|sunbird|hermit|woodstar|topaz|emerald/i, (k, p) => p(['=.8 whi 5.8>5:.03*9~2/.07 _.05 6>4.6>5.6:.07*3/.09', '=.8 whi 5>5.9:.025*6/.045 _.06 buz a120,.8 4.6>5.2:.18 _.05 whi 5.8>4.8:.04*4/.06'])],
    [/swift|martin|swallow/i, (k, p) => p(['whi a60,.4 4.6>5.4=2>4.4:.5 _.08 4.8>5.5=2>4.6:.4', 'ree 2.8>3.5>2.7:.06*4/.09 _.05 whi 3.4>4.4:.04*6/.055 _.04 ree a40,.8 3:.2'])],
    [/kingfisher|roller|kookaburra|bee-?eater|motmot/i, (k, p) => p(['flu a34,.6 2>2.4=2>2.1:.26*3/.36', 'ree 1.8>2.4>1.7:.08*9~1/.12!.6>1'])],
    [/toucan|hornbill|barbet|aracari/i, (k, p) => p(['cro a24,.4 .8>.95=2>.75:.24*4/.36', 'hoo .75:.07*9/.12'])],
    [/cuckoo|coucal|ani\b/i, (k, p) => p(['hoo .62>.56:.16*5~1/.24%-.7', 'flu 1.4>1.9:.13*4/.24%1'])],
  ];
  const card = id => { try { return typeof C !== 'undefined' && own(C, id) ? C[id] : null; } catch (_) { return null; } };
  function invent(id){
    const c = card(id) || {name: String(id), w: 30}, h = seeded(hash('song' + id)), f = Math.min(5.4, Math.max(.9, 5.3 * Math.pow(16 / Math.max(8, c.w || 30), .75)));
    const k = x => (f * x).toFixed(3), p = a => a[Math.floor(h() * a.length)];
    for (const [re, fn] of KIN) if (re.test(c.name)) return fn(k, p);
    const q = (a, b) => k(a + h() * (b - a)), bits = [      // a songbird: a little phrase of its own, always the same one
      () => `whi ${q(.9, 1.2)}>${q(.7, .95)}:.07*${3 + h() * 3 | 0}/.1%${(h() * 2 - 1).toFixed(1)}`, () => `flu ${q(.6, .8)}>${q(.75, .95)}=2>${q(.6, .8)}:.17`,
      () => `whi ${q(.7, .8)}>${q(.95, 1.15)}:.03*${8 + h() * 6 | 0}/.044!.6>1`, () => `buz a${60 + h() * 50 | 0},.8 ${q(.75, 1)}>${q(.7, .95)}:.2`,
      () => `whi ${q(.7, .8)}>${q(1, 1.2)}>${q(.7, .85)}:.09*2/.13`, () => `ree ${q(.6, .75)}>${q(.8, 1)}>${q(.6, .7)}:.08*2/.12`, () => `whi ${q(1.05, 1.2)}=2>${q(.9, 1)}:.14`];
    const n = 3 + (h() < .5 ? 1 : 0), out = []; let last = -1; while (out.length < n){ const i = Math.floor(h() * bits.length); if (i !== last) out.push(bits[last = i]()); }
    return out.join(' _.04 ');
  }

  // ---------- from a line of text to notes ----------
  const NOTE = /^([\d.=>]+):([\d.]+)(.*)$/, TAIL = /(\*|~|\/|%|!)(-?[\d.]+)(?:>(-?[\d.]+))?/g, trees = {};
  const tail = s => { const o = {}; s.replace(TAIL, (_, k, a, b) => { o[k] = [+a, b == null ? +a : +b]; }); return o; };
  function tree(line){                                       // the text as nested lists, kept once read
    if (trees[line]) return trees[line];
    const w = line.match(/[()\[\]|&]|[^\s()\[\]|&]+/g) || []; let i = 0;
    const seq = end => { const s = []; while (i < w.length && !end.includes(w[i])){ const x = w[i++];
      if (x === '['){ const g = seq(']'); i++; const more = i < w.length && w[i][0] === '*' ? tail(w[i++]) : {}; s.push({g, m: more}); }
      else if (x === '('){ const of = []; do of.push(seq('|)')); while (w[i++] === '|'); s.push({of}); }
      else s.push(x); } return s; };
    const parts = []; do parts.push(seq('&')); while (w[i++] === '&');
    return trees[line] = parts;
  }
  function read(line, rand){
    const notes = [], odd = []; let len = 0, soft = 1;
    const times = (m, d, one) => { const c = m['*'] || [1], v = m['~'] ? m['~'][0] : 0, n = Math.max(1, c[0] + Math.floor(rand() * (2 * v + 1)) - v), st = m['/'] || [d, d], lv = m['!'] || [1, 1], up = m['%'] ? m['%'][0] : 0;
      for (let i = 0; i < n; i++){ const x = n > 1 ? i / (n - 1) : 0; one(up * i, lv[0] + (lv[1] - lv[0]) * x, i === n - 1 ? 0 : st[0] + (st[1] - st[0]) * x); } };
    const run = (s, p) => { for (const x of s){
      if (x.of){ run(x.of[Math.floor(rand() * x.of.length)], p); continue; }
      if (x.g){ times(x.m, 0, (up, lv) => { const u = p.up, l = p.lv; p.up += up; p.lv *= lv; run(x.g, p); p.up = u; p.lv = l; }); continue; }
      if (own(VOX, x)){ p.V = Object.assign({l: 1}, VOX[x]); continue; }
      if (x[0] === '_'){ p.t += +x.slice(1); continue; }
      if (x[0] === '='){ soft = +x.slice(1); continue; }
      const n = NOTE.exec(x);
      if (n){ const d = +n[2], path = []; let at = 0;
        n[1].split('>').forEach((q, i) => { const [f, hold] = q.split('='), y = Math.log2(+f * 1000); if (i) at++; path.push([at, y]); if (hold) path.push([at += +hold, y]); });
        if (path.length < 2) path.push([1, path[0][1]]);
        const end = path[path.length - 1][0]; for (const q of path) q[0] /= end;
        times(tail(n[3]), d * 1.12, (up, lv, st) => { notes.push({t: p.t, d, y: path.map(q => [q[0], q[1] + (up + p.up) / 12]), g: lv * p.lv * p.V.l, V: p.V}); len = Math.max(len, p.t + d); p.t += st || d; });
        continue; }
      const m = /^([avjnqeFhl])([\d.,]+)$/.exec(x); if (!m){ odd.push(x); continue; }
      const a = m[2].split(',').map(Number), V = p.V = Object.assign({}, p.V);
      if (m[1] === 'a') V.am = a[0] ? a : null; else if (m[1] === 'v') V.fm = a; else if (m[1] === 'e'){ V.a = a[0]; V.r = a[1]; } else if (m[1] === 'F') V.F = a; else if (m[1] === 'h') V.h = a; else V[m[1]] = a[0];
    } };
    for (const s of tree(line)) run(s, {t: 0, V: Object.assign({l: 1}, VOX.whi), up: 0, lv: 1});
    return {notes, len, soft, odd};
  }
  // Into the habitat's key. First the whole song moves by up to two and a half semitones to where it fits best, which keeps its own
  // intervals; then each note goes the little way that is left. A note counts as the pitch it spends its time around.
  const centre = y => { const a = []; for (let i = 0; i <= 16; i++){ const x = i / 16; let k = 0; while (k < y.length - 2 && y[k + 1][0] < x) k++; const [p, q] = [y[k], y[k + 1]]; a.push(p[1] + (q[1] - p[1]) * Math.min(1, (x - p[0]) / Math.max(1e-6, q[0] - p[0]))); } return a.sort((p, q) => p - q)[8]; };
  const off = (s, set) => { let b = 99; for (const k of set) for (const o of [-12, 0, 12]){ const d = k + o - s; if (Math.abs(d) < Math.abs(b)) b = d; } return b; };
  const deg = y => (((y * 12 - D0) % 12) + 12) % 12;
  function tune(notes, set){
    const L = notes.filter(n => !n.V.tap && !n.V.only); if (!L.length) return;
    let best = 0, low = 1e9; for (const n of L){ n.c = centre(n.y); }
    for (let s = -25; s <= 25; s++){ let e = 0, w = 0; for (const n of L){ const d = off(deg(n.c + s / 120), set), g = n.d * n.g; e += g * d * d; w += g; } e = e / w + .015 * s * s / 100; if (e < low){ low = e; best = s / 120; } }
    for (const n of L){ const d = best + off(deg(n.c + best), set) / 12; n.c += d; for (const p of n.y) p[1] += d; }
  }
  // one performance: the same song, a little different each time
  function plan(id, b, seed){
    const h = seeded(hash(id + '/' + seed)), s = read(own(SONG, id) ? SONG[id] : invent(id), h), k = .97 + h() * .06;
    for (const n of s.notes){ n.t *= k; n.d *= k; n.g *= .92 + h() * .16; const w = .93 + h() * .14, m = centre(n.y); for (const p of n.y) p[1] = m + (p[1] - m) * w; }
    tune(s.notes, (PLACE[b] || VALLEY).set); s.len *= k; s.id = id; s.seed = seed; return s;
  }

  // ---------- from notes to sound ----------
  const T2 = 2048, tabs = {};
  function table(V, f, r){                                   // one turn of the voice, with no harmonic too high for the sample rate
    const top = Math.max(1, Math.floor(r * .45 / f)), n = Math.min(top, V.saw ? V.saw[1] : V.h.length), key = (V.saw ? 's' + V.saw[0] : V.h.join()) + '|' + n; if (tabs[key]) return tabs[key];
    const a = new Float32Array(T2 + 1); for (let k = 1; k <= n; k++){ const g = V.saw ? Math.pow(k, -V.saw[0]) : V.h[k - 1]; for (let i = 0; i <= T2; i++) a[i] += g * Math.sin(2 * Math.PI * k * i / T2); }
    let e = 0; for (const x of a) e += x * x; e = Math.sqrt(T2 / 2 / e); for (let i = 0; i <= T2; i++) a[i] *= e; return tabs[key] = a;
  }
  function sing(o, n, r, rand){
    const V = n.V, i0 = Math.floor(n.t * r); let z = Math.floor(rand() * 2147483647) | 1;
    if (V.tap){                                              // struck: three partials dying away, and the knock itself
      const f = Math.pow(2, n.y[0][1]) * (.985 + rand() * .03), N = Math.min(o.length - i0, Math.floor((n.d * 1.05 + .004) * r)), K = [[1, 1, 1], [2.32, .5, .6], [4.1, .22, .35]].filter(x => f * x[0] < r * .45).map(([k, g, d]) => [2 * Math.PI * f * k / r, g, Math.exp(-6.2 / (n.d * d * r))]);
      let e = 1, lp = 0; const ec = Math.exp(-1 / (.0011 * r)), fade = .003 * r; for (let i = 0; i < N; i++){ z = Math.imul(z, 1664525) + 1013904223 | 0; e *= ec; lp += (z / 2147483648 - lp) * .5; let s = lp * e * 1.3; for (const k of K){ s += Math.sin(k[0] * i) * k[1]; k[1] *= k[2]; } o[i0 + i] += s * n.g * Math.min(1, i / (.0007 * r), (N - 1 - i) / fade); }
      return;
    }
    const N = Math.min(o.length - i0, Math.max(32, Math.floor(n.d * r))), Y = n.y, top = Math.pow(2, Math.max(...Y.map(p => p[1]))), tab = V.only ? null : table(V, top, r);
    const A = Math.min(V.a, n.d * .42) * r, R = Math.min(V.r, n.d * .5) * r, B = 16, br = V.n || 0, F = V.F ? V.F.map(f => { const g = Math.tan(Math.PI * Math.min(f, r * .45) / r), k = 1 / 4.5, a = 1 / (1 + g * (g + k)); return [g, k, a, 0, 0]; }) : null, share = F ? [1, .75, .45, .3] : null;
    let belly = V.am ? .15 : n.d < .3 ? .45 : .25, ph = rand(), inc = 0, g = 0, k = 0, jt = 0, jv = 0, jc = 0, wob = 0, b1 = 0, b2 = 0, bg = 0, ba = 0; const bk = 1 / (V.q || 2.5), aph = V.am ? rand() * .04 : 0;
    for (let i = 0; i < N; i += B){
      const m = Math.min(B, N - i), e = i + m, x = e / N, t = e / r; while (k < Y.length - 2 && Y[k + 1][0] < x) k++;
      let u = Math.min(1, (x - Y[k][0]) / Math.max(1e-6, Y[k + 1][0] - Y[k][0])); if (Y.length > 2) u += (u * u * (3 - 2 * u) - u) * .75;      // bends, not corners
      let y = Y[k][1] + (Y[k + 1][1] - Y[k][1]) * u;
      if (V.fm) y += V.fm[1] / 1200 * Math.sin(2 * Math.PI * V.fm[0] * t);
      if (V.j){ if (--jc <= 0){ jt = (rand() * 2 - 1) * V.j / 1200; jc = 8 + rand() * 14; } jv += (jt - jv) * .16; y += jv; }
      const f = Math.pow(2, y), to = f / r; if (!i) inc = to;
      let G = n.g * (1 - belly * (2 * x - 1) * (2 * x - 1)); if (e < A){ const s = Math.sin(e / A * Math.PI / 2); G *= s * s; } if (N - e < R){ const s = Math.sin(Math.max(0, N - e) / R * Math.PI / 2); G *= s * s; }
      if (V.am){ const u = .5 - .5 * Math.cos(2 * Math.PI * (V.am[0] * t + aph)); G *= 1 - V.am[1] + V.am[1] * (V.am[2] ? Math.pow(u, V.am[2]) : u); }
      if (br && V.j > 30){ wob += ((rand() - .5) * .7 - wob) * .2; G *= 1 + wob; }
      if (br){ bg = Math.tan(Math.PI * Math.min(f, r * .4) / r); ba = 1 / (1 + bg * (bg + bk)); }
      const di = (to - inc) / m, dg = (G - g) / m;
      for (let j = i0 + i, z1 = j + m; j < z1; j++){
        inc += di; g += dg; let s = 0;
        if (tab){ ph += inc; if (ph >= 1) ph -= 1; const q = ph * T2, u = q | 0; s = tab[u] + (tab[u + 1] - tab[u]) * (q - u); }
        if (br){ z = Math.imul(z, 1664525) + 1013904223 | 0; const v3 = z / 1431655765 - b2, v1 = ba * (b1 + bg * v3), v2 = b2 + bg * v1; b1 = 2 * v1 - b1; b2 = 2 * v2 - b2; s += v1 * bk * br * 2.6; }
        if (F){ let w = s * .12; for (let h = 0; h < F.length; h++){ const q = F[h], v3 = s - q[4], v1 = q[2] * (q[3] + q[0] * v3), v2 = q[4] + q[0] * v1; q[3] = 2 * v1 - q[3]; q[4] = 2 * v2 - q[4]; w += v1 * q[1] * share[h] * 1.6; } s = w; }
        o[j] += s * g;
      }
    }
  }
  // how loud it seems: the loudest eighth of a second, through a filter like an ear beside a phone speaker (little below 300 Hz, most around 3 kHz)
  function seems(a, r){
    const h = 1 / (1 + 2 * Math.PI * 380 / r), g = Math.tan(Math.PI * 3300 / r), k = 1 / .7, d = 1 / (1 + g * (g + k)), w = Math.floor(.125 * r), step = Math.floor(w / 5), E = [0]; let x0 = 0, y = 0, m0 = 0, z = 0, p = 0, q = 0, e = 0;
    for (let i = 0; i < a.length; i++){ y = h * (y + a[i] - x0); x0 = a[i]; z = h * (z + y - m0); m0 = y; const v3 = z - q, v1 = d * (p + g * v3), v2 = q + g * v1; p = 2 * v1 - p; q = 2 * v2 - q; const s = z + v1 * k * .7; e += s * s; if (i % step === step - 1) E.push(e); }
    E.push(e); let top = 0; for (let i = 0; i < E.length; i++) top = Math.max(top, E[Math.min(E.length - 1, i + 5)] - E[i]); return Math.sqrt(top / w);
  }
  const LOUD = .2, TOP = .75;                                // every song seems this loud; no buffer goes higher than TOP
  function bake(p, r){
    const a = new Float32Array(Math.ceil((p.len + .06) * r)), h = seeded(hash(p.id + p.seed + 'b')); for (const n of p.notes) sing(a, n, r, h);
    let pk = 0; for (const x of a) pk = Math.max(pk, Math.abs(x)); const g = pk ? Math.min(LOUD * p.soft / Math.max(1e-6, seems(a, r)), TOP / pk) : 0; for (let i = 0; i < a.length; i++) a[i] *= g; return a;
  }

  // ---------- one kit per context: buses, limiter, reverb ----------
  const WAVES = {                                            // harmonic levels, first is the fundamental
    soft: [1, .3, .16, .07, .04],
    reed: [1, .42, .3, .12, .1, .05, .03],
    bass: [1, .72, .44, .28, .15, .08, .04],                 // the upper ones are what a phone can play
  };
  const shared = {};                                         // noise and reverb, made once per sample rate, the same every time
  function buffers(c){
    const r = c.sampleRate; if (shared[r]) return shared[r];
    const mk = (s, ch) => c.createBuffer(ch, Math.floor(s * r), r), rand = seeded(11);
    const noise = mk(2.3, 1), w = noise.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = rand() * 2 - 1;
    const air = mk(5.3, 2); for (let ch = 0; ch < 2; ch++){ const d = air.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1; }
    const ir = mk(1.7, 2);                                   // a wooded valley: a few far answers, a tail that darkens
    for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch), n = d.length; let y = 0;
      for (let i = 0; i < n; i++){ const t = i / n; y += (.5 * Math.pow(1 - t, 3) + .06) * (rand() * 2 - 1 - y); d[i] = y * Math.exp(-4.6 * t) * Math.min(1, i / (.03 * r)) * (1 - t); }
      for (const [at, g] of [[.023, .16], [.041, -.13], [.067, .1], [.103, -.07]]) d[Math.floor((at + ch * .0043) * r)] += g; }
    return shared[r] = {noise, ir, air};
  }
  let guard = null;
  function guardCurve(){                                     // the last stop: straight up to 0.6, then bends, never past 0.9
    if (guard) return guard; const n = 2049; guard = new Float32Array(n);
    for (let i = 0; i < n; i++){ const x = (i / (n - 1) * 2 - 1) * 2, v = Math.abs(x); guard[i] = Math.sign(x) * (v < .6 ? v : .6 + .3 * Math.tanh((v - .6) / .3)); }
    return guard;
  }
  const MAKEUP = .78;                                        // undoes the gain a compressor adds by itself (measured by the test)
  function kit(c, raw){
    const g = v => { const n = c.createGain(); n.gain.value = v; return n; }, bq = (type, f) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = .7; return n; };
    const K = {c, b: buffers(c), waves: {}, fx: g(1), song: g(1), mus: g(1), musWet: g(1), air: g(1), verb: g(1), ret: g(1), master: g(1), off: false, until: 0, rooms: []}, wetCut = bq('highpass', 260), low = bq('highpass', 45), conv = c.createConvolver();
    conv.buffer = K.b.ir; K.musWet.connect(K.verb); K.verb.connect(wetCut); wetCut.connect(conv); conv.connect(K.ret); for (const n of [K.ret, K.fx, K.song, K.mus, K.air]) n.connect(K.master); K.master.connect(low);
    for (const P of [...PLACE, VALLEY]){ const [f, send, at, back] = P.room, into = bq('lowpass', f), w = g(send), e = g(back), d = c.createDelay(.5); d.delayTime.value = at; into.connect(w); w.connect(K.verb); into.connect(d); d.connect(e); e.connect(K.song); d.connect(w); K.rooms.push(into); }
    if (raw){ low.connect(c.destination); return K; }
    const comp = c.createDynamicsCompressor(), P = {threshold: -6, knee: 6, ratio: 12, attack: .003, release: .18}; for (const k in P) comp[k].value = P[k];
    const pre = g(.5 * MAKEUP), clip = c.createWaveShaper(); clip.curve = guardCurve();
    low.connect(comp); comp.connect(pre); pre.connect(clip); clip.connect(c.destination);
    return K;
  }
  function duck(K, from, until, to){                         // the music steps back, the air a little, until nobody is singing
    K.until = Math.max(K.until, until);
    for (const [p, v] of [[K.mus.gain, to], [K.musWet.gain, to], [K.air.gain, .4 + .6 * to]]){ p.cancelScheduledValues(from); p.setTargetAtTime(v, from, .09); p.setTargetAtTime(1, K.until, .9); }
  }

  // ---------- voices ----------
  let V = null;                                              // the voice being built (a recipe runs start to finish in one go)
  function voice(K, t, o){
    const c = K.c, out = c.createGain(), v = {K, c, t, out, n: [out], src: [], left: 0, name: o.name || '', home: o.home, dead: false}; let last = out;
    out.gain.value = o.gain == null ? 1 : o.gain;
    if (o.pan && c.createStereoPanner){ last = c.createStereoPanner(); last.pan.value = o.pan; out.connect(last); v.n.push(last); }
    last.connect(o.to || K.fx);
    if (o.wet){ const w = c.createGain(); w.gain.value = o.wet; last.connect(w); w.connect(o.wetTo || K.verb); v.n.push(w); }
    if (v.home) v.home.add(v);
    return v;
  }
  function free(v){
    if (v.dead) return; v.dead = true; if (v.home) v.home.delete(v);
    for (const s of v.src){ s.onended = null; try { s.stop(); } catch (_) {} }
    for (const n of v.n) try { n.disconnect(); } catch (_) {}
    v.n = v.src = [];
  }
  function glide(p, to, t, tau){ const v = p.value; p.cancelScheduledValues(0); p.setValueAtTime(v, t); p.setTargetAtTime(to, t, tau); }   // from wherever it is now, so no jump
  function cutoff(v, tau){                                   // out in a few milliseconds, then taken apart
    tau = tau || .004; try { glide(v.out.gain, 0, v.c.currentTime, tau); } catch (_) {}
    if (v.home) v.home.delete(v); setTimeout(() => free(v), tau * 10000);
  }
  function build(v, fn, a){ V = v; try { fn(a); } finally { V = null; } if (!v.left) free(v); return v; }
  const keep = n => { V.n.push(n); return n; };
  function start(s, t, end, at){
    const v = V; v.src.push(s); v.n.push(s); v.left++;
    s.onended = () => { if (--v.left <= 0) free(v); };
    at == null ? s.start(t) : s.start(t, at); s.stop(end);
  }
  function path(p, s, t){                                    // a value, or [from, to, seconds, to, seconds…] on exponential ramps
    const one = typeof s === 'number'; p.value = one ? s : s[0];      // set now as well: browsers read the old value for the first few samples
    p.setValueAtTime(p.value, t); if (!one) for (let i = 1; i < s.length; i += 2){ t += s[i + 1]; p.exponentialRampToValueAtTime(s[i], t); }
  }
  // filters (lp, hp, bp, with q) > beat (am: [Hz path, depth]) > envelope (a rise, h hold, d fall, g level) > pan (p)
  function chain(o, t){
    const c = V.c, a = o.a == null ? .002 : o.a, h = o.h || 0, d = o.d == null ? .1 : o.d, pk = o.g == null ? .3 : o.g, G = keep(c.createGain()), g = G.gain, end = t + a + h + d + .01;
    let head = G, last = G;
    g.value = 0; g.setValueAtTime(0, t); g.linearRampToValueAtTime(pk, t + a);      // 0 from the outset: a new gain is 1, and one sample of that is a click
    if (h) g.setValueAtTime(pk, t + a + h);
    g.exponentialRampToValueAtTime(pk * .001, t + a + h + d); g.linearRampToValueAtTime(0, end - .004);
    if (o.am){ const m = keep(c.createGain()), l = c.createOscillator(), x = keep(c.createGain()); m.gain.value = 1 - o.am[1] / 2; x.gain.value = o.am[1] / 2;
      path(l.frequency, o.am[0], t); l.connect(x); x.connect(m.gain); start(l, t, end); m.connect(head); head = m; }
    for (const [k, type] of [['bp', 'bandpass'], ['hp', 'highpass'], ['lp', 'lowpass']]) if (o[k]){ const f = keep(c.createBiquadFilter()); f.type = type; f.Q.value = o.q == null ? .8 : o.q; path(f.frequency, o[k], t); f.connect(head); head = f; }
    if (o.p && c.createStereoPanner){ last = keep(c.createStereoPanner()); last.pan.value = o.p; G.connect(last); }
    last.connect(V.out);
    return {head, end};
  }
  function T(o){                                             // tone: w wave, f pitch path, two: a pair ± cents apart, vib: [Hz, cents]
    const c = V.c, t = V.t + (o.t || 0), {head, end} = chain(o, t), w = o.w || 'sine';
    for (const ct of o.two ? [-o.two, o.two] : [0]){
      const s = c.createOscillator(), H = WAVES[w];
      if (H) s.setPeriodicWave(V.K.waves[w] = V.K.waves[w] || c.createPeriodicWave(new Float32Array(H.length + 1), new Float32Array([0, ...H]))); else s.type = w;
      path(s.frequency, o.f, t); if (ct) s.detune.value = ct;
      if (o.vib){ const l = c.createOscillator(), x = keep(c.createGain()); l.frequency.value = o.vib[0]; x.gain.value = o.vib[1]; l.connect(x); x.connect(s.detune); start(l, t, end); }
      s.connect(head); start(s, t, end);
    }
  }
  function N(o){                                             // noise
    const s = V.c.createBufferSource(), t = V.t + (o.t || 0), {head, end} = chain(o, t);
    s.buffer = V.K.b.noise; s.loop = true; s.connect(head); start(s, t, end, rnd(0, 2));
  }

  // ---------- small instruments (t, then pitch, then level) ----------
  const wood = (t, f, g, d) => { f *= rnd(.98, 1.02); [[1, 1, 1], [2.71, .42, .5], [4.9, .16, .3]].forEach(([r, k, e]) => T({t, f: f * r, a: .001, d: d * e, g: g * k})); N({t, a: .001, d: .012, g: g * .5, bp: 1500, q: .7}); };
  const seed = (t, k, g) => { k *= rnd(.94, 1.06); T({t, f: 2100 * k, a: .001, d: .024, g: g * .4}); T({t, f: 3250 * k, a: .001, d: .013, g: g * .2}); N({t, a: .001, d: .008, g: g * .5, bp: 3400 * k, q: 1}); };      // a dry seed against wood
  const bowl = (t, m, g, d) => { const f = hz(m); T({t, w: 'soft', f: [f * 1.03, f, .03], a: .002, d, g, lp: 1500}); T({t, f: f * 2.74, a: .001, d: d * .35, g: g * .22}); };                                    // a turned wooden bowl
  const egg = (t, m, g, up) => { const f = hz(m); T({t, f: up ? [f * .72, f, .035] : [f, f * .7, .07], a: .004, h: .015, d: .13, g}); T({t, f: f * 2.02, a: .003, d: .05, g: g * .2}); };                              // smooth, round, hollow
  const leaf = (t, d, g, f) => { const n = 4 + Math.floor(d * 16); for (let i = 0; i < n; i++){ const x = i / n; N({t: t + d * x + rnd(0, .02), a: .003, d: rnd(.012, .035), g: g * rnd(.3, 1) * Math.sin(Math.PI * (x * .85 + .12)), bp: (f || 3800) * rnd(.75, 1.35), q: 1.1}); } };
  const swish = (t, a, h, d, g, f, o) => N(Object.assign({t, a, h, d, g, bp: f, q: .7}, o));
  const flutter = (t, d, g, rate, o) => { N(Object.assign({t, a: d * .2, h: d * .35, d: d * .45, g, bp: 620, q: .6, am: [rate, .96]}, o)); N(Object.assign({t, a: d * .2, h: d * .3, d: d * .4, g: g * .32, bp: 2300, q: .7, am: [rate, .96]}, o)); };      // wing beats
  const tine = (t, m, g, d, p) => { const f = hz(m); T({t, f, a: .002, d, g, p}); T({t, f: f * 2.005, a: .002, d: d * .45, g: g * .16, p}); T({t, f: f * 5.4, a: .001, d: .05, g: g * .08, p}); };      // a plucked wooden-box tine
  const glow = (t, m, g, a, h, d, o) => T(Object.assign({t, w: 'soft', two: 5, f: hz(m), a, h, d, g, lp: 1700}, o));
  const drop = (t, f, g) => T({t, f: [f, f * 1.12, .015, f * 2.3, .055], a: .004, h: .02, d: .06, g});      // a bubble closes: the pitch runs up
  const peep = (t, f, g, p) => T({t, f: [f, f * 1.2, .025, f * .9, .03], a: .006, h: .02, d: .035, g, p});

  // ---------- the effects ----------
  // [level, reverb send]
  const LV = {
    tap: [0.944, 0], no: [1.38, .03], turn: [0.705, .22], join: [0.615, .2], food: [1.18, .06], pay: [1.67, .05], egg: [0.685, .1], unlay: [0.657, .08], draw: [0.806, .04], store: [1.51, .05], flock: [2.38, .16], hunt: [1.15, .14], miss: [1.43, .14],
    invite: [0.671, .22], move: [1.91, .1], brew: [0.536, .16], roll: [0.793, .08], goal: [0.612, .28], season: [0.74, .34], over: [0.642, .34], page: [0.823, .03],
  };
  const BIG = {season: 3, over: 4.6, goal: 1.3};             // the music steps back for these (seconds)
  const FX = {
    tap(){ wood(0, 640, .4, .04); seed(.001, .8, .16); },
    no(){ wood(0, 370, .4, .07); wood(.125, 294, .4, .09); leaf(.02, .08, .1, 2400); },
    // your turn: a drop on a leaf, two notes, the light comes up
    turn(){ drop(0, 520, .12); tine(.03, 69, .42, .6, -.15); tine(.18, 74, .5, 1, .15); glow(.16, 62, .12, .05, .12, .6); glow(.16, 69, .07, .05, .12, .6); },
    // somebody lands beside you
    join(){ flutter(0, .34, .34, [21, 11, .3]); wood(.3, 230, .5, .08); wood(.44, 260, .4, .08); [69, 74, 76].forEach((m, i) => tine(.38 + i * .1, m, .32 + i * .06, .6 + i * .25, (i - 1) * .3)); glow(.4, 62, .11, .08, .2, .6); },
    food(){ let t = 0; for (let i = 0; i < 3; i++){ seed(t, .95 + i * .1, .5 - i * .06); bowl(t + .002, 62 + [0, 7, 12][i], .3 - i * .04, .16); t += rnd(.055, .085); } },
    pay(){ leaf(0, .16, .3, 3000); for (let i = 0; i < 3; i++) seed(.03 + i * .06, 1.15 - i * .16, .4); bowl(.17, 57, .3, .16); },
    egg(){ egg(0, 74, .5, true); egg(.012, 62, .2, true); leaf(.05, .16, .16, 2900); },
    unlay(){ leaf(0, .1, .18, 2900); egg(.05, 71, .42, false); },
    draw(){ swish(0, .05, .02, .12, .5, [1500, 3400, .12]); leaf(.02, .12, .2, 4200); wood(.13, 480, .13, .04); },
    // pushed into the bark: a tick, a dull knock, a crumb falls
    store(){ seed(0, .85, .42); wood(.05, 440, .4, .07); T({t: .05, f: [260, 180, .05], a: .003, d: .08, g: .16}); seed(.17, 1.3, .1); seed(.23, 1.1, .07); },
    // a small flock goes over from left to right
    flock(){ for (let i = 0; i < 4; i++) flutter(i * .11, .42, .26, [rnd(15, 19), rnd(20, 24), .4], {p: -.6 + i * .4}); for (let i = 0; i < 6; i++) peep(.08 + i * .1 + rnd(0, .04), [2637, 3520, 2349][i % 3] * rnd(.995, 1.005), .07, -.6 + i * .24); swish(.05, .3, .1, .4, .14, [500, 1100, .4, 600, .4]); },
    hunt(){ swish(0, .24, .02, .1, 1.3, [2600, 620, .28], {q: 1.4, p: -.2}); T({t: .27, f: [230, 110, .08], a: .004, d: .14, g: .34}); wood(.27, 330, .3, .08); leaf(.29, .26, .3, 3000); flutter(.34, .26, .3, [13, 9, .2]); tine(.31, 62, .2, .7); tine(.31, 69, .18, .7); },
    miss(){ swish(0, .22, .02, .36, .6, [1900, 620, .24, 1500, .3], {q: 1.4, p: .3}); leaf(.3, .24, .22, 3600); T({t: .34, w: 'soft', f: [hz(69), hz(64), .24], a: .03, h: .06, d: .3, g: .12, lp: 1200}); },
    // a new bird: wings slow down, a branch takes the weight, the row lights up
    invite(){ flutter(0, .46, .42, [25, 10, .4], {p: -.2}); swish(0, .2, .02, .26, .2, [1500, 600, .4]); wood(.4, 250, .52, .1); T({t: .4, f: [96, 128, .07, 104, .07, 117, .08], a: .004, d: .24, g: .3}); leaf(.42, .28, .24, 3600);
      [62, 69, 74, 76, 81].forEach((m, i) => tine(.42 + i * .075, m, .3 + (i === 4 ? .06 : 0), .8 + i * .12, (i - 2) * .2)); glow(.46, 57, .1, .08, .25, .9); glow(.46, 62, .1, .08, .25, .9); glow(.5, 64, .06, .1, .25, .9); },
    move(){ wood(0, 470, .2, .05); flutter(.02, .3, .6, [19, 13, .25], {p: .1}); wood(.31, 415, .3, .07); leaf(.31, .12, .16, 3500); },
    // honey: slow bubbles, a sleepy hum, a warm last drop
    brew(){ for (let i = 0; i < 5; i++) drop(i * .12 + rnd(0, .04), 210 + i * 26 + rnd(-12, 12), .36 - i * .03); T({t: 0, w: 'reed', two: 9, f: [138, 147, .3, 143, .4], a: .16, h: .3, d: .35, g: .13, lp: 900, am: [23, .5]}); swish(.05, .25, .15, .4, .2, 420); glow(.55, 62, .14, .08, .15, .7); tine(.62, 74, .36, .9); tine(.74, 81, .2, .9); },
    // dice of nutwood on a flat stone
    roll(){ let t = 0; for (let i = 0; i < 13; i++){ const g = .5 * (1 - i * .05); wood(t, rnd(430, 760), g, .045); N({t, a: .001, d: .02, g: g * .4, bp: rnd(1700, 2500), q: 2.5}); t += i < 5 ? rnd(.02, .045) : .04 + i * .007 + rnd(0, .025); } swish(0, .06, .15, .35, .1, [1700, 800, .5]); },
    goal(){ [69, 74, 76, 81].forEach((m, i) => tine(i * .11, m, .4 + i * .03, .9 + i * .2, (i - 1.5) * .25)); [50, 57, 64, 69].forEach((m, i) => glow(.08 + i * .03, m, .11, .1, .4, .9, {p: (i - 1.5) * .3})); leaf(.3, .4, .1, 4600); },
    // the light moves round: a gust comes over the ridge, leaves turn, two chords
    season(){ leaf(0, .3, .1, 3400); swish(0, 1, .2, 1.6, .5, [320, 950, 1, 380, 1.6], {p: -.3}); swish(.25, .9, .1, 1.5, .18, [1600, 3400, .9, 1800, 1.4], {p: .35}); leaf(.7, 1.1, .16, 3900);
      const ch = (t, L, h, d) => L.forEach((m, i) => glow(t + i * .05, m, .12, .3, h, d, {p: (i - 1.5) * .28})); ch(0, [55, 62, 64, 69], .7, .9); ch(1.25, [50, 57, 64, 69], .7, 1.4); T({t: 1.25, w: 'bass', f: hz(50), a: .02, h: .4, d: 1.4, g: .16, lp: 700});
      [[.3, 76], [.62, 74], [.95, 69], [1.3, 74], [1.48, 76], [1.7, 81]].forEach(([t, m], i) => tine(t, m, .32, 1, i % 2 ? .3 : -.3)); drop(2.1, 520, .1); },
    // the last evening: three slow chords, an open fifth to rest on, and a few birds far off
    over(){ const ch = (t, L, h, d, g) => L.forEach((m, i) => glow(t + i * .035, m, g, .16, h, d, {p: (i - 1.5) * .28})); ch(0, [55, 62, 64, 71], .6, .8, .13); ch(1.05, [57, 62, 64, 69], .6, .8, .13); ch(2.1, [50, 57, 62, 66, 69], 1.2, 2.2, .13);
      T({w: 'bass', f: hz(43), a: .02, h: .5, d: .8, g: .2, lp: 700}); T({t: 1.05, w: 'bass', f: hz(45), a: .02, h: .5, d: .8, g: .2, lp: 700}); T({t: 2.1, w: 'bass', f: hz(50), a: .02, h: .8, d: 2, g: .22, lp: 800});
      [[0, 71], [.35, 74], [.7, 76], [1.05, 81], [1.58, 76], [2.1, 78], [2.1, 74]].forEach(([t, m]) => tine(t, m, .38, 1.2)); [81, 86, 88, 93].forEach((m, i) => tine(2.5 + i * .16, m, .2 - i * .03, 1.4, i % 2 ? .4 : -.4));
      [[2.7, 3520, -.6], [2.82, 3951, -.6], [2.94, 3520, -.6], [3.3, 2637, .6], [3.46, 2349, .6], [3.9, 4699, .1], [4, 4699, .1], [4.1, 3951, .1]].forEach(([t, f, p]) => peep(t, f, .06, p)); leaf(2.3, 1, .07, 4000); },
    page(){ swish(0, .04, .03, .13, .42, [1100, 2600, .13]); leaf(.03, .13, .22, 4400); },
  };
  const names = Object.keys(LV);

  // ---------- the birds, live and in tests ----------
  const SONG_LV = .92, FAR = .2, VARY = 3, KEEP = 40;        // level; how loud the answering birds are; how many performances of each; buffers kept
  const takes = new Map(), turn = {};                        // songs already made, oldest first
  function take(id, b, seed){                                // one performance; its length is known before a sound is made
    const k = id + '/' + b + '/' + seed; let p = takes.get(k); if (p) takes.delete(k); else p = plan(id, b, seed);
    takes.set(k, p); if (takes.size > KEEP) takes.delete(takes.keys().next().value); return p;
  }
  function sound(c, p){ const r = c.sampleRate; if (p.buf && p.buf.sampleRate === r) return p.buf; const a = bake(p, r), b = c.createBuffer(1, a.length, r); b.getChannelData(0).set(a); return p.buf = b; }
  // sings p at time t. far: from the back of the wood, mostly echo
  function perch(K, t, p, b, o, home){
    const far = o.far, v = voice(K, t, {name: p.id, home, gain: SONG_LV * o.v * (far ? FAR : 1), pan: o.pan, to: K.song, wet: far ? 2.2 : 1, wetTo: K.rooms[b == null ? 3 : b]});
    build(v, () => { const s = K.c.createBufferSource(), k = Math.pow(2, rnd(-5, 5) / 1200); s.buffer = sound(K.c, p); s.playbackRate.value = k; let to = V.out; if (far){ to = keep(K.c.createBiquadFilter()); to.type = 'lowpass'; to.frequency.value = 3600; to.connect(V.out); } s.connect(to); start(s, t, t + p.buf.duration / k + .01); });
  }
  const bed = (id, b, now) => { if (b === 0 || b === 1 || b === 2) return b; if (now != null) return now; const c = card(id), i = c && c.beds ? 'cms'.indexOf(c.beds[0]) : -1; return i < 0 ? 1 : i; };
  // a row: each bird starts while the last is finishing, then everyone once more, softly. Returns [start, bird, performance, how] for each
  function row(ids, b, gap, pick){
    const L = [], n = ids.length; let t = 0, end = 0;
    ids.forEach((id, i) => { const p = pick(id); L.push([t, p, {pan: n > 1 ? -.55 + 1.1 * i / (n - 1) : 0}]); end = Math.max(end, t + p.len); if (i < n - 1) t += gap || Math.min(1.05, Math.max(.45, p.len * .62)); });
    if (n > 1) ids.forEach((id, i) => { const p = pick(id), at = end - .25 + i * .13 + rnd(0, .08); L.push([at, p, {far: true, pan: n > 1 ? .5 - i / (n - 1) : 0}]); });
    return {L, len: Math.max(...L.map(x => x[0] + x[1].len), 0), lead: end};
  }

  // ---------- the music ----------
  // Never written out: it grows bar by bar out of a few chords and one small shape of notes per page of eight bars, from a seed, so
  // it goes on without coming round again. It stays below 1 kHz or so, which leaves the birds the whole space above.
  // chords: [bass, four notes above it]. The first is home
  const CH = [
    [[50, 57, 61, 64, 66], [43, 59, 62, 66, 69], [47, 57, 61, 62, 66], [42, 57, 61, 64, 71], [52, 57, 59, 62, 66], [49, 57, 59, 64, 69]],
    [[50, 57, 59, 62, 66], [43, 59, 62, 64, 67], [45, 57, 62, 64, 69], [47, 57, 62, 66, 69], [42, 57, 62, 64, 69], [43, 57, 59, 62, 66]],
    [[50, 57, 60, 64, 67], [48, 57, 62, 64, 67], [45, 55, 60, 64, 69], [43, 57, 62, 67, 69], [41, 57, 60, 64, 67], [50, 57, 60, 65, 67]],
    [[50, 57, 64, 66, 69], [43, 57, 59, 62, 69], [45, 57, 62, 64, 71], [47, 57, 62, 64, 66], [52, 57, 59, 62, 69]],
  ];
  // shapes: [eighth, steps up the five-note scale, eighths held]
  const SHAPE = [
    [[0, 0, 3], [3, 2, 2], [5, 1, 3]], [[0, 3, 2], [2, 1, 2], [4, 2, 4]], [[1, 0, 2], [3, 1, 1], [4, 3, 4]], [[0, 2, 4], [4, 0, 1], [5, 1, 3]],
    [[2, 0, 1], [3, 1, 1], [4, 2, 1], [5, 4, 3]], [[0, 4, 3], [3, 3, 1], [4, 1, 4]], [[0, 0, 1], [1, 2, 3], [5, 3, 3]], [[1, 2, 3], [5, -1, 3]],
  ];
  // st: seconds per eighth. say: how often a bar has something to say. pulse: a light pattern under it. dark: the pads' filter. low: degrees down
  const MOOD = {
    home: {st: .35, level: 0.43, pad: 1.1, say: .62, pulse: 0, bass: .9, dark: 1050, low: 0, pipe: .25, air: .9},
    dawn: {st: .38, level: 0.44, pad: 1.1, say: .42, pulse: 0, bass: .75, dark: 900, low: 0, pipe: .5, air: 1.15},
    day: {st: .3, level: 0.5, pad: .85, say: .5, pulse: .6, bass: .9, dark: 1250, low: 0, pipe: .3, air: .9},
    late: {st: .36, level: 0.4, pad: 1.15, say: .5, pulse: .3, bass: 1.05, dark: 780, low: 2, pipe: .6, air: 1},
  };
  const note = (b, d) => { const s = (PLACE[b] || VALLEY).set, i = Math.floor(d / 5); return 62 + 12 * i + s[d - i * 5]; };
  // S: where the tune has got to {i bar, ch, page...}. Everything beginning in this bar goes through ev({at, wet, pan}, recipe)
  function writeBar(q, S, b, h, ev){
    const st = q.st * (.96 + h() * .09), L = st * 8, i = S.i++, bar = i % 8, R = (a, z) => a + h() * (z - a), LC = CH[b == null ? 3 : b];
    if (bar === 0){ S.shape = SHAPE[Math.floor(h() * SHAPE.length)]; S.from = 3 + Math.floor(h() * 4) - q.low; S.beat = [0, 1, 2, 3, 4, 5, 6, 7].map(k => h() < (k % 2 ? .42 : .7)); S.gap = i && h() < .3 ? 1 : 0; }      // some pages are nearly empty
    if (!S.left){                                             // a new chord every one to three bars, and home again now and then
      let c = i === 0 || (i % 8 === 0 && h() < .6) ? 0 : Math.floor(h() * LC.length); if (c === S.c) c = (c + 1) % LC.length; S.c = c; S.ch = LC[c]; const x = h(); S.left = x < .16 ? 1 : x < .7 ? 2 : 3;
      const [root, ...up] = S.ch, w = L * S.left;
      ev({wet: .5}, () => up.forEach((m, k) => T({t: k * .21, w: 'soft', two: 4 + k, f: hz(m), a: 1.6 + w * .1, h: Math.max(.1, w * .95 - 1.6), d: 4.2, g: .03 * q.pad, lp: q.dark, p: (k - 1.5) * .34})));
      ev({wet: .06}, () => T({w: 'bass', f: hz(root < 46 ? root + 12 : root), a: .14, h: st * 2, d: L * 1.4, g: .1 * q.bass, lp: 560}));
    }
    S.left--; const calm = S.gap ? .35 : 1, up = S.ch.slice(1);
    if (h() < q.say * calm){                                  // the tune: the page's shape, moved, thinned or answered
      const kind = h(), shift = bar % 4 === 2 ? 1 : bar % 4 === 3 ? -1 : 0, pipe = h() < q.pipe, part = kind < .3 ? S.shape.slice(0, 2) : S.shape;
      part.forEach(([e, d, len], k) => { const m = note(b, S.from + d + shift), at = e * st + R(0, .018), lv = R(.8, 1) * (k ? .85 : 1);
        if (pipe) ev({at, wet: .7, pan: .15}, () => { T({w: 'soft', f: [hz(m) * .985, hz(m), .09], a: .09, h: Math.max(.05, len * st * .6), d: .5, g: .05 * lv, lp: 1100, vib: [4.3, 6]}); N({a: .08, h: len * st * .4, d: .3, g: .006, bp: hz(m) * 2, q: 2}); });
        else ev({at, wet: .5, pan: -.12}, () => pluck(m, .15 * lv, 1.3 + len * st)); });
      if (kind > .72){ const [e, d] = S.shape[S.shape.length - 1]; ev({at: Math.min(7, e + 2) * st, wet: 1, pan: .45}, () => pluck(note(b, S.from + d + shift) + 12, .045, 1.6)); }      // an answer, an octave up and far off
    }
    if (q.pulse) S.beat.forEach((on, k) => { if (on && h() < q.pulse * calm + .25) ev({at: k * st + R(0, .012), wet: .25, pan: (k % 4 - 1.5) * .3}, () => { const f = hz(up[(k * 3 + bar) % 4]); T({f, a: .003, d: .42, g: .05 * R(.6, 1) * (k ? .8 : 1)}); T({f: f * 3.98, a: .001, d: .05, g: .008}); }); });
    if (h() < .22) ev({at: R(0, 7) * st, wet: 1.2, pan: R(-.6, .6)}, () => { const f = hz(note(b, 10 + Math.floor(h() * 3))); T({f, a: .004, d: 1.7, g: .022}); });      // dew
    return L;
  }
  const pluck = (m, g, d) => { const f = hz(m); T({f, a: .004, d, g}); T({f: f * 2.005, a: .003, d: d * .4, g: g * .15}); T({f: f * 5.4, a: .001, d: .045, g: g * .05}); };
  // The air: wind, leaves and water out of one long noise. Each layer has a level for the place and swells of its own
  const AIR = {wind: ['lowpass', 380, .05], leaf: ['bandpass', 4300, .016], water: ['bandpass', 720, .03]};
  function breeze(K, t0, b, seed){
    const c = K.c, h = seeded(seed), out = c.createGain(), A = {n: [out], src: []}, lay = [], R = (a, z) => a + h() * (z - a); out.gain.value = 0; out.connect(K.air);
    Object.keys(AIR).forEach((k, i) => { const [type, f, lv] = AIR[k], s = c.createBufferSource(), q = c.createBiquadFilter(), mix = c.createGain(), swell = c.createGain(); s.buffer = K.b.air; s.loop = true; s.playbackRate.value = [.71, 1, .87][i]; q.type = type; q.frequency.value = f; q.Q.value = [.6, .45, .5][i];
      mix.gain.value = (PLACE[b] || VALLEY).air[i]; swell.gain.value = lv * .4; s.connect(q); q.connect(swell); swell.connect(mix); mix.connect(out); s.start(t0, h() * 5); A.src.push(s); A.n.push(s, q, mix, swell); lay.push({k, lv, mix: mix.gain, swell: swell.gain, f: q.frequency, base: f, t: t0}); });
    A.level = (t, v, tau) => out.gain.setTargetAtTime(v, t, tau); A.place = (t, b) => lay.forEach((l, i) => l.mix.setTargetAtTime((PLACE[b] || VALLEY).air[i], t, .8));
    A.wet = b === 2 ? 1 : 0; A.drop = t0 + 1;
    A.fill = (now, until, ev) => { for (const l of lay) while (l.t < until){ const t = Math.max(now, l.t);
        if (l.k === 'water'){ const up = R(.5, 1); l.swell.setTargetAtTime(l.lv * up, t, .5); l.f.setTargetAtTime(l.base * R(1.1, 1.5), t, .5); l.swell.setTargetAtTime(l.lv * .22, t + R(1, 1.5), 1.1); l.f.setTargetAtTime(l.base * .7, t + 1.3, 1); l.t = t + R(3.4, 5.6); }      // a small wave comes in and draws back
        else { l.swell.setTargetAtTime(l.lv * R(.18, 1), t, R(.6, 1.6)); l.f.setTargetAtTime(l.base * R(.75, 1.35), t, 1.2); l.t = t + (l.k === 'leaf' ? R(1, 3.2) : R(2, 5)); } }
      while (A.drop < until){ const t = A.drop; A.drop += R(1.2, 5); if (A.wet && t > now) ev(t, {wet: .8, pan: R(-.7, .7)}, () => drop(0, R(380, 720), .02)); } };
    A.stop = () => { for (const s of A.src) try { s.stop(); } catch (_) {} for (const n of A.n) try { n.disconnect(); } catch (_) {} A.src = []; };
    return A;
  }
  function scene(K, mood, t0, rise, seed, where){            // where() -> the habitat being looked at
    const q = MOOD[mood], c = K.c, gain = () => { const n = c.createGain(); n.gain.value = 0; return n; }, out = gain(), wet = gain(), vs = new Set(), S = {mood, vs}, h = seeded(seed), M = {i: 0};
    out.connect(K.mus); wet.connect(K.musWet);
    for (const g of [out.gain, wet.gain]){ g.setValueAtTime(0, t0); g.setTargetAtTime(q.level, t0, rise); }
    let t = t0;
    S.fill = (now, until) => { while (t < until){ if (t < now - .05) t = now + .05; const at = t; t += writeBar(q, M, where(), h, (o, fn) => build(voice(K, at + (o.at || 0), {to: out, wetTo: wet, wet: o.wet, pan: o.pan, home: vs}), fn)); } };
    S.clear = () => { for (const v of [...vs]) free(v); for (const n of [out, wet]) try { n.disconnect(); } catch (_) {} };
    S.end = tau => { for (const g of [out.gain, wet.gain]) glide(g, 0, c.currentTime, tau); setTimeout(() => { S.clear(); leaving.delete(S); }, tau * 8000 + 30); leaving.add(S); };
    return S;
  }
  const leaving = new Set();                                 // scenes on their way out

  // ---------- the live side ----------
  const TICK = 220, AHEAD = 1.2, MAXV = 12, SAME = 3, MAXS = 9, FADE = 1.1;      // music is written this far ahead (s), from a coarse timer (ms); most effects at once, of one kind, and most birds; how slowly moods change
  let ctx = null, K = null, held = false, mood = null, here = null, fxOn = true, musOn = true, live = null, air = null, timer = 0, tried = 0, stuckAt = 0, stuckCt = -1, ready = false, todo = [], busy = 0;
  let awake = {b: null, ids: [], t: -99};                    // the row that is singing
  const fxv = new Set(), birds = new Set(), dew = new Set(), lastAt = {};
  const hidden = () => !!(DOC && DOC.hidden);
  const session = t => { try { if (W.navigator && navigator.audioSession) navigator.audioSession.type = t; } catch (_) {} };
  const safe = f => (...a) => { try { return f(...a); } catch (_) { V = null; } };

  function write(){
    if (!live || ctx.state !== 'running') return; const now = ctx.currentTime; live.fill(now, now + AHEAD);
    if (air) air.fill(now, now + AHEAD, (t, o, fn) => build(voice(K, t, {to: K.air, wet: o.wet, pan: o.pan, home: dew}), fn));
  }
  function still(tau){                                       // no more air
    if (!air) return; const a = air; air = null; if (tau){ glide(a.n[0].gain, 0, ctx.currentTime, tau); setTimeout(a.stop, tau * 8000); } else a.stop(); for (const v of [...dew]) tau ? cutoff(v) : free(v);
  }
  function band(sharp){                                      // start, change or end the music to match the mood and the switches
    const want = musOn && !K.off ? mood : null, now = ctx.currentTime;
    if ((live ? live.mood : null) !== want){
      const was = !!live; if (live) live.end(sharp ? .004 : FADE); live = null; if (sharp) for (const s of [...leaving]) s.end(.004);
      if (want){ const seed = Math.floor(Math.random() * 1e9); live = scene(K, want, now + (was ? .9 : .05), was ? 1 : .7, seed, () => here); if (!air) air = breeze(K, now + .02, here, seed + 1); air.level(now + .02, MOOD[want].air, 1.4); write(); }
      else still(sharp ? .004 : FADE);
    }
    if (live && !timer) timer = setInterval(safe(write), TICK); if (!live && timer){ clearInterval(timer); timer = 0; }
  }
  function sync(){                                           // run or suspend, whichever is called for now
    if (!ctx) return;
    const g = K.master.gain, t = ctx.currentTime;
    if (!held && !hidden() && (fxOn || musOn)){
      if (K.off){ K.off = false; g.cancelScheduledValues(0); g.setValueAtTime(0, t); g.linearRampToValueAtTime(1, t + .05); }
      if (ctx.state !== 'running'){ tried = ms(); quiet(ctx.resume()); }
      band();
    } else if (!K.off){
      K.off = true; g.cancelScheduledValues(0); g.setValueAtTime(0, t);
      if (live) live.clear(); live = null; for (const s of [...leaving]) s.clear(); leaving.clear(); still(0);
      for (const v of [...fxv, ...birds]) free(v); K.until = 0; for (const p of [K.mus.gain, K.musWet.gain, K.air.gain]){ p.cancelScheduledValues(0); p.setValueAtTime(1, t); }
      band(); quiet(ctx.suspend());
    }
  }
  function unlock(){
    if (held || hidden() || !(W.AudioContext || W.webkitAudioContext)) return;
    if (!ctx || ctx.state === 'closed'){
      session('ambient');                                    // mixes with the player's own music and obeys the silent switch
      ctx = new (W.AudioContext || W.webkitAudioContext)(); K = kit(ctx); live = air = null; fxv.clear(); birds.clear(); dew.clear(); leaving.clear();
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0);      // older iPhones want a sound inside the tap
      ctx.onstatechange = safe(() => {                       // a quick hold and release can finish out of order
        if (ctx.state === 'running') K.off ? quiet(ctx.suspend()) : write(); else if (!K.off && ctx.state !== 'closed') quiet(ctx.resume()); });
      spare();
    }
    const now = ms(), ct = ctx.currentTime;                  // after a phone call an iPhone can say "running" with its clock stopped
    if (ctx.state === 'running' && ct === stuckCt && now - stuckAt > 700 && !K.off) quiet(ctx.suspend().then(() => K.off ? 0 : ctx.resume()));
    if (ct !== stuckCt){ stuckCt = ct; stuckAt = now; }
    sync();
  }
  const heard = () => !!ctx && !K.off && fxOn && (ctx.state === 'running' || ms() - tried < 600);      // otherwise it wouldn't sound soon: drop it
  const effect = (K, name, t, v, pan, home) => { build(voice(K, t, {name, home, gain: LV[name][0] * v, wet: LV[name][1], pan}), FX[name]); if (BIG[name]) duck(K, t, t + BIG[name], .35); };
  function play(name, o){
    if (!own(FX, name) || !heard()) return;
    o = o || {}; const t = ctx.currentTime + .004; if (t - (own(lastAt, name) ? lastAt[name] : -9) < .03) return; lastAt[name] = t;
    const same = [...fxv].filter(v => v.name === name); if (same.length >= SAME) cutoff(same[0]);
    if (fxv.size >= MAXV){ const a = [...fxv]; cutoff(a.find(v => !BIG[v.name]) || a[0]); }
    effect(K, name, t, num(o.v, 1, 0, 1), num(o.pan, 0, -1, 1), fxv);
  }
  const next = id => { const n = own(turn, id) ? turn[id] : Math.floor(Math.random() * VARY); turn[id] = (n + 1) % VARY; return n; };
  const room4 = () => { while (birds.size >= MAXS) cutoff([...birds][0], .02); };
  function song(id, o){
    o = o || {}; id = String(id); let p = null, b = 1;
    try { b = bed(id, o.b, here); p = take(id, b, next(id)); } catch (_) { return 1; }
    try {
      if (heard()){
        const t = ctx.currentTime + .006 + num(o.when, 0, 0, 30), v = num(o.v, 1, 0, 1), pan = num(o.pan, 0, -1, 1), inRow = o.b === 0 || o.b === 1 || o.b === 2;
        room4(); perch(K, t, p, b, {v, pan}, birds); duck(K, t, t + p.len * .8, .4);
        if (inRow){
          if (awake.b !== b || t - awake.t > 4 || awake.ids.includes(id)) awake = {b, ids: [], t};
          const back = awake.ids.slice(-3); back.forEach((x, i) => { room4(); perch(K, t + p.len * .3 + i * .21 + rnd(0, .1), take(x, b, own(turn, x) ? turn[x] : 0), b, {v: v * (1 - (back.length - 1 - i) * .15), pan: num(-pan * .6 + (i - 1) * .35, 0, -1, 1), far: true}, birds); });
          awake.ids.push(id); awake.t = t + p.len;
        }
      }
    } catch (_) { V = null; }
    return p.len;
  }
  function choir(ids, o){
    o = o || {}; ids = (Array.isArray(ids) ? ids : []).slice(0, 7).map(String); if (!ids.length) return 0; let R;
    try { const b = bed(ids[0], o.b, here); R = row(ids, b, num(o.gap, 0, 0, 3), id => take(id, b, next(id)));
      if (heard()){ const t = ctx.currentTime + .01 + num(o.when, 0, 0, 30), v = num(o.v, 1, 0, 1); for (const [at, p, how] of R.L) perch(K, t + at, p, b, Object.assign({v}, how), birds); duck(K, t, t + R.lead, .4); }
    } catch (_) { V = null; } return R ? R.len : ids.length;
  }
  function spare(){                                          // one song at a time, with a breath between
    if (busy || !ctx || !todo.length) return; busy = setTimeout(safe(() => { busy = 0; const x = todo.shift(); if (x && ctx && !K.off) sound(ctx, take(x[0], x[1], own(turn, x[0]) ? turn[x[0]] : (turn[x[0]] = 0))); spare(); }), 40);
  }
  function prepare(ids, b){ for (const id of Array.isArray(ids) ? ids : []) todo.push([String(id), bed(id, b, here)]); todo = todo.slice(-20); spare(); }
  function dry(){ const g = K.ret.gain, t = ctx.currentTime; glide(g, 0, t, .004); g.setTargetAtTime(1, t + 1.6, .25); }      // the echo of what was just switched off goes too
  function hold(v){ v = !!v; if (v === held) return; held = v; if (!v) session('ambient'); sync(); }
  function on(v){ fxOn = !!v; if (ctx && !fxOn && fxv.size + birds.size){ for (const x of [...fxv, ...birds]) cutoff(x); glide(K.song.gain, 0, ctx.currentTime, .004); K.song.gain.setTargetAtTime(1, ctx.currentTime + .6, .05); dry(); K.until = 0; for (const g of [K.mus.gain, K.musWet.gain, K.air.gain]) glide(g, 1, ctx.currentTime, .2); } sync(); }
  function musicOn(v){ musOn = !!v; if (ctx && !K.off && !musOn && (live || leaving.size)){ band(true); dry(); } sync(); }
  function music(m){ m = m || null; if (m && !own(MOOD, m)) return; mood = m; if (ctx && !K.off) band(); }
  function place(b){ here = b === 0 || b === 1 || b === 2 ? b : null; if (air){ air.wet = here === 2 ? 1 : 0; air.place(ctx.currentTime, here); } }
  function init(){
    if (ready || !DOC) return; ready = true; const go = safe(unlock), look = safe(sync), P = {capture: true, passive: true};
    for (const e of ['pointerup', 'touchend', 'click', 'keydown']) DOC.addEventListener(e, go, P);
    DOC.addEventListener('visibilitychange', look); W.addEventListener('pagehide', look); W.addEventListener('pageshow', look);
  }
  function render(what, seconds, o){
    const OC = W.OfflineAudioContext || W.webkitOfflineAudioContext, r = 44100, n = Math.ceil(num(seconds, 2, .05, 600) * r), lead = .3, z = Math.round(lead * r), end = lead + n / r; o = o || {};      // the limiter needs a moment to settle
    const blank = () => { const a = new Float32Array(n); a.L = a.R = a; a.peak = 0; return a; }, s0 = Math.floor(num(o.seed, 1, 0, 1e9)), was = dice;
    try {
      const c = new OC(2, n + z, r), k = kit(c, o.raw), list = [], v = num(o.v, 1, 0, 1); let kth = 0; dice = seeded(s0 + 77);
      for (const word of String(what).split('+')){ const [p, at] = word.split('@'), [kind, arg] = p.split(':'), t = lead + num(at, 0, 0, 600), sd = s0 + kth++;
        if (kind === 'music'){ if (own(MOOD, arg)){ list.push(scene(k, arg, t, .05, sd, () => o.b == null ? null : o.b)); const a = breeze(k, t, o.b, sd + 1); a.level(t, MOOD[arg].air, .05); list.push({fill: (w, u) => a.fill(w, u, (t, q, fn) => build(voice(k, t, {to: k.air, wet: q.wet, pan: q.pan}), fn))}); } }
        else if (kind === 'air'){ const a = breeze(k, t, +arg, sd); a.level(t, 1, .05); list.push({fill: (w, u) => a.fill(w, u, (t, q, fn) => build(voice(k, t, {to: k.air, wet: q.wet, pan: q.pan}), fn))}); }
        else if (kind === 'song'){ const b = bed(arg, o.b), q = plan(arg, b, sd % VARY); perch(k, t, q, b, {v, pan: num(o.pan, 0, -1, 1)}); duck(k, t, t + q.len * .8, .4); }
        else if (kind === 'chorus'){ const ids = arg.split(','), b = bed(ids[0], o.b); let j = 0; const R = row(ids, b, num(o.gap, 0, 0, 3), id => plan(id, b, (sd + j++) % VARY)); for (const [a, q, how] of R.L) perch(k, t + a, q, b, Object.assign({v}, how)); duck(k, t, t + R.lead, .4); }
        else if (own(FX, p)) effect(k, p, t, v, num(o.pan, 0, -1, 1)); }
      const fill = t => { const d = dice; dice = seeded(s0 + Math.round(t * 10)); try { for (const s of list) s.fill(0, Math.min(end, t + 6)); } finally { dice = d; } };
      fill(0); if (list.length && c.suspend) for (let t = 4; t < end; t += 4) quiet(c.suspend(t).then(() => { try { fill(t); } finally { c.resume(); } })); else fill(end);      // a few seconds at a time
      return c.startRendering().then(b => { const L = b.getChannelData(0).slice(z), R = b.getChannelData(1).slice(z), a = new Float32Array(n); let pk = 0;
        for (let i = 0; i < n; i++){ a[i] = (L[i] + R[i]) / 2; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); } a.L = L; a.R = R; a.peak = pk; return a; }, blank);
    } catch (_) { V = null; return Promise.resolve(blank()); } finally { dice = was; }
  }
  const count = s => { let n = 0; for (const v of s) n += v.n.length; return n; };
  const stats = () => { const all = [...leaving, ...(live ? [live] : [])]; return {state: ctx ? ctx.state : 'none', held, mood, place: here, playing: live ? live.mood : null, fx: fxv.size, birds: birds.size, music: all.reduce((n, s) => n + s.vs.size, 0), air: air ? 1 : 0, nodes: count(fxv) + count(birds) + count(dew) + all.reduce((n, s) => n + count(s.vs), 0), made: [...takes.values()].filter(p => p.buf).length}; };
  return {names, moods: Object.keys(MOOD), places: PLACE.map(p => p.name), init: safe(init), unlock: safe(unlock), play: safe(play), song, chorus: choir, ready: safe(prepare), music: safe(music), place: safe(place), on: safe(on), musicOn: safe(musicOn), hold: safe(hold),
    has: id => own(SONG, id), plan: (id, o) => { o = o || {}; return plan(String(id), bed(id, o.b), num(o.seed, 0, 0, 1e9)); }, bake: (p, r) => bake(p, r || 44100), render, stats};
})();
