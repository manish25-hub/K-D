import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Plus, 
  Check, 
  Search, 
  Download, 
  X, 
  Film, 
  TrendingUp, 
  Star, 
  RotateCcw, 
  Volume2, 
  Maximize2, 
  Sliders, 
  AlertCircle
} from 'lucide-react';

const DRAMA_DATA = [
  {
    id: 'squid-game',
    title: 'Squid Game',
    koreanTitle: '오징어 게임',
    year: '2021-2025',
    episodes: 'Season 2 Available',
    rating: '9.8',
    genre: 'thriller',
    genreLabel: 'Action • Survival • Thriller',
    badge: 'TOP 1 GLOBAL',
    quality: '4K ULTRA HD',
    synopsis: 'Hundreds of cash-strapped players accept a mysterious invitation to compete in deadly children\'s games for a 45.6 billion-won prize.',
    cast: 'Lee Jung-jae, Park Hae-soo, Wi Ha-joon, HoYeon Jung',
    image: 'https://image.tmdb.org/t/p/w780/9Rj8l6gElLpRL7Kj17iZhrT5Zuw.jpg',
    backdrop: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=1200&auto=format&fit=crop&q=80'
  },
  {
    id: 'crash-landing-on-you',
    title: 'Crash Landing on You',
    koreanTitle: '사랑의 불시착',
    year: '2020',
    episodes: '16 Episodes',
    rating: '9.9',
    genre: 'romcom',
    genreLabel: 'Romance • Military • Comedy',
    badge: 'ALL-TIME BEST',
    quality: '4K',
    synopsis: 'A paragliding mishap drops a South Korean heiress into North Korea—and into the life of an army officer who decides to help her hide.',
    cast: 'Hyun Bin, Son Ye-jin, Seo Ji-hye, Kim Jung-hyun',
    image: 'https://image.tmdb.org/t/p/w780/ogv0eTxwCVcrfKYsl2GKH4hNHJL.jpg',
    backdrop: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200&auto=format&fit=crop&q=80'
  },
  {
    id: 'the-glory',
    title: 'The Glory',
    koreanTitle: '더 글로리',
    year: '2023',
    episodes: '16 Episodes',
    rating: '9.8',
    genre: 'thriller',
    genreLabel: 'Psychological Thriller • Revenge',
    badge: 'MUST WATCH',
    quality: '4K ULTRA HD',
    synopsis: 'Years after surviving horrific high school abuse, a woman methodically executes an elaborate revenge scheme against her tormentors.',
    cast: 'Song Hye-kyo, Lee Do-hyun, Lim Ji-yeon, Jung Sung-il',
    image: 'https://image.tmdb.org/t/p/w780/uS2dQ7ukij2ifLwjMBzTjqEDg2x.jpg',
    backdrop: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1200&auto=format&fit=crop&q=80'
  },
  {
    id: 'goblin',
    title: 'Guardian: The Lonely and Great God',
    koreanTitle: '도깨비',
    year: '2016',
    episodes: '16 Episodes',
    rating: '9.9',
    genre: 'fantasy',
    genreLabel: 'Fantasy • Romance • Supernatural',
    badge: 'LEGENDARY',
    quality: 'HD',
    synopsis: 'An immortal 939-year-old goblin searches for his human bride to break his immortality curse, living with an amnesiac grim reaper.',
    cast: 'Gong Yoo, Kim Go-eun, Lee Dong-wook, Yoo In-na',
    image: 'https://image.tmdb.org/t/p/w780/sPkxHNw5BFvuCFGWw825TS7n6X3.jpg',
    backdrop: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200&auto=format&fit=crop&q=80'
  },
  {
    id: 'queen-of-tears',
    title: 'Queen of Tears',
    koreanTitle: '눈물의 여왕',
    year: '2024',
    episodes: '16 Episodes',
    rating: '9.9',
    genre: 'romcom',
    genreLabel: 'Romance • Comedy • Drama',
    badge: 'RECORD BREAKER',
    quality: '4K',
    synopsis: 'The queen of department stores and the prince of supermarkets weather a marital crisis until love miraculously begins to bloom again.',
    cast: 'Kim Soo-hyun, Kim Ji-won, Park Sung-hoon, Kwak Dong-yeon',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/507/1269260.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/507/1269260.jpg'
  },
  {
    id: 'vincenzo',
    title: 'Vincenzo',
    koreanTitle: '빈센조',
    year: '2021',
    episodes: '20 Episodes',
    rating: '9.7',
    genre: 'action',
    genreLabel: 'Action • Crime • Dark Comedy',
    badge: 'TRENDING',
    quality: '4K',
    synopsis: 'During a visit to his homeland, a Korean-Italian mafia lawyer gives an unrivaled conglomerate a taste of its own medicine with vigilante justice.',
    cast: 'Song Joong-ki, Jeon Yeo-been, Ok Taec-yeon, Kim Yeo-jin',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/481/1202670.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/324/810288.jpg'
  },
  {
    id: 'all-of-us-are-dead',
    title: 'All of Us Are Dead',
    koreanTitle: '지금 우리 학교는',
    year: '2022',
    episodes: '12 Episodes',
    rating: '9.5',
    genre: 'thriller',
    genreLabel: 'Horror • Survival • Action',
    badge: 'SEASON 2 SOON',
    quality: '4K',
    synopsis: 'A high school becomes ground zero for a zombie virus outbreak. Trapped students must fight their way out or become infected.',
    cast: 'Park Ji-hu, Yoon Chan-young, Cho Yi-hyun, Lomon',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/394/985544.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/394/985544.jpg'
  },
  {
    id: 'business-proposal',
    title: 'Business Proposal',
    koreanTitle: '사내맞선',
    year: '2022',
    episodes: '12 Episodes',
    rating: '9.6',
    genre: 'romcom',
    genreLabel: 'Romantic Comedy • Workplace',
    badge: 'TOP 10',
    quality: 'HD',
    synopsis: 'In disguise as her wealthy friend on a blind date, an ordinary food researcher discovers her date is actually the CEO of her company.',
    cast: 'Ahn Hyo-seop, Kim Se-jeong, Kim Min-gue, Seol In-ah',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/394/986401.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/394/986401.jpg'
  },
  {
    id: 'descendants-of-the-sun',
    title: 'Descendants of the Sun',
    koreanTitle: '태양의 후예',
    year: '2016',
    episodes: '16 Episodes',
    rating: '9.8',
    genre: 'action',
    genreLabel: 'Action • Romance • Medical',
    badge: 'CLASSIC',
    quality: 'HD',
    synopsis: 'A soldier belonging to the Special Forces falls in love with a beautiful surgeon stationed in a fictional war-torn country.',
    cast: 'Song Joong-ki, Song Hye-kyo, Jin Goo, Kim Ji-won',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/46/115575.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/46/115575.jpg'
  },
  {
    id: 'extraordinary-attorney-woo',
    title: 'Extraordinary Attorney Woo',
    koreanTitle: '이상한 변호사 우영우',
    year: '2022',
    episodes: '16 Episodes',
    rating: '9.8',
    genre: 'melodrama',
    genreLabel: 'Legal • Drama • Slice of Life',
    badge: 'TOP RATED',
    quality: 'HD',
    synopsis: 'A brilliant young lawyer with autism spectrum disorder navigates complex courtroom challenges and human connection at a premier law firm.',
    cast: 'Park Eun-bin, Kang Tae-oh, Kang Ki-young, Jeon Bae-soo',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/414/1035908.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/414/1035908.jpg'
  },
  {
    id: 'itaewon-class',
    title: 'Itaewon Class',
    koreanTitle: '이태원 클라쓰',
    year: '2020',
    episodes: '16 Episodes',
    rating: '9.7',
    genre: 'action',
    genreLabel: 'Drama • Revenge • Entrepreneurship',
    badge: 'POPULAR',
    quality: '4K',
    synopsis: 'An ex-con and his loyal misfit friends strive to turn their ambitious pub in bustling Itaewon into the top food conglomerate in Korea.',
    cast: 'Park Seo-joon, Kim Da-mi, Yoo Jae-myung, Kwon Nara',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/236/591651.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/236/591651.jpg'
  },
  {
    id: 'sweet-home',
    title: 'Sweet Home',
    koreanTitle: '스위트홈',
    year: '2020-2024',
    episodes: '3 Seasons',
    rating: '9.4',
    genre: 'thriller',
    genreLabel: 'Action • Horror • Supernatural',
    badge: 'VFX SPECTACLE',
    quality: '4K',
    synopsis: 'As humans transform into monstrous beings reflecting their deepest desires, residents of an apartment complex fight desperately for survival.',
    cast: 'Song Kang, Lee Jin-wook, Lee Si-young, Lee Do-hyun',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/285/712969.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/285/712969.jpg'
  },
  {
    id: 'lovely-runner',
    title: 'Lovely Runner',
    koreanTitle: '선재 업고 튀어',
    year: '2024',
    episodes: '16 Episodes',
    rating: '9.8',
    genre: 'fantasy',
    genreLabel: 'Fantasy • Romance • Time Slip',
    badge: 'HOT',
    quality: 'HD',
    synopsis: 'Devastated by the untimely death of her idol Ryu Sun-jae, a passionate fan travels back 15 years in time to save him from his tragic fate.',
    cast: 'Byeon Woo-seok, Kim Hye-yoon, Song Geon-hee, Lee Seung-hyub',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/510/1276542.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/510/1276542.jpg'
  },
  {
    id: 'alchemy-of-souls',
    title: 'Alchemy of Souls',
    koreanTitle: '환혼',
    year: '2022',
    episodes: '30 Episodes',
    rating: '9.7',
    genre: 'fantasy',
    genreLabel: 'Fantasy • Sageuk • Martial Arts',
    badge: 'EPIC SAGA',
    quality: '4K',
    synopsis: 'In a fictional country, an elite assassin\'s soul is accidentally trapped inside a blind woman\'s body as noble mages navigate twisted destinies.',
    cast: 'Lee Jae-wook, Jung So-min, Go Youn-jung, Hwang Min-hyun',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/609/1523773.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/609/1523773.jpg'
  },
  {
    id: 'twenty-five-twenty-one',
    title: 'Twenty-Five Twenty-One',
    koreanTitle: '스물다섯 스물하나',
    year: '2022',
    episodes: '16 Episodes',
    rating: '9.7',
    genre: 'melodrama',
    genreLabel: 'Coming-of-Age • Romance • Youth',
    badge: 'ACCLAIMED',
    quality: 'HD',
    synopsis: 'In an era of economic crisis, an ambitious teen fencer and a resilient young man pursue dreams and love amidst life\'s unexpected challenges.',
    cast: 'Kim Tae-ri, Nam Joo-hyuk, Bona, Choi Hyun-wook',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/390/977086.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/390/977086.jpg'
  },
  {
    id: 'hospital-playlist',
    title: 'Hospital Playlist',
    koreanTitle: '슬기로운 의사생활',
    year: '2020-2021',
    episodes: '24 Episodes',
    rating: '9.8',
    genre: 'melodrama',
    genreLabel: 'Slice of Life • Medical • Friendship',
    badge: 'COMFORT WATCH',
    quality: 'HD',
    synopsis: 'Five doctors who have been best friends since medical school in 1999 share a heartwarming bond of medicine, surgery, and band music.',
    cast: 'Jo Jung-suk, Yoo Yeon-seok, Jung Kyung-ho, Kim Dae-myung, Jeon Mi-do',
    image: 'https://static.tvmaze.com/uploads/images/original_untouched/323/807792.jpg',
    backdrop: 'https://static.tvmaze.com/uploads/images/original_untouched/323/807792.jpg'
  }
];

const GENRES = [
  { id: 'all', label: 'All Dramas' },
  { id: 'romcom', label: 'Rom-Com' },
  { id: 'thriller', label: 'Thriller & Mystery' },
  { id: 'fantasy', label: 'Fantasy' },
  { id: 'action', label: 'Action & Crime' },
  { id: 'melodrama', label: 'Melodrama' }
];

export function KDramaPortal({ onUnlockChat, isShieldMode = false }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [activeModalDrama, setActiveModalDrama] = useState(null);
  const [bufferState, setBufferState] = useState({ stage: 0, text: '', error: false });
  const [myList, setMyList] = useState([]);
  const [searchNotice, setSearchNotice] = useState('');
  
  // PWA Add to Home Screen listener state
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);

  // Check PWA installation readiness and standalone mode
  useEffect(() => {
    // If in shield mode or standalone display mode, hide install button
    if (isShieldMode) return;

    const isStandaloneMode = 
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    if (isStandaloneMode) {
      setShowInstallBtn(false);
      return;
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };

    const handleAppInstalled = () => {
      setShowInstallBtn(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [isShieldMode]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      alert("To install this app on your device:\n• On Android Chrome: Tap the menu (⋮) and choose 'Install app' or 'Add to Home screen'.\n• On iOS Safari: Tap Share (⎋) and choose 'Add to Home Screen'.");
      return;
    }
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        setShowInstallBtn(false);
      }
      setDeferredPrompt(null);
    } catch (err) {
      console.error('PWA install prompt failed:', err);
    }
  };

  // Video buffering simulation when clicking a drama
  useEffect(() => {
    if (!activeModalDrama) {
      setBufferState({ stage: 0, text: '', error: false });
      return;
    }

    setBufferState({ stage: 1, text: 'Resolving streaming CDN node [KR-SEOUL-02]...', error: false });

    const t1 = setTimeout(() => {
      setBufferState({ stage: 2, text: 'Connecting to encrypted media stream buffer... (0%)', error: false });
    }, 1400);

    const t2 = setTimeout(() => {
      setBufferState({ stage: 3, text: 'Video source buffer... (0%) Synchronizing audio channels', error: false });
    }, 3200);

    const t3 = setTimeout(() => {
      setBufferState({ 
        stage: 4, 
        text: 'CDN Gateway Timeout: No stream mirrors active for this title in your region. (Error 504: BUFFER_FAIL)', 
        error: true 
      });
    }, 5500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [activeModalDrama]);

  const handleRetryBuffer = () => {
    if (!activeModalDrama) return;
    setBufferState({ stage: 1, text: 'Retrying CDN edge gateway [KR-BUSAN-01]...', error: false });
    setTimeout(() => {
      setBufferState({ stage: 2, text: 'Video source buffer... (0%)', error: false });
    }, 1500);
    setTimeout(() => {
      setBufferState({ 
        stage: 4, 
        text: 'CDN Gateway Timeout: Mirror servers temporarily overloaded. Please try again later.', 
        error: true 
      });
    }, 4500);
  };

  // Search input & Secret Trapdoor Handler
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const query = searchQuery.trim();

      // Check for exact secret passphrase trapdoor
      if (query.toLowerCase() === 'unlock') {
        onUnlockChat();
        return;
      }

      // Normal search submission with mock stream notice
      if (query.length > 0) {
        setSearchNotice(`Notice: No live streaming mirrors active for "${query}". Server status 503.`);
        setTimeout(() => setSearchNotice(''), 4500);
      }
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query.toLowerCase() === 'unlock') {
      onUnlockChat();
      return;
    }
    if (query.length > 0) {
      setSearchNotice(`Notice: No live streaming mirrors active for "${query}". Server status 503.`);
      setTimeout(() => setSearchNotice(''), 4500);
    }
  };

  const toggleMyList = (id) => {
    setMyList(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Filter dramas based on genre and search query (excluding secret passphrase)
  const isSecretQuery = searchQuery.trim().toLowerCase() === 'unlock';
  const filteredDramas = DRAMA_DATA.filter(drama => {
    const matchesGenre = selectedGenre === 'all' || drama.genre === selectedGenre;
    if (isSecretQuery) return matchesGenre;
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery = !q || 
      drama.title.toLowerCase().includes(q) || 
      drama.koreanTitle.toLowerCase().includes(q) || 
      drama.cast.toLowerCase().includes(q) ||
      drama.genreLabel.toLowerCase().includes(q);
    return matchesGenre && matchesQuery;
  });

  const featuredDrama = DRAMA_DATA[0]; // Squid Game

  return (
    <div className="h-screen w-screen bg-[#070b12] text-slate-100 flex flex-col overflow-y-auto overflow-x-hidden select-none font-sans">
      
      {/* ── TOP STREAMING NAVIGATION BAR ── */}
      <header className="sticky top-0 z-40 bg-[#070b12]/95 backdrop-blur-md border-b border-slate-800/80 px-2.5 sm:px-6 md:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4 shadow-2xl flex-nowrap w-full">
        
        {/* Brand & Left Navigation */}
        <div className="flex items-center gap-2 sm:gap-6 shrink-0 flex-nowrap">
          <div className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group shrink-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-rose-600 via-purple-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-rose-600/30 group-hover:scale-105 transition-transform shrink-0">
              <Play className="w-4 h-4 sm:w-5 sm:h-5 text-white fill-white ml-0.5" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-extrabold text-base sm:text-xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-pink-400 to-purple-400 whitespace-nowrap">
                KD<span className="text-white">DRAMA</span>
              </span>
              <span className="hidden sm:block text-[9px] uppercase tracking-widest text-slate-400 font-semibold whitespace-nowrap">
                Asian Stream HD
              </span>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-300">
            <button className="text-white font-semibold hover:text-rose-400 transition-colors">Home</button>
            <button className="hover:text-rose-400 transition-colors">Popular Series</button>
            <button className="hover:text-rose-400 transition-colors">Simulcast</button>
            <button className="hover:text-rose-400 transition-colors">Movies</button>
            <button className="hover:text-rose-400 transition-colors flex items-center gap-1">
              <span>My List</span>
              {myList.length > 0 && (
                <span className="px-1.5 py-0.2 bg-rose-600 text-white rounded-full text-[10px]">
                  {myList.length}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* Right Section: Search & PWA Download Button (Responsive single-line flex) */}
        <div className="flex items-center gap-1.5 sm:gap-3 flex-1 max-w-[280px] sm:max-w-md justify-end flex-nowrap shrink-0">
          
          {/* Secret Search Bar Container */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0 max-w-[200px] sm:max-w-sm">
            <div className="relative flex items-center w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search..."
                className="w-full bg-slate-900/90 border border-slate-700/80 rounded-full pl-7 sm:pl-9 pr-7 sm:pr-8 py-1 sm:py-1.5 text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-rose-500/80 focus:ring-2 focus:ring-rose-500/20 transition-all shadow-inner"
              />
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-2 sm:left-3 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 p-0.5 text-slate-400 hover:text-white"
                >
                  <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
              )}
            </div>
          </form>

          {/* Clean In-App Download / Add To Home Screen Button */}
          {showInstallBtn && (
            <button
              type="button"
              onClick={handleInstallClick}
              title="Add KD-Drama to Home Screen"
              className="flex-none shrink-0 flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-800/90 hover:bg-emerald-600/30 border border-slate-700 hover:border-emerald-500/60 text-slate-300 hover:text-emerald-400 transition-all shadow-md active:scale-95"
            >
              <Download className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
              <span className="sr-only">Install KD-Drama App</span>
            </button>
          )}

          {/* User Profile Emblem */}
          <div className="flex-none shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-purple-700 to-rose-600 flex items-center justify-center font-bold text-[10px] sm:text-xs text-white shadow-md border border-purple-400/30">
            KD
          </div>
        </div>
      </header>

      {/* Mock Search Stream Notice */}
      {searchNotice && (
        <div className="bg-rose-950/80 border-y border-rose-700/50 px-4 py-2 text-center text-xs sm:text-sm text-rose-200 flex items-center justify-center gap-2 animate-in slide-in-from-top duration-300">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{searchNotice}</span>
        </div>
      )}

      {/* ── HERO SPOTLIGHT BANNER ── */}
      <section className="relative w-full min-h-[380px] sm:min-h-[460px] md:min-h-[500px] flex items-end pb-10 sm:pb-14 px-4 sm:px-12 overflow-hidden">
        {/* Background Image with Cinematic Vignette */}
        <div className="absolute inset-0">
          <img 
            src={featuredDrama.backdrop} 
            alt={featuredDrama.title}
            className="w-full h-full object-cover object-center transform scale-105 filter brightness-[0.45] contrast-[1.1]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-[#070b12]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070b12] via-[#070b12]/40 to-transparent" />
        </div>

        {/* Hero Metadata */}
        <div className="relative z-10 max-w-2xl space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="px-2.5 py-0.5 bg-rose-600 text-white rounded font-bold tracking-wide">
              {featuredDrama.badge}
            </span>
            <span className="px-2 py-0.5 bg-slate-800/90 text-amber-300 border border-slate-700 rounded flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              <span>{featuredDrama.rating}</span>
            </span>
            <span className="text-slate-300 font-medium">{featuredDrama.year}</span>
            <span className="text-slate-400 font-medium">•</span>
            <span className="text-slate-300 font-medium">{featuredDrama.episodes}</span>
            <span className="px-1.5 py-0.5 border border-slate-600 text-slate-300 rounded text-[10px]">
              {featuredDrama.quality}
            </span>
          </div>

          <div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white drop-shadow-md">
              {featuredDrama.title}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-rose-300/90 mt-0.5">
              {featuredDrama.koreanTitle}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-300/90 line-clamp-3 leading-relaxed max-w-xl">
            {featuredDrama.synopsis}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveModalDrama(featuredDrama)}
              className="flex items-center gap-2 px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-rose-600/30 transition-all hover:scale-105 active:scale-95"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Watch Episode 1</span>
            </button>

            <button
              onClick={() => toggleMyList(featuredDrama.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border transition-all ${
                myList.includes(featuredDrama.id)
                  ? 'bg-slate-800 text-emerald-400 border-emerald-500/50'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              {myList.includes(featuredDrama.id) ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>In Watchlist</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Add to List</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* ── GENRE FILTER TABS ── */}
      <section className="px-4 sm:px-12 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-800/60 bg-[#070b12]/50">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-2 shrink-0">
          Browse:
        </span>
        {GENRES.map((g) => (
          <button
            key={g.id}
            onClick={() => setSelectedGenre(g.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 ${
              selectedGenre === g.id
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            {g.label}
          </button>
        ))}
      </section>

      {/* ── TRENDING DRAMAS GRID ── */}
      <main className="flex-1 px-4 sm:px-12 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-rose-500" />
              <span>Trending Korean Dramas</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Official HD releases streamed in high fidelity with English & multi-language subtitles
            </p>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            {filteredDramas.length} titles
          </span>
        </div>

        {filteredDramas.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-3">
            <Film className="w-12 h-12 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-300">No drama titles matched your filter</p>
            <p className="text-xs text-slate-500">Try changing the genre category or clearing search terms</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-5">
            {filteredDramas.map((drama) => {
              return (
                <div
                  key={drama.id}
                  onClick={() => setActiveModalDrama(drama)}
                  className="group relative flex flex-col bg-slate-900/60 rounded-xl overflow-hidden border border-slate-800/80 hover:border-rose-500/50 transition-all duration-300 hover:shadow-xl hover:shadow-rose-950/20 hover:-translate-y-1.5 cursor-pointer"
                >
                  {/* Poster Image Container with 2:3 Aspect Ratio */}
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-950">
                    <img
                      src={drama.image}
                      alt={drama.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 filter brightness-95 group-hover:brightness-100"
                    />

                    {/* Gradient Overlay & Hover Play Icon */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-70 group-hover:opacity-85 transition-opacity" />
                    
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-11 h-11 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg shadow-rose-600/50 transform scale-75 group-hover:scale-100 transition-transform">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </div>
                    </div>

                    {/* Top Quality Badge */}
                    <div className="absolute top-2 left-2 flex items-center gap-1">
                      <span className="px-1.5 py-0.5 bg-black/75 backdrop-blur-xs text-[9px] sm:text-[10px] font-bold text-rose-400 rounded border border-rose-500/30">
                        {drama.quality}
                      </span>
                    </div>

                    {/* Rating Badge */}
                    <div className="absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 bg-black/75 backdrop-blur-xs text-[9px] sm:text-[10px] font-bold text-amber-300 rounded">
                      <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                      <span>{drama.rating}</span>
                    </div>

                    {/* Bottom Metadata inside Poster */}
                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-slate-300 font-medium">
                      <span>{drama.year}</span>
                      <span className="truncate ml-1">{drama.episodes}</span>
                    </div>
                  </div>

                  {/* Title and Short Details */}
                  <div className="p-2.5 flex flex-col flex-1 justify-between gap-1">
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-1">
                        {drama.title}
                      </h3>
                      <p className="text-[10px] text-rose-300/80 font-medium line-clamp-1">
                        {drama.koreanTitle}
                      </p>
                    </div>

                    <p className="text-[10px] text-slate-400 line-clamp-1">
                      {drama.genreLabel}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ── FOOTER DISGUISE ── */}
      <footer className="mt-auto border-t border-slate-800/80 bg-slate-950/80 px-4 sm:px-12 py-6 text-center text-xs text-slate-500 space-y-2">
        <p className="font-medium text-slate-400">
          KD-Drama • Premium Asian Entertainment Streaming Service
        </p>
        <p className="text-[11px] text-slate-600">
          © 2026 KD-Drama Media Network. All content mirrored via regional educational streaming nodes.
        </p>
      </footer>

      {/* ── DECORATIVE "VIDEO SOURCE BUFFER..." PLAYER MODAL ── */}
      {activeModalDrama && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            
            {/* Modal Header */}
            <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-xs sm:text-sm font-bold text-white truncate max-w-[240px] sm:max-w-none">
                  {activeModalDrama.title} - Episode 1 (1080p HD)
                </span>
              </div>
              <button
                onClick={() => setActiveModalDrama(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Player Canvas */}
            <div className="relative aspect-video w-full bg-black flex flex-col items-center justify-center p-6 text-center overflow-hidden">
              
              {/* Blurred Poster Background */}
              <img
                src={activeModalDrama.image}
                alt=""
                className="absolute inset-0 w-full h-full object-cover filter blur-2xl opacity-25"
              />

              {/* Central Buffering State Display */}
              <div className="relative z-10 max-w-md flex flex-col items-center space-y-4">
                {bufferState.error ? (
                  <div className="w-14 h-14 rounded-full bg-rose-950/80 border border-rose-600 text-rose-400 flex items-center justify-center shadow-xl">
                    <AlertCircle className="w-7 h-7" />
                  </div>
                ) : (
                  <div className="relative flex items-center justify-center">
                    <div className="w-14 h-14 rounded-full border-4 border-slate-700 border-t-rose-500 animate-spin" />
                    <Play className="w-5 h-5 text-rose-400 fill-rose-400 absolute" />
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-sm sm:text-base font-bold text-slate-100">
                    {bufferState.error ? 'Streaming Buffer Error' : 'Video Source Buffer...'}
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed font-mono">
                    {bufferState.text}
                  </p>
                </div>

                {bufferState.error && (
                  <div className="pt-2 flex items-center gap-3">
                    <button
                      onClick={handleRetryBuffer}
                      className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 rounded-lg transition-all"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry Connection</span>
                    </button>
                    <button
                      onClick={() => setActiveModalDrama(null)}
                      className="px-4 py-2 bg-rose-600/80 hover:bg-rose-600 text-xs font-semibold text-white rounded-lg transition-all"
                    >
                      Close Player
                    </button>
                  </div>
                )}
              </div>

              {/* Decorative Mock Video Controls Bar */}
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/80 to-transparent p-3 sm:p-4 flex flex-col gap-2">
                {/* Scrubbing Bar */}
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-rose-600 h-full w-0" />
                </div>

                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <div className="flex items-center gap-3">
                    <button className="text-slate-300 hover:text-white">
                      <Play className="w-4 h-4 fill-current" />
                    </button>
                    <button className="text-slate-300 hover:text-white">
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-[11px] text-slate-400">00:00 / 01:14:20</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-slate-300">
                      1080p FHD
                    </span>
                    <button className="text-slate-300 hover:text-white">
                      <Sliders className="w-4 h-4" />
                    </button>
                    <button className="text-slate-300 hover:text-white">
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Drama Details Below Video */}
            <div className="p-4 sm:p-5 bg-slate-900/60 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{activeModalDrama.title}</span>
                  <span className="text-xs text-rose-300">{activeModalDrama.koreanTitle}</span>
                </div>
                <p className="text-xs text-slate-400">
                  Cast: <span className="text-slate-300">{activeModalDrama.cast}</span>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleMyList(activeModalDrama.id)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-colors"
                >
                  {myList.includes(activeModalDrama.id) ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Added to List</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to List</span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
