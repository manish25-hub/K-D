import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  Search,
  Download,
  X,
  Music,
  Heart,
  Share2,
  Radio,
  Disc3,
  Headphones,
  Sliders,
  ListMusic,
  Sparkles
} from 'lucide-react';

export const TELUGU_SONGS_DATA = [
  {
    id: 'pushpa-2-kissik',
    title: 'Kissik (Item Song)',
    movie: 'Pushpa 2: The Rule',
    year: '2024',
    artists: 'Devi Sri Prasad, Sublahshini',
    duration: '3:45',
    category: 'trending',
    categoryLabel: 'Mass Beat • High Voltage',
    plays: '12.4M',
    cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
    audioSrc: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
  },
  {
    id: 'devara-chuttamalle',
    title: 'Chuttamalle',
    movie: 'Devara: Part 1',
    year: '2024',
    artists: 'Anirudh Ravichander, Shilpa Rao',
    duration: '3:50',
    category: 'melody',
    categoryLabel: 'Romantic Melody • Coastal Vibe',
    plays: '45.8M',
    cover: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
    audioSrc: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
  },
  {
    id: 'devara-fear-song',
    title: 'Fear Song (All Hail The Tiger)',
    movie: 'Devara: Part 1',
    year: '2024',
    artists: 'Anirudh Ravichander',
    duration: '3:15',
    category: 'trending',
    categoryLabel: 'Bass Heavy • Action Anthem',
    plays: '28.1M',
    cover: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&auto=format&fit=crop&q=80',
    audioSrc: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
  },
  {
    id: 'kalki-theme',
    title: 'Theme of Kalki (Mahishmati to Kashi)',
    movie: 'Kalki 2898 AD',
    year: '2024',
    artists: 'Santhosh Narayanan, Gowtham Bharadwaj',
    duration: '4:10',
    category: 'devotional',
    categoryLabel: 'Epic Orchestral • Chants',
    plays: '31.5M',
    cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
    audioSrc: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
  },
  {
    id: 'guntur-kaaram-kurchi',
    title: 'Kurchi Madathapetti',
    movie: 'Guntur Kaaram',
    year: '2024',
    artists: 'Thaman S, Sri Krishna, Sahithi Chaganti',
    duration: '3:35',
    category: 'trending',
    categoryLabel: 'Spicy Dance • Super Mass',
    plays: '68.9M',
    cover: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80',
    audioSrc: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
  },
  {
    id: 'hi-nanna-samayama',
    title: 'Samayama',
    movie: 'Hi Nanna',
    year: '2023',
    artists: 'Hesham Abdul Wahab, Anurag Kulkarni',
    duration: '4:02',
    category: 'melody',
    categoryLabel: 'Soulful Melody • Acoustic',
    plays: '24.7M',
    cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
    audioSrc: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3'
  },
  {
    id: 'rrr-naatu-naatu',
    title: 'Naatu Naatu',
    movie: 'RRR',
    year: '2022',
    artists: 'M. M. Keeravani, Rahul Sipligunj, Kaala Bhairava',
    duration: '3:34',
    category: 'party',
    categoryLabel: 'Oscar Winning • High Energy Folk',
    plays: '110.2M',
    cover: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=600&auto=format&fit=crop&q=80',
    audioSrc: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3'
  },
  {
    id: 'hanuman-poolamme',
    title: 'Poolamme Pilla',
    movie: 'Hanu-Man',
    year: '2024',
    artists: 'Gowra Hari, Sai Charan',
    duration: '3:20',
    category: 'melody',
    categoryLabel: 'Village Folk Melody • Romantic',
    plays: '19.4M',
    cover: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80',
    audioSrc: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
  }
];

export function TeluguMusicPortal({ onUnlockChat, isShieldMode = false, onInstallClick, isStandalone = false }) {
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(225);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [favoriteIds, setFavoriteIds] = useState(['pushpa-2-kissik', 'devara-chuttamalle']);
  const [showQueue, setShowQueue] = useState(false);

  // Audio HTML5 ref
  const audioRef = useRef(null);

  // ── Long-Press Stealth Gateway Trigger State on Logo ──
  const [pressProgress, setPressProgress] = useState(0);
  const pressTimerRef = useRef(null);
  const progressIntervalRef = useRef(null);
  const PRESS_DURATION_MS = 2500; // 2.5 seconds hold

  const currentSong = TELUGU_SONGS_DATA[currentSongIndex] || TELUGU_SONGS_DATA[0];

  // Sync volume with audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Audio Playback Listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleEnded = () => {
      handleNextSong();
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [currentSongIndex]);

  const handlePlaySong = (index) => {
    if (index === currentSongIndex) {
      if (isPlaying) {
        audioRef.current?.pause();
        setIsPlaying(false);
      } else {
        audioRef.current?.play().catch(() => {});
        setIsPlaying(true);
      }
      return;
    }

    setCurrentSongIndex(index);
    setIsPlaying(true);
    if (audioRef.current) {
      audioRef.current.src = TELUGU_SONGS_DATA[index].audioSrc;
      audioRef.current.play().catch(() => {});
    }
  };

  const handleNextSong = () => {
    const nextIdx = (currentSongIndex + 1) % TELUGU_SONGS_DATA.length;
    setCurrentSongIndex(nextIdx);
    setIsPlaying(true);
    if (audioRef.current) {
      audioRef.current.src = TELUGU_SONGS_DATA[nextIdx].audioSrc;
      audioRef.current.play().catch(() => {});
    }
  };

  const handlePrevSong = () => {
    const prevIdx = (currentSongIndex - 1 + TELUGU_SONGS_DATA.length) % TELUGU_SONGS_DATA.length;
    setCurrentSongIndex(prevIdx);
    setIsPlaying(true);
    if (audioRef.current) {
      audioRef.current.src = TELUGU_SONGS_DATA[prevIdx].audioSrc;
      audioRef.current.play().catch(() => {});
    }
  };

  const handleSeek = (e) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const toggleFavorite = (id) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const formatSecToMin = (sec) => {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // ── Long-Press Event Handlers on Top-Left Logo ──
  const startLongPress = (e) => {
    // If multiple touches, ignore
    if (e.touches && e.touches.length > 1) return;

    setPressProgress(0);
    const startTime = Date.now();

    progressIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / PRESS_DURATION_MS) * 100));
      setPressProgress(pct);
    }, 50);

    pressTimerRef.current = setTimeout(() => {
      // Trigger subtle vibration if mobile supports it
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([40, 30, 40]);
      }
      clearInterval(progressIntervalRef.current);
      setPressProgress(100);
      onUnlockChat();
    }, PRESS_DURATION_MS);
  };

  const cancelLongPress = () => {
    if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    setPressProgress(0);
  };

  // Filter songs by Category and normal Search
  const filteredSongs = TELUGU_SONGS_DATA.filter((song) => {
    const matchesCat =
      selectedCategory === 'all' ||
      song.category === selectedCategory ||
      (selectedCategory === 'favorites' && favoriteIds.includes(song.id));
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      song.title.toLowerCase().includes(q) ||
      song.movie.toLowerCase().includes(q) ||
      song.artists.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="h-screen w-screen bg-[#070b12] text-slate-100 flex flex-col overflow-y-auto overflow-x-hidden select-none font-sans pb-28 sm:pb-32">
      {/* Hidden native HTML5 Audio player engine */}
      <audio
        ref={audioRef}
        src={currentSong.audioSrc}
        preload="metadata"
      />

      {/* ── TOP HEADER / BRAND BAR ── */}
      <header className="sticky top-0 z-40 bg-[#070b12]/95 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-6 md:px-8 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4 shadow-xl flex-nowrap w-full">
        {/* Brand with Secret Long-Press Gateway */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0 flex-nowrap">
          <div
            onMouseDown={startLongPress}
            onMouseUp={cancelLongPress}
            onMouseLeave={cancelLongPress}
            onTouchStart={startLongPress}
            onTouchEnd={cancelLongPress}
            onTouchCancel={cancelLongPress}
            title="TeluguTunes - Stream Telugu Hits"
            className="relative flex items-center gap-2 cursor-pointer group shrink-0 active:scale-95 transition-transform select-none"
          >
            {/* Visual disc icon with progress ring during long press */}
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-cyan-700 flex items-center justify-center shadow-md shadow-emerald-950/60 shrink-0 overflow-hidden">
              <Disc3 className={`w-4 h-4 sm:w-5 sm:h-5 text-white ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />

              {/* Secret countdown halo fill: only active while holding */}
              {pressProgress > 0 && (
                <div
                  className="absolute inset-0 bg-emerald-400/35 transition-all pointer-events-none"
                  style={{ height: `${pressProgress}%` }}
                />
              )}
            </div>

            <div className="flex flex-col leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base sm:text-xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 whitespace-nowrap">
                  TELUGU<span className="text-white">TUNES</span>
                </span>
                <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold rounded uppercase tracking-wider">
                  HQ
                </span>
              </div>
              <span className="hidden sm:block text-[9.5px] uppercase tracking-widest text-slate-400 font-semibold whitespace-nowrap">
                Tollywood Audio Hub
              </span>
            </div>
          </div>

          {/* Category Tabs */}
          <nav className="hidden md:flex items-center gap-4 text-xs font-medium text-slate-400 ml-4">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`hover:text-emerald-400 transition-colors ${selectedCategory === 'all' ? 'text-white font-semibold' : ''}`}
            >
              Trending Hits
            </button>
            <button
              onClick={() => setSelectedCategory('melody')}
              className={`hover:text-emerald-400 transition-colors ${selectedCategory === 'melody' ? 'text-white font-semibold' : ''}`}
            >
              Melodies
            </button>
            <button
              onClick={() => setSelectedCategory('party')}
              className={`hover:text-emerald-400 transition-colors ${selectedCategory === 'party' ? 'text-white font-semibold' : ''}`}
            >
              Party & Mass
            </button>
            <button
              onClick={() => setSelectedCategory('favorites')}
              className={`hover:text-emerald-400 transition-colors flex items-center gap-1 ${selectedCategory === 'favorites' ? 'text-white font-semibold' : ''}`}
            >
              <span>Favorites</span>
              {favoriteIds.length > 0 && (
                <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded-full text-[10px]">
                  {favoriteIds.length}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* Right Section: Search & PWA Download Button */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 max-w-[260px] sm:max-w-xs justify-end flex-nowrap shrink-0">
          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs, movies..."
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-full pl-7 sm:pl-8 pr-6 py-1 sm:py-1.5 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500/80 focus:ring-1 focus:ring-emerald-500/30 transition-all shadow-inner"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Add to Home Screen Button */}
          {!isStandalone && onInstallClick && (
            <button
              type="button"
              onClick={onInstallClick}
              title="Add TeluguTunes to Home Screen"
              className="flex-none shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-slate-800/90 hover:bg-emerald-600/30 border border-slate-700 hover:border-emerald-500/60 text-slate-300 hover:text-emerald-400 transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          )}

          <div className="flex-none shrink-0 w-7 h-7 rounded-full bg-gradient-to-tr from-teal-700 to-emerald-600 flex items-center justify-center font-bold text-[10px] text-white shadow-md border border-emerald-400/30">
            TT
          </div>
        </div>
      </header>

      {/* ── HERO BANNER: NOW PLAYING SPOTLIGHT ── */}
      <section className="relative w-full min-h-[260px] sm:min-h-[300px] flex items-end pb-8 sm:pb-10 px-4 sm:px-12 overflow-hidden border-b border-slate-800/60">
        <div className="absolute inset-0">
          <img
            src={currentSong.cover}
            alt={currentSong.title}
            className="w-full h-full object-cover object-center transform scale-105 filter brightness-[0.35] contrast-[1.15]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-[#070b12]/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070b12] via-[#070b12]/50 to-transparent" />
        </div>

        <div className="relative z-10 max-w-2xl space-y-2 sm:space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="px-2.5 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold tracking-wider uppercase flex items-center gap-1 shadow-md">
              <Sparkles size={11} />
              {currentSong.categoryLabel}
            </span>
            <span className="text-slate-400">• {currentSong.year} • {currentSong.plays} streams</span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-md">
              {currentSong.title}
            </h1>
            <p className="text-sm sm:text-base text-emerald-400 font-semibold drop-shadow-sm mt-0.5">
              {currentSong.movie} — <span className="text-slate-300 font-normal">{currentSong.artists}</span>
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => handlePlaySong(currentSongIndex)}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm rounded-full flex items-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer"
            >
              {isPlaying ? <Pause size={16} className="fill-slate-950" /> : <Play size={16} className="fill-slate-950" />}
              <span>{isPlaying ? 'Pause Song' : 'Listen Now'}</span>
            </button>

            <button
              onClick={() => toggleFavorite(currentSong.id)}
              className={`p-2.5 rounded-full border border-slate-700 bg-slate-900/80 hover:bg-slate-800 transition-colors active:scale-95 ${
                favoriteIds.includes(currentSong.id) ? 'text-rose-500 border-rose-500/40' : 'text-slate-300'
              }`}
              title="Add to Favorites"
            >
              <Heart size={16} className={favoriteIds.includes(currentSong.id) ? 'fill-rose-500' : ''} />
            </button>
          </div>
        </div>
      </section>

      {/* ── MOBILE CATEGORY PILLS ── */}
      <section className="px-4 sm:px-12 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-800/60 bg-[#070b12]/60">
        {[
          { key: 'all', label: 'All Hits' },
          { key: 'trending', label: '🔥 Trending' },
          { key: 'melody', label: '🎧 Melodies' },
          { key: 'party', label: '⚡ Mass Beats' },
          { key: 'devotional', label: '🪔 Devotional' },
          { key: 'favorites', label: '❤️ Favorites' }
        ].map((cat) => (
          <button
            key={cat.key}
            onClick={() => setSelectedCategory(cat.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              selectedCategory === cat.key
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </section>

      {/* ── SONGS LIST / GRID ── */}
      <main className="px-4 sm:px-12 py-6 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Headphones className="w-5 h-5 text-emerald-400" />
              <span>Tollywood Hot Tracks (2024 - 2026)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">High definition 320kbps Dolby master audio</p>
          </div>
          <span className="text-xs text-slate-500">{filteredSongs.length} Songs</span>
        </div>

        {/* Songs Row / Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filteredSongs.map((song) => {
            const songIndex = TELUGU_SONGS_DATA.findIndex((s) => s.id === song.id);
            const isThisPlaying = isPlaying && songIndex === currentSongIndex;
            const isThisCurrent = songIndex === currentSongIndex;

            return (
              <div
                key={song.id}
                onClick={() => handlePlaySong(songIndex)}
                className={`group relative bg-slate-900/60 hover:bg-slate-800/80 border ${
                  isThisCurrent ? 'border-emerald-500/80 bg-emerald-950/20 shadow-lg shadow-emerald-950/40' : 'border-slate-800/80'
                } rounded-xl p-3 flex flex-col justify-between transition-all duration-200 cursor-pointer hover:-translate-y-0.5`}
              >
                <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-slate-800 mb-3">
                  <img
                    src={song.cover}
                    alt={song.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 filter contrast-[1.05]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80" />

                  {/* Play Overlay Button */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                    <div className="w-11 h-11 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-xl transform scale-90 group-hover:scale-100 transition-transform">
                      {isThisPlaying ? <Pause size={20} className="fill-slate-950" /> : <Play size={20} className="fill-slate-950 ml-0.5" />}
                    </div>
                  </div>

                  {/* Top Badges */}
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 bg-black/70 backdrop-blur-xs text-[9.5px] font-bold text-emerald-400 rounded border border-emerald-500/20">
                      {song.year}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(song.id);
                    }}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 backdrop-blur-xs text-slate-300 hover:text-rose-400 transition-colors"
                  >
                    <Heart size={13} className={favoriteIds.includes(song.id) ? 'fill-rose-500 text-rose-500' : ''} />
                  </button>

                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-slate-300">
                    <span className="font-medium text-emerald-300 truncate max-w-[140px]">{song.movie}</span>
                    <span className="font-mono">{song.duration}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className={`font-bold text-sm truncate ${isThisCurrent ? 'text-emerald-400' : 'text-white'}`}>
                      {song.title}
                    </h3>
                    {isThisPlaying && (
                      <span className="flex items-center gap-0.5 h-3">
                        <span className="w-0.5 h-full bg-emerald-400 animate-pulse" />
                        <span className="w-0.5 h-2 bg-emerald-400 animate-pulse delay-75" />
                        <span className="w-0.5 h-3 bg-emerald-400 animate-pulse delay-150" />
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 truncate">{song.artists}</p>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* ── PERSISTENT BOTTOM FLOATING MUSIC PLAYER BAR ── */}
      <footer className="fixed bottom-0 left-0 right-0 z-50 bg-[#0b1118]/95 backdrop-blur-md border-t border-slate-800/90 px-3 sm:px-6 py-2.5 sm:py-3 shadow-2xl flex flex-col gap-1.5">
        {/* Scrubber Progress Bar */}
        <div className="flex items-center gap-2 w-full max-w-4xl mx-auto">
          <span className="text-[10px] font-mono text-slate-400 w-8 text-right">
            {formatSecToMin(currentTime)}
          </span>
          <input
            type="range"
            min="0"
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="flex-1 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400"
          />
          <span className="text-[10px] font-mono text-slate-400 w-8">
            {formatSecToMin(duration)}
          </span>
        </div>

        {/* Player Controls & Song Info */}
        <div className="flex items-center justify-between gap-2 max-w-7xl mx-auto w-full">
          {/* Active Song Identity */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1 max-w-[220px] sm:max-w-xs">
            <img
              src={currentSong.cover}
              alt={currentSong.title}
              className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg object-cover shrink-0 border border-slate-700/60 shadow-md ${
                isPlaying ? 'ring-1 ring-emerald-500/80' : ''
              }`}
            />
            <div className="min-w-0 flex-1">
              <h4 className="text-xs sm:text-sm font-bold text-white truncate">{currentSong.title}</h4>
              <p className="text-[10.5px] sm:text-xs text-emerald-400 truncate font-medium">
                {currentSong.movie} • <span className="text-slate-400 font-normal">{currentSong.artists}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleFavorite(currentSong.id)}
              className="text-slate-400 hover:text-rose-400 p-1 shrink-0 hidden sm:block"
            >
              <Heart size={15} className={favoriteIds.includes(currentSong.id) ? 'fill-rose-500 text-rose-500' : ''} />
            </button>
          </div>

          {/* Central Playback Buttons */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <button
              onClick={handlePrevSong}
              className="p-1.5 sm:p-2 text-slate-300 hover:text-white transition-colors cursor-pointer active:scale-95"
              title="Previous Track"
            >
              <SkipBack size={18} />
            </button>

            <button
              onClick={() => handlePlaySong(currentSongIndex)}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shadow-lg shadow-emerald-500/25 active:scale-90 transition-all cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={19} className="fill-slate-950" /> : <Play size={19} className="fill-slate-950 ml-0.5" />}
            </button>

            <button
              onClick={handleNextSong}
              className="p-1.5 sm:p-2 text-slate-300 hover:text-white transition-colors cursor-pointer active:scale-95"
              title="Next Track"
            >
              <SkipForward size={18} />
            </button>
          </div>

          {/* Volume and Extra Controls */}
          <div className="flex items-center gap-2 sm:gap-3 flex-1 justify-end max-w-[200px]">
            <button
              onClick={() => setIsMuted((p) => !p)}
              className="p-1 text-slate-400 hover:text-white transition-colors"
            >
              {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-16 sm:w-24 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500 hidden sm:block"
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
