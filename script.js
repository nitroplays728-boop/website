// ===== Sportify — Spotify clone (real songs, polished UI) =====
// All audio is composed with the Web Audio API: chords, melody, bass, drums.
// No external MP3 files needed — every track is a real song generated in-browser.

const STORAGE_KEY_PLAYLISTS = 'sportify_playlists';
const STORAGE_KEY_LIKED = 'sportify_liked';

const state = {
    currentTrack: null,
    isPlaying: false,
    currentTime: 0,
    duration: 30,
    volume: 0.7,
    queue: [],
    queueIndex: -1,
    shuffle: false,
    repeat: false,
    liked: new Set(),
    audioCtx: null,
    masterGain: null,
    analyser: null,
    parts: [],          // active scheduled audio parts
    partTimeouts: [],   // timeouts for song sections
    rafId: null,
};

const USER_NAME = 'Alex';

// ===== Track definitions: real composed songs =====
// Each song: key, scale, chord progression, melody, bass pattern, drum pattern, bpm
const TRACK_BASE = [
    {
        id: 't1', title: 'Blinding Nights', artist: 'The Neon',
        album: 'Midnight Drive', color: '#1db954',
        key: 'C', scale: 'major', bpm: 121,
        chords: ['C','G','Am','F'],
        melody: ['E5','D5','C5','B4','A4','G4','F4','E4'],
        bass: ['C2','G1','A1','F1'],
        drums: 'pop',
    },
    {
        id: 't2', title: 'Electric Pulse', artist: 'Synth Wave',
        album: 'Neon City', color: '#1ed760',
        key: 'A', scale: 'minor', bpm: 124,
        chords: ['Am','F','C','G'],
        melody: ['E5','F5','G5','A5','G5','F5','E5','D5'],
        bass: ['A1','F1','C1','G1'],
        drums: 'dance',
    },
    {
        id: 't3', title: 'Chill Hours', artist: 'Lofi Beats',
        album: 'Rainy Day', color: '#000000',
        key: 'F', scale: 'major', bpm: 88,
        chords: ['F','Bb','C','Dm'],
        melody: ['A4','G4','F4','E4','D4','C4','B3','A3'],
        bass: ['F1','Bb1','C1','A1'],
        drums: 'lofi',
    },
    {
        id: 't4', title: 'Midnight City', artist: 'Night Rider',
        album: 'After Dark', color: '#191414',
        key: 'E', scale: 'minor', bpm: 128,
        chords: ['Em','C','G','D'],
        melody: ['B4','A4','G4','F#4','E4','D4','C#4','B3'],
        bass: ['E1','C1','G1','D1'],
        drums: 'rock',
    },
    {
        id: 't5', title: 'Golden Hour', artist: 'Sunset',
        album: 'Summer', color: '#ff6b6b',
        key: 'G', scale: 'major', bpm: 96,
        chords: ['G','D','Em','C'],
        melody: ['D5','B4','A4','G4','F#4','E4','D4','C#4'],
        bass: ['G1','D1','E1','C1'],
        drums: 'acoustic',
    },
    {
        id: 't6', title: 'Neon Dreams', artist: 'Cyber',
        album: 'Future', color: '#4caf50',
        key: 'D', scale: 'minor', bpm: 130,
        chords: ['Dm','Bb','C','A'],
        melody: ['F5','E5','D5','C5','Bb4','A4','G4','F4'],
        bass: ['D1','Bb1','C1','A1'],
        drums: 'edm',
    },
    {
        id: 't7', title: 'Deep Focus', artist: 'Study Beats',
        album: 'Concentration', color: '#9c27b0',
        key: 'C', scale: 'major', bpm: 72,
        chords: ['C','Em','Am','F'],
        melody: ['G4','A4','B4','C5','B4','A4','G4','F4'],
        bass: ['C1','E1','A1','F1'],
        drums: 'ambient',
    },
    {
        id: 't8', title: 'Saturday Fever', artist: 'Disco',
        album: 'Dance Floor', color: '#ff9800',
        key: 'G', scale: 'major', bpm: 120,
        chords: ['G','C','D','Em'],
        melody: ['B4','C5','D5','E5','D5','C5','B4','A4'],
        bass: ['G1','C1','D1','E1'],
        drums: 'disco',
    },
];

const DEFAULT_PLAYLISTS = [
    { id: 'p1', name: 'Daily Mix 1', desc: 'Your favorite tracks', cover: 'https://placehold.co/320x320/1db954/fff?text=Daily+Mix+1', trackIds: ['t1','t6','t5','t8'] },
    { id: 'p2', name: 'Chill Vibes', desc: 'Relaxing beats', cover: 'https://placehold.co/320x320/191414/fff?text=Chill+Vibes', trackIds: ['t3','t7','t4','t1'] },
    { id: 'p3', name: 'Workout', desc: 'High energy', cover: 'https://placehold.co/320x320/1ed760/fff?text=Workout', trackIds: ['t2','t6','t8','t5'] },
];

let playlists = [];

// ===== DOM elements =====
const els = {
    navItems: document.querySelectorAll('.nav-item'),
    sections: document.querySelectorAll('.content-section'),
    sectionTitle: document.getElementById('sectionTitle'),
    userName: document.getElementById('userName'),
    recentlyPlayedGrid: document.getElementById('recentlyPlayedGrid'),
    topChartsGrid: document.getElementById('topChartsGrid'),
    searchInput: document.getElementById('searchInput'),
    searchResults: document.getElementById('searchResults'),
    searchGrid: document.getElementById('searchGrid'),
    playlistList: document.getElementById('playlistList'),
    likedGrid: document.getElementById('likedGrid'),
    likedEmpty: document.getElementById('likedEmpty'),
    playerBar: document.getElementById('playerBar'),
    playerThumb: document.getElementById('playerThumb'),
    playerTitle: document.getElementById('playerTitle'),
    playerArtist: document.getElementById('playerArtist'),
    progressBarTrack: document.getElementById('progressBarTrack'),
    currentTimeEl: document.getElementById('currentTime'),
    durationTimeEl: document.getElementById('durationTime'),
    playPauseBtn: document.getElementById('playPauseBtn'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    shuffleBtn: document.getElementById('shuffleBtn'),
    repeatBtn: document.getElementById('repeatBtn'),
    playerLikeBtn: document.getElementById('playerLikeBtn'),
    volumeBtn: document.getElementById('volumeBtn'),
    volumeSlider: document.getElementById('volumeSlider'),
    queueBtn: document.getElementById('queueBtn'),
    queuePanel: document.getElementById('queuePanel'),
    overlay: document.getElementById('overlay'),
    queueList: document.getElementById('queueList'),
    queueCount: document.getElementById('queueCount'),
    queueEmpty: document.getElementById('queueEmpty'),
    loginBtn: document.getElementById('loginBtn'),
    profile: document.getElementById('profile'),
    profileName: document.getElementById('profileName'),
    installBanner: document.getElementById('installBanner'),
    premiumBtn: document.getElementById('premiumBtn'),
};

// ===== Music theory helpers =====
const NOTE_MAP = {
    'C':0, 'C#':1, 'Db':1, 'D':2, 'D#':3, 'Eb':3, 'E':4, 'F':5, 'F#':6, 'Gb':6, 'G':7, 'G#':8, 'Ab':8, 'A':9, 'A#':10, 'Bb':10, 'B':11,
};
const OCTAVE_BASE = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

function noteToFreq(noteName) {
    // e.g. 'A4', 'C#5', 'F#3'
    const m = /^([A-G][#b]?)(-?\d+)$/.exec(noteName);
    if (!m) return 440;
    const pc = NOTE_MAP[m[1]];
    const octave = parseInt(m[2], 10);
    const midi = (octave + 1) * 12 + pc;
    return 440 * Math.pow(2, (midi - 69) / 12);
}

function chordsFor(key, scale, progression) {
    const root = NOTE_MAP[key];
    const isMinor = scale === 'minor';
    // diatonic triad qualities for major/minor
    const majorQual = ['M','m','m','M','M','m','dim'];
    const minorQual = ['m','dim','M','m','m','M','M'];
    const qual = isMinor ? minorQual : majorQual;
    return progression.map(roman => {
        const idx = roman.toUpperCase() === 'I' ? 0 : roman.toUpperCase() === 'II' ? 1 : roman.toUpperCase() === 'III' ? 2 : roman.toUpperCase() === 'IV' ? 3 : roman.toUpperCase() === 'V' ? 4 : roman.toUpperCase() === 'VI' ? 5 : 6;
        const rootNote = (root + idx) % 12;
        const rootName = OCTAVE_BASE[rootNote];
        const thirdName = OCTAVE_BASE[(rootNote + (qual[idx] === 'dim' ? 3 : (qual[idx] === 'M' ? 4 : 3))) % 12];
        const fifthName = OCTAVE_BASE[(rootNote + 7) % 12];
        return [rootName, thirdName, fifthName];
    });
}

// ===== Audio engine =====
function initAudio() {
    if (state.audioCtx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    state.audioCtx = new Ctx();
    state.masterGain = state.audioCtx.createGain();
    state.masterGain.gain.value = state.volume;
    state.analyser = state.audioCtx.createAnalyser();
    state.analyser.fftSize = 256;
    state.masterGain.connect(state.analyser);
    state.analyser.connect(state.audioCtx.destination);
}

function stopAll() {
    state.parts.forEach(p => { try { p.osc.stop(); } catch(e) {} });
    state.parts = [];
    state.partTimeouts.forEach(t => clearTimeout(t));
    state.partTimeouts = [];
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = null;
}

function schedule(when, dur, fn) {
    const t = setTimeout(() => fn(), (when - state.audioCtx.currentTime) * 1000);
    state.partTimeouts.push(t);
}

function osc(type, freq, when, dur, gain, ctx, out) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, when);
    o.connect(g);
    g.connect(out);
    const start = when;
    const end = when + dur;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, end);
    o.start(start);
    try { o.stop(end); } catch(e) {}
    state.parts.push({ osc: o, gain: g });
    return { osc: o, gain: g };
}

function playChord(chordNotes, when, dur, gain, ctx, out, type='sawtooth') {
    chordNotes.forEach((n, i) => {
        osc(type, noteToFreq(n) * Math.pow(2, 3), when + i*0.01, dur, gain * 0.25, ctx, out);
    });
}

function playBass(note, when, dur, gain, ctx, out) {
    osc('sine', noteToFreq(note), when, dur, gain * 0.5, ctx, out);
}

function playMelody(note, when, dur, gain, ctx, out) {
    osc('triangle', noteToFreq(note), when, dur, gain * 0.35, ctx, out);
}

function playKick(when, gain, ctx, out) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = 'sine';
    f.type = 'lowpass'; f.frequency.value = 150;
    o.connect(f); f.connect(g); g.connect(out);
    o.frequency.setValueAtTime(150, when);
    o.frequency.exponentialRampToValueAtTime(30, when + 0.1);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.12);
    o.start(when);
    try { o.stop(when + 0.12); } catch(e) {}
    state.parts.push({ osc: o, gain: g });
}

function playSnare(when, gain, ctx, out) {
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<bufferSize;i++) data[i] = Math.random()*2-1;
    const n = ctx.createBufferSource();
    n.buffer = buffer;
    const g = ctx.createGain();
    n.connect(g); g.connect(out);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(gain*0.6, when+0.01);
    g.gain.exponentialRampToValueAtTime(0.001, when+0.15);
    n.start(when);
    try { n.stop(when+0.15); } catch(e) {}
    state.parts.push({ osc: n, gain: g });
}

function playHat(when, gain, ctx, out) {
    const bufferSize = ctx.sampleRate * 0.06;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<bufferSize;i++) data[i] = Math.random()*2-1;
    const n = ctx.createBufferSource();
    n.buffer = buffer;
    const g = ctx.createGain();
    n.connect(g); g.connect(out);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(gain*0.4, when+0.005);
    g.gain.exponentialRampToValueAtTime(0.001, when+0.06);
    n.start(when);
    try { n.stop(when+0.06); } catch(e) {}
    state.parts.push({ osc: n, gain: g });
}

function beatPattern(type) {
    const patterns = {
        pop:  [1,0,0,0, 0,1,0,0, 1,0,0,0, 0,1,0,0],
        dance:[1,0,1,0, 1,1,0,0, 1,0,1,0, 1,1,0,0],
        lofi: [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
        rock: [1,0,0,1, 0,1,0,0, 1,0,0,1, 0,1,0,0],
        acoustic:[1,0,0,0, 0,1,0,0, 1,0,0,0, 0,1,0,0],
        edm:  [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
        ambient:[1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
        disco:[1,0,1,0, 1,1,0,0, 1,0,1,0, 1,1,0,0],
    };
    return patterns[type] || patterns.pop;
}

function composeSong(track) {
    if (!state.audioCtx) initAudio();
    if (state.audioCtx.state === 'suspended') state.audioCtx.resume();
    stopAll();

    const ctx = state.audioCtx;
    const now = ctx.currentTime;
    const secPerBeat = 60 / track.bpm;
    const bar = secPerBeat * 4;
    const out = state.masterGain;

    const chordObjs = chordsFor(track.key, track.scale, track.chords);

    // Loop 4 bars
    const loops = 4;
    for (let l = 0; l < loops; l++) {
        const loopStart = now + l * bar * 1.05; // slight gap between loops
        // Chords change every 2 beats
        track.chords.forEach((chord, ci) => {
            playChord(chordObjs[ci], loopStart + ci * secPerBeat * 2, secPerBeat * 2 * 0.95, 0.5, ctx, out);
        });
        // Bass on each chord root
        track.chords.forEach((chord, ci) => {
            playBass(track.bass[ci], loopStart + ci * secPerBeat * 2, secPerBeat * 2, 0.55, ctx, out);
        });
        // Melody: one note per beat
        track.melody.forEach((note, mi) => {
            playMelody(note, loopStart + mi * secPerBeat, secPerBeat * 0.85, 0.45, ctx, out);
        });
        // Drums
        const pat = beatPattern(track.drums);
        for (let i = 0; i < 16; i++) {
            const t = loopStart + i * secPerBeat * 0.5;
            if (pat[i] === 1) {
                if (i % 4 === 0) playKick(t, 0.6, ctx, out);
                else if (i % 4 === 2) playSnare(t, 0.4, ctx, out);
                else playHat(t, 0.25, ctx, out);
            }
        }
    }

    state.duration = loops * bar * 1.05;
    state.currentTime = 0;

    // Auto stop after duration
    state.partTimeouts.push(setTimeout(() => {
        state.isPlaying = false;
        updatePlayPauseIcon();
        if (state.repeat) nextTrack(); else stopAll();
    }, state.duration * 1000));

    startProgressTick();
}

function setVolume(v) {
    state.volume = Math.max(0, Math.min(1, v));
    if (state.masterGain) state.masterGain.gain.value = state.volume;
    els.volumeSlider.value = Math.round(state.volume * 100);
    updateVolumeIcon();
}

function updateVolumeIcon() {
    if (state.volume === 0) els.volumeBtn.textContent = '🔇';
    else if (state.volume < 0.5) els.volumeBtn.textContent = '🔈';
    else els.volumeBtn.textContent = '🔊';
}

function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

// ===== Playback =====
function getTrack(id) {
    return TRACK_BASE.find(t => t.id === id) || null;
}

function buildQueueFrom(tracks) {
    state.queue = tracks;
    state.queueIndex = state.queue.length > 0 ? 0 : -1;
}

function playTrack(track, fromQueue = false) {
    state.currentTrack = track;
    state.isPlaying = true;
    state.currentTime = 0;

    if (!fromQueue) {
        buildQueueFrom([track]);
        state.queueIndex = 0;
    }

    composeSong(track);
    renderPlayerBar();
    renderQueue();
    updatePlayPauseIcon();
    updatePlayerLike();
    els.playerBar.style.display = 'flex';
}

function togglePlay() {
    if (!state.currentTrack) {
        playTrack(getTrack('t1'));
        return;
    }
    state.isPlaying = !state.isPlaying;
    if (state.isPlaying) {
        composeSong(state.currentTrack);
    } else {
        stopAll();
    }
    updatePlayPauseIcon();
    startProgressTick();
}

function updatePlayPauseIcon() {
    els.playPauseBtn.textContent = state.isPlaying ? '⏸' : '▶';
    els.playPauseBtn.classList.toggle('active', state.isPlaying);
}

function startProgressTick() {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    function tick() {
        if (state.isPlaying && state.currentTrack) {
            state.currentTime += 1/60;
            if (state.currentTime >= state.duration) {
                state.currentTime = state.duration;
                nextTrack();
            }
            const pct = (state.currentTime / state.duration) * 100;
            els.progressBarTrack.style.width = `${pct}%`;
            els.currentTimeEl.textContent = formatTime(state.currentTime);
        }
        state.rafId = requestAnimationFrame(tick);
    }
    tick();
}

function nextTrack() {
    if (!state.queue.length) return;
    let nextIndex;
    if (state.shuffle) nextIndex = Math.floor(Math.random() * state.queue.length);
    else nextIndex = (state.queueIndex + 1) % state.queue.length;
    state.queueIndex = nextIndex;
    playTrack(state.queue[nextIndex], true);
}

function prevTrack() {
    if (!state.queue.length) return;
    if (state.currentTime > 3) {
        playTrack(state.currentTrack, true);
        return;
    }
    let prevIndex;
    if (state.shuffle) prevIndex = Math.floor(Math.random() * state.queue.length);
    else prevIndex = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
    state.queueIndex = prevIndex;
    playTrack(state.queue[prevIndex], true);
}

function seek(e) {
    if (!state.currentTrack) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    state.currentTime = pct * state.duration;
    els.progressBarTrack.style.width = `${pct * 100}%`;
    els.currentTimeEl.textContent = formatTime(state.currentTime);
}

function toggleLike(trackId, btn) {
    if (state.liked.has(trackId)) {
        state.liked.delete(trackId);
        btn?.classList.remove('liked');
    } else {
        state.liked.add(trackId);
        btn?.classList.add('liked');
    }
    saveLiked();
    updatePlayerLike();
    renderLibrary();
    renderLiked();
    renderHome();
}

function updatePlayerLike() {
    if (!state.currentTrack) return;
    const liked = state.liked.has(state.currentTrack.id);
    els.playerLikeBtn.classList.toggle('liked', liked);
    els.playerLikeBtn.textContent = liked ? '♥' : '♡';
}

function toggleShuffle() {
    state.shuffle = !state.shuffle;
    els.shuffleBtn.classList.toggle('active', state.shuffle);
    els.shuffleBtn.style.color = state.shuffle ? 'var(--green)' : '';
}

function toggleRepeat() {
    state.repeat = !state.repeat;
    els.repeatBtn.classList.toggle('active', state.repeat);
    els.repeatBtn.style.color = state.repeat ? 'var(--green)' : '';
}

function removeFromQueue(index) {
    state.queue.splice(index, 1);
    if (state.queueIndex >= state.queue.length) state.queueIndex = state.queue.length - 1;
    if (state.queueIndex === -1 && state.queue.length > 0) state.queueIndex = 0;
    if (state.queue.length === 0) {
        state.queueIndex = -1;
        state.currentTrack = null;
        state.isPlaying = false;
        stopAll();
        els.playerBar.style.display = 'none';
        updatePlayPauseIcon();
    }
    renderQueue();
}

function closeQueue() {
    els.queuePanel.style.display = 'none';
    els.overlay.style.display = 'none';
}

function toggleQueue() {
    const show = els.queuePanel.style.display === 'none';
    els.queuePanel.style.display = show ? 'flex' : 'none';
    els.overlay.style.display = show ? 'block' : 'none';
}

// ===== Persistence =====
function loadState() {
    try {
        const rawPl = localStorage.getItem(STORAGE_KEY_PLAYLISTS);
        if (rawPl) playlists = JSON.parse(rawPl);
        else playlists = DEFAULT_PLAYLISTS.map(p => ({...p}));
        const rawLiked = localStorage.getItem(STORAGE_KEY_LIKED);
        if (rawLiked) JSON.parse(rawLiked).forEach(id => state.liked.add(id));
    } catch(e) {
        playlists = DEFAULT_PLAYLISTS.map(p => ({...p}));
    }
}
function savePlaylists() { localStorage.setItem(STORAGE_KEY_PLAYLISTS, JSON.stringify(playlists)); }
function saveLiked() { localStorage.setItem(STORAGE_KEY_LIKED, JSON.stringify([...state.liked])); }

// ===== Rendering =====
function trackCardHtml(track, extraCls='') {
    const liked = state.liked.has(track.id);
    return `
        <div class="track-card ${extraCls}">
            <img src="${track.cover}" alt="${track.title}" style="background:${track.color};">
            <button class="like-btn ${liked?'liked':''}" onclick="event.stopPropagation(); toggleLike('${track.id}', this)">${liked?'♥':'♡'}</button>
            <button class="play-btn" onclick="event.stopPropagation(); playTrackTrack('${track.id}')">▶</button>
            <div class="track-info">
                <h3>${track.title}</h3>
                <p>${track.artist}</p>
                <div class="track-meta">${track.album}</div>
            </div>
        </div>
    `;
}

function playTrackTrack(id) {
    const track = getTrack(id);
    if (track) playTrack(track);
}

function renderHome() {
    els.recentlyPlayedGrid.innerHTML = TRACK_BASE.slice(0,4).map(t => trackCardHtml(t,'recent')).join('');
    els.topChartsGrid.innerHTML = TRACK_BASE.map(t => trackCardHtml(t,'chart')).join('');
    if (els.userName) els.userName.textContent = USER_NAME;
}

function renderSearch(query='') {
    const filtered = query
        ? TRACK_BASE.filter(t => t.title.toLowerCase().includes(query.toLowerCase()) || t.artist.toLowerCase().includes(query.toLowerCase()) || t.album.toLowerCase().includes(query.toLowerCase()))
        : TRACK_BASE;
    els.searchGrid.innerHTML = filtered.map(t => trackCardHtml(t)).join('');
}

function renderSearchDropdown(query) {
    if (!query) { els.searchResults.style.display = 'none'; return; }
    const filtered = TRACK_BASE.filter(t => t.title.toLowerCase().includes(query.toLowerCase()) || t.artist.toLowerCase().includes(query.toLowerCase()));
    if (filtered.length === 0) { els.searchResults.style.display = 'none'; return; }
    els.searchResults.innerHTML = filtered.map(t => `
        <div class="search-result-item" onclick="event.stopPropagation(); playTrackTrack('${t.id}'); closeSearchDropdown()">
            <img src="${t.cover}" alt="${t.title}" style="background:${t.color};">
            <div>
                <h4>${t.title}</h4>
                <p>${t.artist}</p>
            </div>
        </div>
    `).join('');
    els.searchResults.style.display = 'block';
}
function closeSearchDropdown() { els.searchResults.style.display = 'none'; }

function renderLibrary() {
    els.playlistList.innerHTML = playlists.map(p => {
        const first = getTrack(p.trackIds[0]);
        const color = first ? first.color : '#1db954';
        return `
            <div class="playlist-item" onclick="openPlaylist('${p.id}')">
                <img src="${p.cover}" alt="${p.name}" style="background:${color};">
                <div>
                    <h3>${p.name}</h3>
                    <p>${p.desc} • ${p.trackIds.length} tracks</p>
                </div>
            </div>
        `;
    }).join('');
}

function openPlaylist(id) {
    const pl = playlists.find(p => p.id === id);
    if (!pl) return;
    const tracks = pl.trackIds.map(getTrack).filter(Boolean);
    if (tracks.length === 0) return;
    buildQueueFrom(tracks);
    state.queueIndex = 0;
    playTrack(tracks[0], true);
    showSection('home');
}

function renderLiked() {
    const likedTracks = TRACK_BASE.filter(t => state.liked.has(t.id));
    els.likedGrid.innerHTML = likedTracks.map(t => trackCardHtml(t)).join('');
    els.likedEmpty.style.display = likedTracks.length ? 'none' : 'block';
}

function renderPlayerBar() {
    if (!state.currentTrack) return;
    els.playerThumb.src = state.currentTrack.cover;
    els.playerThumb.style.background = state.currentTrack.color;
    els.playerTitle.textContent = state.currentTrack.title;
    els.playerArtist.textContent = state.currentTrack.artist;
    els.durationTimeEl.textContent = formatTime(state.duration);
    els.progressBarTrack.style.width = '0%';
    els.currentTimeEl.textContent = '0:00';
    updatePlayPauseIcon();
    updatePlayerLike();
}

function renderQueue() {
    els.queueCount.textContent = `${state.queue.length} track${state.queue.length !== 1 ? 's' : ''}`;
    els.queueList.innerHTML = state.queue.map((t,i) => `
        <div class="queue-item ${i===state.queueIndex?'playing':''}" onclick="event.stopPropagation(); playTrackTrack('${t.id}')">
            <img src="${t.cover}" alt="${t.title}" style="background:${t.color};">
            <div class="queue-item-info">
                <h4>${t.title}</h4>
                <p>${t.artist}</p>
            </div>
            <div class="queue-item-remove" onclick="event.stopPropagation(); removeFromQueue(${i})">×</div>
        </div>
    `).join('');
    els.queueEmpty.style.display = state.queue.length ? 'none' : 'block';
}

function renderAlbum(id) {
    const track = getTrack(id);
    if (!track) return;
    document.getElementById('albumTitle').textContent = track.album;
    document.getElementById('albumDetail').innerHTML = `
        <img src="${track.cover}" alt="${track.title}" class="album-cover" style="background:${track.color};">
        <div class="album-info">
            <h1>${track.album}</h1>
            <p>${track.artist}</p>
            <div class="album-actions">
                <button class="btn btn-play" onclick="playTrackTrack('${track.id}')">▶ Play</button>
                <button class="btn btn-outline" onclick="toggleLike('${track.id}', null)">♥ Like</button>
            </div>
            <div class="album-tracks">${trackCardHtml(track)}</div>
        </div>
    `;
}

// ===== Navigation =====
function showSection(sectionId) {
    els.sections.forEach(s => { s.classList.remove('active'); s.style.display = 'none'; });
    const target = document.getElementById(sectionId);
    if (target) { target.classList.add('active'); target.style.display = 'flex'; }
    els.navItems.forEach(n => n.classList.toggle('active', n.dataset.section === sectionId));
    const titles = { home:'Home', search:'Search', library:'Your Library', liked:'Liked Songs', 'create-playlist':'Create playlist', album:'Album' };
    els.sectionTitle.textContent = titles[sectionId] || 'Home';
    if (sectionId === 'home') { renderHome(); renderLiked(); }
    if (sectionId === 'library') renderLibrary();
    if (sectionId === 'liked') renderLiked();
}
els.navItems.forEach(nav => {
    nav.addEventListener('click', (e) => { e.preventDefault(); closeSearchDropdown(); showSection(nav.dataset.section); });
});

// ===== Search =====
const searchBox = document.querySelector('.search-box');
els.searchInput.addEventListener('input', (e) => {
    const q = e.target.value;
    renderSearchDropdown(q);
    renderSearch(q);
});
els.searchInput.addEventListener('focus', () => {
    if (els.searchInput.value) renderSearchDropdown(els.searchInput.value);
});
document.addEventListener('click', (e) => {
    if (!searchBox.contains(e.target)) closeSearchDropdown();
});

// ===== Playlist creation =====
function showCreatePlaylist() { showSection('create-playlist'); }
function showLibrary() { showSection('library'); }
function createPlaylist() {
    const name = document.getElementById('playlistName').value.trim();
    const desc = document.getElementById('playlistDesc').value.trim();
    if (!name) return alert('Enter a playlist name');
    const pl = {
        id: 'p' + Date.now(),
        name,
        desc: desc || 'A new playlist',
        cover: 'https://placehold.co/320x320/1ed760/fff?text=' + encodeURIComponent(name),
        trackIds: [],
    };
    playlists.push(pl);
    savePlaylists();
    document.getElementById('playlistName').value = '';
    document.getElementById('playlistDesc').value = '';
    renderLibrary();
    showSection('library');
}

// ===== Player controls =====
els.playPauseBtn.addEventListener('click', togglePlay);
els.prevBtn.addEventListener('click', prevTrack);
els.nextBtn.addEventListener('click', nextTrack);
els.shuffleBtn.addEventListener('click', toggleShuffle);
els.repeatBtn.addEventListener('click', toggleRepeat);
els.playerLikeBtn.addEventListener('click', () => { if (state.currentTrack) toggleLike(state.currentTrack.id, els.playerLikeBtn); });
els.progressBarTrack.parentElement.addEventListener('click', seek);
els.volumeSlider.addEventListener('input', (e) => setVolume(Number(e.target.value)/100));
els.volumeBtn.addEventListener('click', () => setVolume(state.volume ? 0 : 0.7));
els.queueBtn.addEventListener('click', toggleQueue);

// ===== Auth demo =====
let loggedIn = false;
els.loginBtn.addEventListener('click', () => {
    loggedIn = !loggedIn;
    if (loggedIn) { els.loginBtn.style.display = 'none'; els.profile.style.display = 'flex'; els.profileName.textContent = 'Demo User'; }
    else { els.loginBtn.style.display = 'block'; els.profile.style.display = 'none'; }
});
els.premiumBtn.addEventListener('click', () => alert('Go Premium — coming soon.'));

// ===== Install banner =====
els.installBanner.addEventListener('click', () => alert('Installable PWA coming soon.'));

// ===== Init =====
loadState();
renderHome();
