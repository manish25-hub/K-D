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
  Heart,
  Disc3,
  Headphones,
  Sparkles,
  Flame,
  Radio,
  Music2,
  Share2,
  Check
} from 'lucide-react';

export const TELUGU_SONGS_DATA = [
  {
    id: 'pushpa-2-kissik',
    title: 'Kissik',
    movie: 'Pushpa 2: The Rule',
    year: '2024',
    artists: 'Devi Sri Prasad, Sublahshini',
    duration: '0:34',
    category: 'trending',
    categoryLabel: 'Mass Beat • High Voltage',
    plays: '42.8M',
    tag: '#1 TRENDING',
    gradient: 'from-amber-600 via-rose-700 to-purple-900',
    cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
    audioSrc: '/audio/kissik.wav'
  },
  {
    id: 'devara-chuttamalle',
    title: 'Chuttamalle',
    movie: 'Devara: Part 1',
    year: '2024',
    artists: 'Anirudh Ravichander, Shilpa Rao',
    duration: '0:48',
    category: 'melody',
    categoryLabel: 'Romantic Melody • Coastal Vibe',
    plays: '85.2M',
    tag: 'ALL-TIME HIT',
    gradient: 'from-teal-600 via-cyan-700 to-blue-900',
    cover: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
    audioSrc: '/audio/chuttamalle.wav'
  },
  {
    id: 'devara-fear-song',
    title: 'Fear Song (All Hail The Tiger)',
    movie: 'Devara: Part 1',
    year: '2024',
    artists: 'Anirudh Ravichander',
    duration: '0:36',
    category: 'trending',
    categoryLabel: 'Bass Heavy • Action Anthem',
    plays: '39.1M',
    tag: 'EXPLOSIVE',
    gradient: 'from-rose-700 via-red-800 to-black',
    cover: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&auto=format&fit=crop&q=80',
    audioSrc: '/audio/fear-song.wav'
  },
  {
    id: 'kalki-theme',
    title: 'Theme of Kalki (Mahishmati to Kashi)',
    movie: 'Kalki 2898 AD',
    year: '2024',
    artists: 'Santhosh Narayanan, Gowtham Bharadwaj',
    duration: '0:55',
    category: 'devotional',
    categoryLabel: 'Epic Orchestral • Chants',
    plays: '51.4M',
    tag: 'MYTHOLOGICAL',
    gradient: 'from-yellow-600 via-amber-800 to-stone-950',
    cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
    audioSrc: '/audio/kalki-theme.wav'
  },
  {
    id: 'guntur-kaaram-kurchi',
    title: 'Kurchi Madathapetti',
    movie: 'Guntur Kaaram',
    year: '2024',
    artists: 'Thaman S, Sri Krishna, Sahithi Chaganti',
    duration: '0:33',
    category: 'trending',
    categoryLabel: 'Spicy Dance • Super Mass',
    plays: '94.6M',
    tag: 'BLOCKBUSTER',
    gradient: 'from-orange-600 via-red-700 to-zinc-900',
    cover: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80',
    audioSrc: '/audio/kurchi.wav'
  },
  {
    id: 'hi-nanna-samayama',
    title: 'Samayama',
    movie: 'Hi Nanna',
    year: '2023',
    artists: 'Hesham Abdul Wahab, Anurag Kulkarni',
    duration: '0:52',
    category: 'melody',
    categoryLabel: 'Soulful Melody • Acoustic',
    plays: '38.7M',
    tag: 'FEEL GOOD',
    gradient: 'from-indigo-600 via-purple-700 to-slate-900',
    cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
    audioSrc: '/audio/samayama.wav'
  },
  {
    id: 'rrr-naatu-naatu',
    title: 'Naatu Naatu',
    movie: 'RRR',
    year: '2022',
    artists: 'M. M. Keeravani, Rahul Sipligunj, Kaala Bhairava',
    duration: '0:30',
    category: 'party',
    categoryLabel: 'Oscar Winning • High Energy Folk',
    plays: '150.8M',
    tag: 'OSCAR WINNER',
    gradient: 'from-emerald-600 via-amber-600 to-stone-900',
    cover: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=600&auto=format&fit=crop&q=80',
    audioSrc: '/audio/naatu-naatu.wav'
  },
  {
    id: 'hanuman-poolamme',
    title: 'Poolamme Pilla',
    movie: 'Hanu-Man',
    year: '2024',
    artists: 'Gowra Hari, Sai Charan',
    duration: '0:45',
    category: 'melody',
    categoryLabel: 'Village Folk Melody • Romantic',
    plays: '29.3M',
    tag: 'SWEET MELODY',
    gradient: 'from-lime-600 via-teal-700 to-slate-900',
    cover: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80',
    audioSrc: '/audio/poolamme.wav'
  }
];

export function TeluguMusicPortal({ onUnlockChat, isShieldMode = false, onInstallClick, isStandalone = false }) {
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(34);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [favoriteIds, setFavoriteIds] = useState(['pushpa-2-kissik', 'devara-chuttamalle', 'guntur-kaaram-kurchi']);
  const [shareToast, setShareToast] = useState('');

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

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
    };
  }, [currentSongIndex]);

  const handlePlaySong = (index) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (index === currentSongIndex) {
      if (isPlaying) {
        audio.pause();
      } else {
        audio.play().catch(err => console.log('Audio play error:', err));
      }
      return;
    }

    setCurrentSongIndex(index);
    audio.src = TELUGU_SONGS_DATA[index].audioSrc;
    audio.currentTime = 0;
    audio.play().catch(err => console.log('Audio switch error:', err));
  };

  const handleNextSong = () => {
    const nextIdx = (currentSongIndex + 1) % TELUGU_SONGS_DATA.length;
    setCurrentSongIndex(nextIdx);
    const audio = audioRef.current;
    if (audio) {
      audio.src = TELUGU_SONGS_DATA[nextIdx].audioSrc;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  };

  const handlePrevSong = () => {
    const prevIdx = (currentSongIndex - 1 + TELUGU_SONGS_DATA.length) % TELUGU_SONGS_DATA.length;
    setCurrentSongIndex(prevIdx);
    const audio = audioRef.current;
    if (audio) {
      audio.src = TELUGU_SONGS_DATA[prevIdx].audioSrc;
      audio.currentTime = 0;
      audio.play().catch(() => {});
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

  const handleShare = (songTitle) => {
    setShareToast(`Link copied for ${songTitle}`);
    setTimeout(() => setShareToast(''), 3000);
  };

  const formatSecToMin = (sec) => {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // ── Long-Press Event Handlers on Top-Left Logo ──
  const startLongPress = (e) => {
    if (e.touches && e.touches.length > 1) return;

    setPressProgress(0);
    const startTime = Date.now();

    progressIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / PRESS_DURATION_MS) * 100));
      setPressProgress(pct);
    }, 40);

    pressTimerRef.current = setTimeout(() => {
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
    <div className="h-screen w-screen bg-[#070b10] text-slate-100 flex flex-col overflow-y-auto overflow-x-hidden select-none font-sans pb-32 sm:pb-36">
      {/* Native HTML5 Audio Element */}
      <audio
        ref={audioRef}
        src={currentSong.audioSrc}
        preload="auto"
      />

      {/* Share Toast */}
      {shareToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-slate-950 font-bold text-xs px-4 py-2 rounded-full shadow-2xl flex items-center gap-1.5 animate-in fade-in slide-in-from-top-2">
          <Check size={14} className="stroke-[3]" />
          <span>{shareToast}</span>
        </div>
      )}

      {/* ── TOP HEADER / BRAND BAR ── */}
      <header className="sticky top-0 z-40 bg-[#070b10]/95 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-6 md:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4 shadow-xl flex-nowrap w-full">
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
            className="relative flex items-center gap-2.5 cursor-pointer group shrink-0 active:scale-95 transition-transform select-none"
          >
            {/* Custom SVG logo with animated glow ring */}
            <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 p-0.5 shadow-lg shadow-emerald-500/25 shrink-0 overflow-hidden">
              <div className="w-full h-full bg-[#05171a] rounded-[14px] flex items-center justify-center relative overflow-hidden">
                <Disc3 className={`w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '3.5s' }} />

                {/* Secret long-press charging indicator */}
                {pressProgress > 0 && (
                  <div
                    className="absolute inset-0 bg-emerald-400/40 transition-all pointer-events-none"
                    style={{ height: `${pressProgress}%` }}
                  />
                )}
              </div>
            </div>

            <div className="flex flex-col leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base sm:text-xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 whitespace-nowrap">
                  TELUGU<span className="text-white">TUNES</span>
                </span>
                <span className="px-1.5 py-0.2 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[9px] font-extrabold rounded uppercase tracking-wider">
                  FLAC
                </span>
              </div>
              <span className="hidden sm:block text-[9.5px] uppercase tracking-widest text-slate-400 font-semibold whitespace-nowrap">
                Tollywood Audio Master
              </span>
            </div>
          </div>

          {/* Category Tabs */}
          <nav className="hidden md:flex items-center gap-4 text-xs font-medium text-slate-400 ml-4">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`hover:text-emerald-400 transition-colors ${selectedCategory === 'all' ? 'text-white font-bold' : ''}`}
            >
              Trending Hits
            </button>
            <button
              onClick={() => setSelectedCategory('melody')}
              className={`hover:text-emerald-400 transition-colors ${selectedCategory === 'melody' ? 'text-white font-bold' : ''}`}
            >
              Melodies
            </button>
            <button
              onClick={() => setSelectedCategory('party')}
              className={`hover:text-emerald-400 transition-colors ${selectedCategory === 'party' ? 'text-white font-bold' : ''}`}
            >
              Mass Beats
            </button>
            <button
              onClick={() => setSelectedCategory('favorites')}
              className={`hover:text-emerald-400 transition-colors flex items-center gap-1 ${selectedCategory === 'favorites' ? 'text-white font-bold' : ''}`}
            >
              <span>Favorites</span>
              {favoriteIds.length > 0 && (
                <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded-full text-[10px] font-bold">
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
              placeholder="Search Telugu songs..."
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-full pl-7 sm:pl-8 pr-6 py-1 sm:py-1.5 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-all shadow-inner"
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

          <div className="flex-none shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-teal-600 to-emerald-500 flex items-center justify-center font-bold text-[10.5px] sm:text-xs text-slate-950 shadow-md border border-emerald-400/40">
            TT
          </div>
        </div>
      </header>

      {/* ── HERO BANNER: SPOTLIGHT NOW PLAYING ── */}
      <section className="relative w-full min-h-[300px] sm:min-h-[340px] flex items-end pb-8 sm:pb-10 px-4 sm:px-12 overflow-hidden border-b border-slate-800/60">
        {/* Dynamic Gradient Backdrop */}
        <div className={`absolute inset-0 bg-gradient-to-br ${currentSong.gradient} opacity-40`} />
        
        {/* Cover Art Backdrop with Smooth Vignette */}
        <div className="absolute inset-0">
          <img
            src={currentSong.cover}
            alt={currentSong.title}
            className="w-full h-full object-cover object-center transform scale-110 filter brightness-[0.28] contrast-[1.2] blur-[2px]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b10] via-[#070b10]/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070b10] via-[#070b10]/50 to-transparent" />
        </div>

        {/* Featured Content Layout */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6 w-full max-w-5xl">
          {/* Square Album Vinyl Preview */}
          <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden shadow-2xl border-2 border-emerald-500/40 shrink-0 group">
            <img
              src={currentSong.cover}
              alt={currentSong.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <div className={`w-10 h-10 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-xl ${isPlaying ? 'scale-110' : ''}`}>
                {isPlaying ? <Pause size={18} className="fill-slate-950" /> : <Play size={18} className="fill-slate-950 ml-0.5" />}
              </div>
            </div>
            {/* Tag Badge */}
            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-black/80 backdrop-blur-xs text-[9px] font-black text-emerald-300 rounded uppercase tracking-wider">
              {currentSong.tag}
            </span>
          </div>

          {/* Song Metadata Details */}
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-2.5 py-0.5 bg-emerald-600/90 text-white rounded text-[10px] font-bold tracking-wider uppercase flex items-center gap-1 shadow-md">
                <Flame size={12} className="text-amber-300" />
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
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm rounded-full flex items-center gap-2 shadow-lg shadow-emerald-500/30 active:scale-95 transition-all cursor-pointer"
              >
                {isPlaying ? <Pause size={17} className="fill-slate-950" /> : <Play size={17} className="fill-slate-950" />}
                <span>{isPlaying ? 'Pause Audio' : 'Play Song'}</span>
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

              <button
                onClick={() => handleShare(currentSong.title)}
                className="p-2.5 rounded-full border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-300 transition-colors active:scale-95"
                title="Share Song"
              >
                <Share2 size={16} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── MOBILE CATEGORY PILLS ── */}
      <section className="px-4 sm:px-12 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-800/60 bg-[#070b10]/60">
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
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              selectedCategory === cat.key
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25'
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
            <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
              <Headphones className="w-5 h-5 text-emerald-400" />
              <span>Tollywood Hot Tracks (2024 - 2026)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">High definition master audio playback enabled</p>
          </div>
          <span className="text-xs text-slate-500 font-semibold">{filteredSongs.length} Songs</span>
        </div>

        {/* Songs Row / Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {filteredSongs.map((song) => {
            const songIndex = TELUGU_SONGS_DATA.findIndex((s) => s.id === song.id);
            const isThisPlaying = isPlaying && songIndex === currentSongIndex;
            const isThisCurrent = songIndex === currentSongIndex;

            return (
              <div
                key={song.id}
                onClick={() => handlePlaySong(songIndex)}
                className={`group relative bg-slate-900/70 hover:bg-slate-850/90 border ${
                  isThisCurrent ? 'border-emerald-500/90 bg-emerald-950/25 shadow-xl shadow-emerald-950/50' : 'border-slate-800/80 hover:border-slate-700'
                } rounded-2xl p-3 flex flex-col justify-between transition-all duration-200 cursor-pointer hover:-translate-y-1`}
              >
                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-800 mb-3 shadow-inner">
                  <img
                    src={song.cover}
                    alt={song.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 filter contrast-[1.08]"
                  />
                  
                  {/* Subtle Gradient Overlay */}
                  <div className={`absolute inset-0 bg-gradient-to-t ${song.gradient} opacity-20`} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                  {/* Play Overlay Button */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/35">
                    <div className="w-12 h-12 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-xl transform scale-90 group-hover:scale-100 transition-transform">
                      {isThisPlaying ? <Pause size={22} className="fill-slate-950" /> : <Play size={22} className="fill-slate-950 ml-0.5" />}
                    </div>
                  </div>

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 bg-black/75 backdrop-blur-xs text-[9.5px] font-black text-emerald-400 rounded-md border border-emerald-500/30">
                      {song.year}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-600/90 text-white text-[9px] font-extrabold rounded-md uppercase tracking-wider">
                      {song.tag}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(song.id);
                    }}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/60 backdrop-blur-xs text-slate-300 hover:text-rose-400 transition-colors"
                  >
                    <Heart size={14} className={favoriteIds.includes(song.id) ? 'fill-rose-500 text-rose-500' : ''} />
                  </button>

                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-slate-300 font-medium">
                    <span className="text-emerald-300 truncate max-w-[140px] font-bold">{song.movie}</span>
                    <span className="font-mono text-xs text-slate-400">{song.duration}</span>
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
      <footer className="fixed bottom-0 left-0 right-0 z-50 bg-[#060e13]/95 backdrop-blur-lg border-t border-slate-800/90 px-3 sm:px-6 py-2.5 sm:py-3 shadow-2xl flex flex-col gap-1.5">
        {/* Scrubber Progress Bar */}
        <div className="flex items-center gap-2.5 w-full max-w-4xl mx-auto">
          <span className="text-[10px] font-mono text-slate-400 w-8 text-right">
            {formatSecToMin(currentTime)}
          </span>
          <input
            type="range"
            min="0"
            max={duration || 34}
            value={currentTime}
            onChange={handleSeek}
            className="flex-1 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400"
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
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover shrink-0 border border-slate-700/60 shadow-md ${
                isPlaying ? 'ring-2 ring-emerald-500/80 animate-pulse' : ''
              }`}
            />
            <div className="min-w-0 flex-1">
              <h4 className="text-xs sm:text-sm font-bold text-white truncate">{currentSong.title}</h4>
              <p className="text-[10.5px] sm:text-xs text-emerald-400 truncate font-semibold">
                {currentSong.movie} • <span className="text-slate-400 font-normal">{currentSong.artists}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleFavorite(currentSong.id)}
              className="text-slate-400 hover:text-rose-400 p-1 shrink-0 hidden sm:block"
            >
              <Heart size={16} className={favoriteIds.includes(currentSong.id) ? 'fill-rose-500 text-rose-500' : ''} />
            </button>
          </div>

          {/* Central Playback Buttons */}
          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <button
              onClick={handlePrevSong}
              className="p-1.5 sm:p-2 text-slate-300 hover:text-white transition-colors cursor-pointer active:scale-95"
              title="Previous Track"
            >
              <SkipBack size={19} />
            </button>

            <button
              onClick={() => handlePlaySong(currentSongIndex)}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shadow-lg shadow-emerald-500/30 active:scale-90 transition-all cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={21} className="fill-slate-950" /> : <Play size={21} className="fill-slate-950 ml-0.5" />}
            </button>

            <button
              onClick={handleNextSong}
              className="p-1.5 sm:p-2 text-slate-300 hover:text-white transition-colors cursor-pointer active:scale-95"
              title="Next Track"
            >
              <SkipForward size={19} />
            </button>
          </div>

          {/* Volume and Extra Controls */}
          <div className="flex items-center gap-2 sm:gap-3 flex-1 justify-end max-w-[200px]">
            <button
              onClick={() => setIsMuted((p) => !p)}
              className="p-1 text-slate-400 hover:text-white transition-colors"
            >
              {isMuted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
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
              className="w-16 sm:w-24 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 hidden sm:block"
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
