// ===== Sportify — Spotify clone (complete) =====
// All audio is synthesized with the Web Audio API — no external MP3 files needed.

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
    oscillator: null,
    gainNode: null,
    rafId: null,
};

const tracks = [
    {
        id: 't1', title: 'Blinding Lights', artist: 'The Weeknd',
        album: 'After Hours', cover: 'https://placehold.co/400x400/1db954/fff?text=Blinding+Lights', color: '#1db954',
        baseFreq: 329.63, pattern: 'E',
    },
    {
        id: 't2', title: 'Levitating', artist: 'Dua Lipa',
        album: 'Future Nostalgia', cover: 'https://placehold.co/400x400/1ed760/fff?text=Levitating', color: '#1ed760',
        baseFreq: 261.63, pattern: 'C',
    },
    {
        id: 't3', title: 'Stay', artist: 'The Kid LAROI, Justin Bieber',
        album: 'F*ck Love 3: Over You', cover: 'https://placehold.co/400x400/000000/fff?text=Stay', color: '#000000',
        baseFreq: 392.00, pattern: 'G',
    },
    {
        id: 't4', title: 'good 4 u', artist: 'Olivia Rodrigo',
        album: 'SOUR', cover: 'https://placehold.co/400x400/191414/fff?text=good+4+u', color: '#191414',
        baseFreq: 349.23, pattern: 'F',
    },
    {
        id: 't5', title: 'Peaches', artist: 'Justin Bieber',
        album: 'Justice', cover: 'https://placehold.co/400x400/ff6b6b/fff?text=Peaches', color: '#ff6b6b',
        baseFreq: 440.00, pattern: 'A',
    },
    {
        id: 't6', title: 'Save Your Tears', artist: 'The Weeknd',
        album: 'After Hours', cover: 'https://placehold.co/400x400/4caf50/fff?text=Save+Your+Tears', color: '#4caf50',
        baseFreq: 293.66, pattern: 'D',
    },
    {
        id: 't7', title: 'Stayin Alive', artist: 'Bee Gees',
        album: 'Saturday Night Fever', cover: 'https://placehold.co/400x400/9c27b0/fff?text=Stayin+Alive', color: '#9c27b0',
        baseFreq: 329.63, pattern: 'E',
    },
    {
        id: 't8', title: 'Watermelon Sugar', artist: 'Harry Styles',
        album: 'Fine Line', cover: 'https://placehold.co/400x400/ff9800/fff?text=Watermelon+Sugar', color: '#ff9800',
        baseFreq: 261.63, pattern: 'C',
    },
];

const DEFAULT_PLAYLISTS = [
    {
        id: 'p1', name: 'Daily Mix 1', desc: 'Your favorite tracks',
        cover: 'https://placehold.co/400x400/1db954/fff?text=Daily+Mix+1',
        trackIds: ['t1', 't6'],
    },
    {
        id: 'p2', name: 'Chill Vibes', desc: 'Relaxing beats',
        cover: 'https://placehold.co/400x400/191414/fff?text=Chill+Vibes',
        trackIds: ['t3', 't4'],
    },
    {
        id: 'p3', name: 'Workout', desc: 'High energy',
        cover: 'https://placehold.co/400x400/1ed760/fff?text=Workout',
        trackIds: ['t2', 't5'],
    },
];

let playlists = [];
let searchBox, searchResultsEl;

// ===== DOM elements =====
const els = {
    navItems: document.querySelectorAll('.nav-item'),
    sections: document.querySelectorAll('.content-section'),
    sectionTitle: document.getElementById('sectionTitle'),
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

// ===== Persistence =====
function loadState() {
    try {
        const rawPl = localStorage.getItem(STORAGE_KEY_PLAYLISTS);
        if (rawPl) playlists = JSON.parse(rawPl);
        else playlists = DEFAULT_PLAYLISTS.map(p => ({ ...p }));

        const rawLiked = localStorage.getItem(STORAGE_KEY_LIKED);
        if (rawLiked) {
            const arr = JSON.parse(rawLiked);
            arr.forEach(id => state.liked.add(id));
        }
    } catch (e) {
        playlists = DEFAULT_PLAYLISTS.map(p => ({ ...p }));
    }
}

function savePlaylists() {
    localStorage.setItem(STORAGE_KEY_PLAYLISTS, JSON.stringify(playlists));
}

function saveLiked() {
    localStorage.setItem(STORAGE_KEY_LIKED, JSON.stringify([...state.liked]));
}

// ===== Audio (Web Audio API synthesis) =====
function initAudio() {
    if (state.audioCtx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    state.audioCtx = new Ctx();
    state.gainNode = state.audioCtx.createGain();
    state.gainNode.gain.value = state.volume;
    state.gainNode.connect(state.audioCtx.destination);
}

const NOTE_FREQ = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.00, A: 440.00, B: 493.88 };

function startTone(track) {
    if (!state.audioCtx) initAudio();
    if (state.audioCtx.state === 'suspended') state.audioCtx.resume();
    stopTone();

    state.oscillator = state.audioCtx.createOscillator();
    const base = NOTE_FREQ[track.pattern] || 440;
    // Vary waveform & detune per track so each song sounds distinct
    const type = ['sine', 'square', 'sawtooth', 'triangle'][
        tracks.findIndex(t => t.id === track.id) % 4
    ];
    state.oscillator.type = type;
    state.oscillator.frequency.setValueAtTime(base, state.audioCtx.currentTime);

    // Add a subtle melody modulation
    const now = state.audioCtx.currentTime;
    state.oscillator.frequency.exponentialRampToValueAtTime(base * 1.25, now + 4);
    state.oscillator.frequency.exponentialRampToValueAtTime(base, now + 8);

    state.oscillator.connect(state.gainNode);
    state.oscillator.start();
}

function stopTone() {
    if (state.oscillator) {
        try { state.oscillator.stop(); } catch (e) {}
        state.oscillator.disconnect();
        state.oscillator = null;
    }
}

function setVolume(v) {
    state.volume = Math.max(0, Math.min(1, v));
    if (state.gainNode) state.gainNode.gain.value = state.volume;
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
function playTrack(track, fromQueue = false) {
    state.currentTrack = track;
    state.isPlaying = true;
    state.currentTime = 0;
    state.duration = 30;

    if (!fromQueue) {
        buildQueueFrom([track]);
        state.queueIndex = 0;
    }

    renderPlayerBar();
    renderQueue();
    startTone(track);
    startProgressTick();
    updatePlayPauseIcon();
    updatePlayerLike();
    els.playerBar.style.display = 'flex';
}

function buildQueueFrom(trackIdsOrTracks) {
    const list = trackIdsOrTracks.map(t => (typeof t === 'string' ? getTrack(t) : t)).filter(Boolean);
    state.queue = list;
    state.queueIndex = state.queue.length > 0 ? 0 : -1;
}

function getTrack(id) {
    return tracks.find(t => t.id === id) || null;
}

function togglePlay() {
    if (!state.currentTrack) {
        playTrack(tracks[0]);
        return;
    }
    state.isPlaying = !state.isPlaying;
    if (state.isPlaying) startTone(state.currentTrack);
    else stopTone();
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
            state.currentTime += 1 / 60;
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
    if (state.shuffle) {
        nextIndex = Math.floor(Math.random() * state.queue.length);
    } else {
        nextIndex = (state.queueIndex + 1) % state.queue.length;
    }
    state.queueIndex = nextIndex;
    playTrack(state.queue[nextIndex], true);
}

function prevTrack() {
    if (!state.queue.length) return;
    if (state.currentTime > 3) {
        // Restart current track
        playTrack(state.currentTrack, true);
        return;
    }
    let prevIndex;
    if (state.shuffle) {
        prevIndex = Math.floor(Math.random() * state.queue.length);
    } else {
        prevIndex = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
    }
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
    renderHome(); // refresh like states on cards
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
        stopTone();
        els.playerBar.style.display = 'none';
        updatePlayPauseIcon();
    } else if (state.queueIndex >= 0 && state.queue[state.queueIndex]) {
        // keep current if still in queue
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

// ===== Rendering =====
function trackCardHtml(track, extraCls = '') {
    const liked = state.liked.has(track.id);
    return `
        <div class="track-card ${extraCls}">
            <img src="${track.cover}" alt="${track.title}" style="background:${track.color};">
            <button class="like-btn ${liked ? 'liked' : ''}" onclick="event.stopPropagation(); toggleLike('${track.id}', this)">
                ${liked ? '♥' : '♡'}
            </button>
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
    els.recentlyPlayedGrid.innerHTML = tracks.slice(0, 4).map(t => trackCardHtml(t, 'recent')).join('');
    els.topChartsGrid.innerHTML = tracks.map(t => trackCardHtml(t, 'chart')).join('');
}

function renderSearch(query = '') {
    const filtered = query
        ? tracks.filter(t =>
            t.title.toLowerCase().includes(query.toLowerCase()) ||
            t.artist.toLowerCase().includes(query.toLowerCase()) ||
            t.album.toLowerCase().includes(query.toLowerCase())
        )
        : tracks;
    els.searchGrid.innerHTML = filtered.map(t => trackCardHtml(t)).join('');
}

function renderSearchDropdown(query) {
    if (!query) {
        searchResultsEl.style.display = 'none';
        return;
    }
    const filtered = tracks.filter(t =>
        t.title.toLowerCase().includes(query.toLowerCase()) ||
        t.artist.toLowerCase().includes(query.toLowerCase())
    );
    if (filtered.length === 0) {
        searchResultsEl.style.display = 'none';
        return;
    }
    searchResultsEl.innerHTML = filtered.map(t => `
        <div class="search-result-item" onclick="event.stopPropagation(); playTrackTrack('${t.id}'); closeSearchDropdown()">
            <img src="${t.cover}" alt="${t.title}" style="background:${t.color};">
            <div>
                <h4>${t.title}</h4>
                <p>${t.artist}</p>
            </div>
        </div>
    `).join('');
    searchResultsEl.style.display = 'block';
}

function closeSearchDropdown() {
    searchResultsEl.style.display = 'none';
}

function renderLibrary() {
    els.playlistList.innerHTML = playlists.map(p => {
        const firstTrack = getTrack(p.trackIds[0]);
        const color = firstTrack ? firstTrack.color : '#1db954';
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
    const trackObjs = pl.trackIds.map(getTrack).filter(Boolean);
    if (trackObjs.length === 0) return;
    buildQueueFrom(trackObjs);
    state.queueIndex = 0;
    playTrack(trackObjs[0], true);
    showSection('home');
}

function renderLiked() {
    const likedTracks = tracks.filter(t => state.liked.has(t.id));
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
    els.queueList.innerHTML = state.queue.map((t, i) => `
        <div class="queue-item ${i === state.queueIndex ? 'playing' : ''}">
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
            <div class="album-tracks">
                ${trackCardHtml(track)}
            </div>
        </div>
    `;
}

// ===== Navigation =====
function showSection(sectionId) {
    els.sections.forEach(s => {
        s.classList.remove('active');
        s.style.display = 'none';
    });
    const target = document.getElementById(sectionId);
    if (target) {
        target.classList.add('active');
        target.style.display = 'flex';
    }
    els.navItems.forEach(n => {
        n.classList.toggle('active', n.dataset.section === sectionId);
    });

    const titles = {
        home: 'Home', search: 'Search', library: 'Your Library',
        liked: 'Liked Songs', 'create-playlist': 'Create playlist', album: 'Album',
    };
    els.sectionTitle.textContent = titles[sectionId] || 'Home';

    if (sectionId === 'home') {
        renderHome();
        renderLiked();
    }
    if (sectionId === 'library') renderLibrary();
    if (sectionId === 'liked') renderLiked();
}

els.navItems.forEach(nav => {
    nav.addEventListener('click', (e) => {
        e.preventDefault();
        closeSearchDropdown();
        showSection(nav.dataset.section);
    });
});

// ===== Search =====
searchBox = document.querySelector('.search-box');
searchResultsEl = els.searchResults;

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
function showCreatePlaylist() {
    showSection('create-playlist');
}

function showLibrary() {
    showSection('library');
}

function createPlaylist() {
    const name = document.getElementById('playlistName').value.trim();
    const desc = document.getElementById('playlistDesc').value.trim();
    if (!name) return alert('Enter a playlist name');
    const pl = {
        id: 'p' + Date.now(),
        name,
        desc: desc || 'A new playlist',
        cover: 'https://placehold.co/400x400/1ed760/fff?text=' + encodeURIComponent(name),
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
els.playerLikeBtn.addEventListener('click', () => {
    if (state.currentTrack) toggleLike(state.currentTrack.id, els.playerLikeBtn);
});
els.progressBarTrack.parentElement.addEventListener('click', seek);
els.volumeSlider.addEventListener('input', (e) => setVolume(Number(e.target.value) / 100));
els.volumeBtn.addEventListener('click', () => setVolume(state.volume ? 0 : 0.7));
els.queueBtn.addEventListener('click', toggleQueue);

// ===== Auth (demo) =====
let loggedIn = false;
els.loginBtn.addEventListener('click', () => {
    loggedIn = !loggedIn;
    if (loggedIn) {
        els.loginBtn.style.display = 'none';
        els.profile.style.display = 'flex';
        els.profileName.textContent = 'Demo User';
    } else {
        els.loginBtn.style.display = 'block';
        els.profile.style.display = 'none';
    }
});

els.premiumBtn.addEventListener('click', () => alert('Go Premium — coming soon.'));

// ===== Install banner (PWA hint) =====
els.installBanner.addEventListener('click', () => {
    alert('Installable PWA coming soon.');
});

// ===== Init =====
loadState();
renderHome();
