// ===== Sportify — Spotify clone =====
// Demo audio is synthesized with the Web Audio API so no external MP3 files are needed.

const state = {
    currentTrack: null,
    isPlaying: false,
    currentTime: 0,
    duration: 30,
    volume: 0.7,
    queue: [],
    queueIndex: -1,
    audioCtx: null,
    oscillator: null,
    gainNode: null,
    analyser: null,
    rafId: null,
};

const tracks = [
    {
        id: 't1',
        title: 'Blinding Lights',
        artist: 'The Weeknd',
        album: 'After Hours',
        cover: 'https://placehold.co/400x400/1db954/fff?text=Blinding+Lights',
        color: '#1db954',
    },
    {
        id: 't2',
        title: 'Levitating',
        artist: 'Dua Lipa',
        album: 'Future Nostalgia',
        cover: 'https://placehold.co/400x400/1ed760/fff?text=Levitating',
        color: '#1ed760',
    },
    {
        id: 't3',
        title: 'Stay',
        artist: 'The Kid LAROI, Justin Bieber',
        album: 'F*ck Love 3: Over You',
        cover: 'https://placehold.co/400x400/000000/fff?text=Stay',
        color: '#000000',
    },
    {
        id: 't4',
        title: 'good 4 u',
        artist: 'Olivia Rodrigo',
        album: 'SOUR',
        cover: 'https://placehold.co/400x400/191414/fff?text=good+4+u',
        color: '#191414',
    },
    {
        id: 't5',
        title: 'Peaches',
        artist: 'Justin Bieber',
        album: 'Justice',
        cover: 'https://placehold.co/400x400/ff6b6b/fff?text=Peaches',
        color: '#ff6b6b',
    },
    {
        id: 't6',
        title: 'Save Your Tears',
        artist: 'The Weeknd',
        album: 'After Hours',
        cover: 'https://placehold.co/400x400/4caf50/fff?text=Save+Your+Tears',
        color: '#4caf50',
    },
];

const playlists = [
    {
        id: 'p1',
        name: 'Daily Mix 1',
        desc: 'Your favorite tracks',
        cover: 'https://placehold.co/400x400/1db954/fff?text=Daily+Mix+1',
        tracks: [tracks[0], tracks[5]],
    },
    {
        id: 'p2',
        name: 'Chill Vibes',
        desc: 'Relaxing beats',
        cover: 'https://placehold.co/400x400/191414/fff?text=Chill+Vibes',
        tracks: [tracks[2], tracks[3]],
    },
    {
        id: 'p3',
        name: 'Workout',
        desc: 'High energy',
        cover: 'https://placehold.co/400x400/1ed760/fff?text=Workout',
        tracks: [tracks[1], tracks[4]],
    },
];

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
    playerBar: document.getElementById('playerBar'),
    playerThumb: document.getElementById('playerThumb'),
    playerTitle: document.getElementById('playerTitle'),
    playerArtist: document.getElementById('playerArtist'),
    progressBarFill: document.getElementById('progressBar'),
    currentTimeEl: document.getElementById('currentTime'),
    durationTimeEl: document.getElementById('durationTime'),
    playPauseBtn: document.getElementById('playPauseBtn'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    likeBtn: document.getElementById('likeBtn'),
    volumeBtn: document.getElementById('volumeBtn'),
    volumeSlider: document.getElementById('volumeSlider'),
    queuePanel: document.getElementById('queuePanel'),
    overlay: document.getElementById('overlay'),
    queueList: document.getElementById('queueList'),
    loginBtn: document.getElementById('loginBtn'),
    profile: document.getElementById('profile'),
    profileName: document.getElementById('profileName'),
    installBanner: document.getElementById('installBanner'),
};

// ===== Audio (Web Audio API synthesis) =====
function initAudio() {
    if (state.audioCtx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    state.audioCtx = new Ctx();
    state.gainNode = state.audioCtx.createGain();
    state.gainNode.gain.value = state.volume;
    state.analyser = state.audioCtx.createAnalyser();
    state.gainNode.connect(state.analyser);
    state.analyser.connect(state.audioCtx.destination);
}

function noteFrequency(note) {
    const notes = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.00, A: 440.00, B: 493.88 };
    return notes[note] || 440;
}

function startTone() {
    if (!state.audioCtx) initAudio();
    if (state.audioCtx.state === 'suspended') state.audioCtx.resume();

    stopTone();

    state.oscillator = state.audioCtx.createOscillator();
    const base = noteFrequency('E') * (1 + Math.random() * 0.2);
    state.oscillator.frequency.setValueAtTime(base, state.audioCtx.currentTime);
    state.oscillator.type = 'square';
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
        state.queue = [track];
        state.queueIndex = 0;
    }

    renderPlayerBar();
    renderQueue();
    startTone();
    startProgressTick();
    updatePlayPauseIcon();
    els.playerBar.style.display = 'flex';
}

function togglePlay() {
    if (!state.currentTrack) {
        playTrack(tracks[0]);
        return;
    }
    state.isPlaying = !state.isPlaying;
    if (state.isPlaying) startTone();
    else stopTone();
    updatePlayPauseIcon();
    startProgressTick();
}

function updatePlayPauseIcon() {
    els.playPauseBtn.textContent = state.isPlaying ? '⏸' : '▶';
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
            els.progressBarFill.style.width = `${(state.currentTime / state.duration) * 100}%`;
            els.currentTimeEl.textContent = formatTime(state.currentTime);
        }
        state.rafId = requestAnimationFrame(tick);
    }
    tick();
}

function nextTrack() {
    if (!state.queue.length) return;
    const nextIndex = (state.queueIndex + 1) % state.queue.length;
    state.queueIndex = nextIndex;
    playTrack(state.queue[nextIndex], true);
}

function prevTrack() {
    if (!state.queue.length) return;
    const prevIndex = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
    state.queueIndex = prevIndex;
    playTrack(state.queue[prevIndex], true);
}

function seek(e) {
    if (!state.currentTrack) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    state.currentTime = pct * state.duration;
    els.progressBarFill.style.width = `${pct * 100}%`;
    els.currentTimeEl.textContent = formatTime(state.currentTime);
}

function toggleLike() {
    els.likeBtn.classList.toggle('liked');
    els.likeBtn.style.color = els.likeBtn.classList.contains('liked') ? '#ff4757' : '';
}

// ===== Rendering =====
function renderTrackCard(track, extraCls = '') {
    return `
        <div class="track-card ${extraCls}" onclick="playTrackTrack('${track.id}')">
            <img src="${track.cover}" alt="${track.title}" style="background:${track.color};">
            <div class="track-info">
                <h3>${track.title}</h3>
                <p>${track.artist}</p>
                <div class="track-meta">${track.album}</div>
            </div>
        </div>
    `;
}

function playTrackTrack(id) {
    const track = tracks.find(t => t.id === id);
    if (track) playTrack(track);
}

function renderHome() {
    els.recentlyPlayedGrid.innerHTML = tracks.slice(0, 4).map(t => renderTrackCard(t, 'recent')).join('');
    els.topChartsGrid.innerHTML = tracks.map(t => renderTrackCard(t, 'chart')).join('');
}

function renderSearch(query = '') {
    const filtered = query
        ? tracks.filter(t => t.title.toLowerCase().includes(query.toLowerCase()) || t.artist.toLowerCase().includes(query.toLowerCase()))
        : tracks;
    els.searchGrid.innerHTML = filtered.map(t => renderTrackCard(t)).join('');
}

function renderLibrary() {
    els.playlistList.innerHTML = playlists.map(p => `
        <div class="playlist-item" onclick="playPlaylist('${p.id}')">
            <img src="${p.cover}" alt="${p.name}" style="background:${tracks.find(t=>t.id===p.tracks[0].id)?.color||'#1db954'};">
            <div>
                <h3>${p.name}</h3>
                <p>${p.desc} • ${p.tracks.length} tracks</p>
            </div>
        </div>
    `).join('');
}

function renderPlayerBar() {
    if (!state.currentTrack) return;
    els.playerThumb.src = state.currentTrack.cover;
    els.playerThumb.style.background = state.currentTrack.color;
    els.playerTitle.textContent = state.currentTrack.title;
    els.playerArtist.textContent = state.currentTrack.artist;
    els.durationTimeEl.textContent = formatTime(state.duration);
    els.progressBarFill.style.width = '0%';
    els.currentTimeEl.textContent = '0:00';
    updatePlayPauseIcon();
}

function renderQueue() {
    els.queueList.innerHTML = state.queue.map((t, i) => `
        <div class="queue-item ${i === state.queueIndex ? 'playing' : ''}" onclick="playTrackTrack('${t.id}')">
            <img src="${t.cover}" alt="${t.title}" style="background:${t.color};">
            <div class="queue-item-info">
                <h4>${t.title}</h4>
                <p>${t.artist}</p>
            </div>
        </div>
    `).join('');
}

function playPlaylist(id) {
    const pl = playlists.find(p => p.id === id);
    if (!pl) return;
    state.queue = [...pl.tracks];
    state.queueIndex = 0;
    playTrack(pl.tracks[0], true);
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

    const titles = { home: 'Home', search: 'Search', library: 'Your Library', 'create-playlist': 'Create playlist' };
    els.sectionTitle.textContent = titles[sectionId] || 'Home';

    if (sectionId === 'home') renderHome();
    if (sectionId === 'library') renderLibrary();
}

els.navItems.forEach(nav => {
    nav.addEventListener('click', (e) => {
        e.preventDefault();
        showSection(nav.dataset.section);
    });
});

// ===== Search =====
els.searchInput.addEventListener('input', (e) => {
    const q = e.target.value;
    renderSearch(q);
    if (q) {
        els.searchResults.style.display = 'block';
    } else {
        els.searchResults.style.display = 'none';
    }
});

els.searchInput.addEventListener('focus', () => {
    if (els.searchInput.value) els.searchResults.style.display = 'block';
});

document.addEventListener('click', (e) => {
    if (!els.searchBox.contains(e.target)) {
        els.searchResults.style.display = 'none';
    }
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
        tracks: [],
    };
    playlists.push(pl);
    document.getElementById('playlistName').value = '';
    document.getElementById('playlistDesc').value = '';
    renderLibrary();
    showSection('library');
}

// ===== Player controls =====
els.playPauseBtn.addEventListener('click', togglePlay);
els.prevBtn.addEventListener('click', prevTrack);
els.nextBtn.addEventListener('click', nextTrack);
els.likeBtn.addEventListener('click', toggleLike);
els.progressBarFill.parentElement.addEventListener('click', seek);
els.volumeSlider.addEventListener('input', (e) => setVolume(Number(e.target.value) / 100));
els.volumeBtn.addEventListener('click', () => setVolume(state.volume ? 0 : 0.7));

function toggleQueue() {
    const show = els.queuePanel.style.display === 'none';
    els.queuePanel.style.display = show ? 'flex' : 'none';
    els.overlay.style.display = show ? 'block' : 'none';
}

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

// ===== Install banner (PWA hint) =====
els.installBanner.addEventListener('click', () => {
    alert('Installable PWA coming soon.');
});

// ===== Init =====
renderHome();
