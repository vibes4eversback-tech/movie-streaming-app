import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight, Clapperboard, Compass, Download, Film, Heart, Info, Menu, MessageCircle, MonitorPlay, Play, Plus, Search, Sparkles, Star, Tv, Users, Volume2, X } from 'lucide-react';
import './remake.css';

const API_KEY = 'fb7bb23f03b6994dafc674c074d01761';
const API = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/';
const IMG_BACKDROP = IMG + 'original';
const IMG_POSTER = IMG + 'w500';
const FALLBACK_BACKDROPS = [
  'https://image.tmdb.org/t/p/original/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
  'https://image.tmdb.org/t/p/original/9l1eZiJHmhr5jIlthMdJN5WYoff.jpg',
  'https://image.tmdb.org/t/p/original/6YInbRTk39ckuLYFmUgBCKcKNjb.jpg',
  'https://image.tmdb.org/t/p/original/5YZbUmjbMa3ClvSW1Wj3D6XGolb.jpg',
  'https://image.tmdb.org/t/p/original/zViRwl3ySscZnbXZJ2Q9wq3SeUG.jpg',
];
const FALLBACK_POSTERS = [
  'https://image.tmdb.org/t/p/w500/ptpr0kGAckfQkJeJIt8st5dglvd.jpg',
  'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
  'https://image.tmdb.org/t/p/w500/hUu9zyZmDd8VZegKi1iK1Vk0RYS.jpg',
  'https://image.tmdb.org/t/p/w500/A4j8S6moJS2zNtRR8oWF08gRnL5.jpg',
  'https://image.tmdb.org/t/p/w500/9Gtg2DzBhmYamXBS1hKAhiwbBKS.jpg',
  'https://image.tmdb.org/t/p/w500/8YFL5QQVPy3AgrEQxNYVSgiPEbe.jpg',
];
const fallbackMovies = [
  { id: 872585, title: 'Oppenheimer', overview: 'The story of J. Robert Oppenheimer and his role in the development of the atomic bomb. A portrait of a mind that changed the world forever.', backdrop_path: '/ptpr0kGAckfQkJeJIt8st5dglvd.jpg', poster_path: '/ptpr0kGAckfQkJeJIt8st5dglvd.jpg', vote_average: 8.1, release_date: '2023-07-19', genre_ids: [18, 36] },
  { id: 693134, title: 'Dune: Part Two', overview: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.', backdrop_path: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg', poster_path: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg', vote_average: 8.2, release_date: '2024-02-27', genre_ids: [878, 12] },
  { id: 976893, title: 'Perfect Days', overview: 'Hirayama finds joy in the everyday rituals of his structured life. Unexpected encounters gradually lead him to reflect on himself.', backdrop_path: '/tUae3mefrDVTgm5mRzqWnZK6fOP.jpg', poster_path: '/tUae3mefrDVTgm5mRzqWnZK6fOP.jpg', vote_average: 7.8, release_date: '2023-11-10', genre_ids: [18] },
  { id: 872906, title: 'Joker: Folie à Deux', overview: 'Arthur Fleck is institutionalized at Arkham, awaiting trial for his crimes as Joker. As he struggles with his dual identity, he meets a new love.', backdrop_path: '/if8QiqCI7WAGImKcJCfzp6VTyKA.jpg', poster_path: '/if8QiqCI7WAGImKcJCfzp6VTyKA.jpg', vote_average: 5.6, release_date: '2024-10-01', genre_ids: [80, 53] },
  { id: 653346, title: 'Kingdom of the Planet of the Apes', overview: 'Many years after the reign of Caesar, a young ape embarks on a harrowing journey that will cause him to question all he has known.', backdrop_path: '/fqv8v6AycXKsivp1T5yKtLbGXce.jpg', poster_path: '/gKkl37BQuKTanygYQG1pyYgLVgf.jpg', vote_average: 7.1, release_date: '2024-05-08', genre_ids: [878, 12] },
];
const genres = { 28:'Action', 12:'Adventure', 16:'Animation', 18:'Drama', 27:'Horror', 35:'Comedy', 36:'History', 53:'Thriller', 80:'Crime', 878:'Sci-Fi', 10749:'Romance', 14:'Fantasy', 99:'Documentary', 9648:'Mystery', 10751:'Family' };
const label = (item) => item?.title || item?.name || 'Untitled';
const titleKey = (item) => label(item).normalize('NFKD').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const uniqueTitles = (items = [], fallbackType = 'movie') => {
  const seen = new Set();
  return items.filter(item => {
    const type = item.media_type || fallbackType;
    const key = `${type}:${item.id}:${titleKey(item)}`;
    const nameKey = `${type}:${titleKey(item)}`;
    if (seen.has(key) || seen.has(nameKey)) return false;
    seen.add(key);
    seen.add(nameKey);
    return true;
  });
};
const year = (item) => (item?.release_date || item?.first_air_date || '').slice(0, 4);
const img = (path, size = 'w500') => path ? `${IMG}${size}${path}` : null;
const savedRead = () => { try { return JSON.parse(localStorage.getItem('afterglow:saved') || '[]'); } catch { return []; } };

async function tmdb(path, params = {}) {
  const query = new URLSearchParams({ api_key: API_KEY, language: 'en-US', ...params });
  const response = await fetch(`${API}${path}?${query}`);
  if (!response.ok) throw new Error(`TMDB returned ${response.status}`);
  return response.json();
}

function useBrowseData() {
  const [data, setData] = useState({ film: fallbackMovies, series: [], trending: [], popular: [], anime: [] });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      tmdb('/trending/all/week', { 'include_adult': 'false' }),
      tmdb('/movie/now_playing', { page: 1 }),
      tmdb('/tv/top_rated', { page: 1 }),
      tmdb('/movie/top_rated', { page: 1 }),
      tmdb('/discover/tv', { with_genres: '16', with_origin_country: 'JP', with_original_language: 'ja', sort_by: 'popularity.desc', page: 1 }),
    ]).then((results) => {
      if (!alive) return;
      const get = (n) => results[n].status === 'fulfilled' ? results[n].value.results || [] : [];
      const trending = get(0).filter(m => m.media_type !== 'person');
      const films = get(1);
      const shows = get(2);
      const rated = get(3);
      const anime = get(4).map(show => ({ ...show, media_type: 'tv' }));
      setData({ film: films.length ? films : fallbackMovies, series: shows, trending: trending.length ? trending : [...fallbackMovies, ...shows], popular: rated.length ? rated : fallbackMovies, anime });
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);
  return { ...data, loading };
}

function PosterCard({ item, type, onOpen, saved, onSave, index = 0, rank }) {
  const title = label(item);
  const poster = img(item.poster_path);
  return <article className="poster-card" onClick={() => onOpen(item, type)} tabIndex="0" onKeyDown={e => e.key === 'Enter' && onOpen(item, type)}>
    <div className="poster-art">{poster ? <img src={poster} alt={`${title} poster`} loading="lazy" onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextElementSibling?.classList.add('is-visible'); }} /> : null}<div className={`poster-placeholder ${poster ? '' : 'is-visible'}`}><span>{title.slice(0,1).toLocaleUpperCase()}</span><small>{title}</small></div>
      {rank && <span className="top-rank">{rank}</span>}
      <div className="poster-wash"><span className="poster-play"><Play size={19} fill="currentColor" /></span></div>
      <button className={`save-pill ${saved ? 'is-saved' : ''}`} aria-label={saved ? `Remove ${title} from saved` : `Save ${title}`} onClick={e => { e.stopPropagation(); onSave(item, type); }}>{saved ? <Check size={15} /> : <Plus size={15} />}</button>
      {item.vote_average > 0 && <span className="rating-pill"><Star size={10} fill="currentColor" />{item.vote_average.toFixed(1)}</span>}
      {item.progress > 0 && <div className="watch-progress"><span style={{width:`${Math.min(item.progress,100)}%`}}/></div>}
    </div>
    <div className="poster-meta"><div><h3>{title}</h3><p>{year(item)} <span>·</span> {genres[item.genre_ids?.[0]] || (type === 'tv' ? 'Series' : 'Film')}</p></div><button className="tiny-arrow" aria-label={`Open ${title}`}><ArrowRight size={14} /></button></div>
  </article>;
}

function Carousel({ title, eyebrow, items = [], type = 'movie', onOpen, savedIds, onSave, actionLabel, ranked = false, progressMode = false }) {
  const id = React.useId();
  const uniqueItems = uniqueTitles(items, type);
  if (!uniqueItems.length) return null;
  const scroll = dir => document.getElementById(id)?.scrollBy({ left: dir * 680, behavior: 'smooth' });
  return <section className={`catalog-section ${ranked ? 'ranked-section' : ''}`}><div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div><div className="section-actions">{actionLabel && <button className="text-link" onClick={() => onOpen(null, 'all')}>{actionLabel}<ArrowRight size={14}/></button>}<button className="round-arrow" aria-label={`Scroll ${title} left`} onClick={() => scroll(-1)}><ChevronLeft size={17}/></button><button className="round-arrow" aria-label={`Scroll ${title} right`} onClick={() => scroll(1)}><ChevronRight size={17}/></button></div></div>
    <div className={`poster-track ${ranked ? 'ranked-track' : ''} ${progressMode ? 'progress-track' : ''}`} id={id}>{uniqueItems.map((item, index) => <PosterCard key={`${item.media_type || type}-${item.id}-${titleKey(item)}`} item={item} index={index} rank={ranked ? String(index + 1).padStart(2, '0') : null} type={item.media_type || type} onOpen={onOpen} saved={savedIds.includes(item.id)} onSave={onSave}/>)}</div></section>;
}

function MovieDownloads({ item }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setBusy(true); setError(''); setData(null);
    fetch(`https://dl.vidsrc.party/api/download/movie/${item.id}`)
      .then(async response => {
        const result = await response.json();
        if (!response.ok || result.error) throw new Error(result.error || 'Downloads are unavailable for this title.');
        return result;
      })
      .then(result => { if (active) setData(result); })
      .catch(err => { if (active) setError(err.message || 'Downloads are unavailable for this title.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [item.id]);
  return <section className="download-area"><div className="download-heading"><div><p className="eyebrow">TAKE IT WITH YOU</p><h2>Movie downloads</h2></div><Download size={21}/></div>
    {busy ? <p className="download-state">Checking available formats…</p> : error ? <p className="download-state">{error}</p> : data?.downloads?.length ? <>
      <div className="download-options">{data.downloads.map((file, index) => <div className="download-option" key={`${file.quality}-${index}`}><div><strong>{file.quality || `${file.height}p`}</strong><span>{file.sizeLabel || 'Size varies'}{file.width && file.height ? ` · ${file.width} × ${file.height}` : ''}</span></div><div className="download-links">{file.mp4 && <a href={file.mp4} target="_blank" rel="noopener noreferrer">MP4 <Download size={13}/></a>}{file.mkv && <a href={file.mkv} target="_blank" rel="noopener noreferrer">MKV <Download size={13}/></a>}</div></div>)}</div>
      {!!data.audio?.length && <p className="download-meta">Audio: {data.audio.map(track => track.label || track.lang).filter(Boolean).join(', ')}</p>}
      {!!data.subtitles?.length && <p className="download-meta">Subtitles: {data.subtitles.map(track => track.label || track.lang).filter(Boolean).join(', ')}</p>}
    </> : <p className="download-state">No download formats are listed for this movie yet.</p>}
  </section>;
}

function WelcomeModal({ onDismiss }) {
  return <div className="welcome-backdrop"><section className="welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="welcome-title"><div className="welcome-mark" aria-hidden="true">V</div><p className="eyebrow">WELCOME TO VERILABS</p><h1 id="welcome-title">Hello, old and new Verilabs members.</h1><p className="welcome-copy">This is your new home. Hope u like it. Oh, and join the Discord.</p><a className="welcome-join" href="https://discord.gg/BT5jGjAwZa" target="_blank" rel="noopener noreferrer" onClick={onDismiss}>Join the Discord <ArrowRight size={17}/></a><button className="welcome-continue" onClick={onDismiss}>Maybe later · Continue to site</button></section></div>;
}

function SearchOverlay({ onClose, onOpen, savedIds, onSave }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return; }
    let alive = true;
    setBusy(true);
    const timer = setTimeout(() => tmdb('/search/multi', { query: query.trim(), include_adult: 'false' }).then(r => alive && setResults((r.results || []).filter(x => ['movie', 'tv'].includes(x.media_type) && x.poster_path))).catch(() => alive && setResults([])).finally(() => alive && setBusy(false)), 280);
    return () => { alive = false; clearTimeout(timer); };
  }, [query]);
  return <div className="search-backdrop" onClick={onClose}><section className="search-panel" onClick={e => e.stopPropagation()}><div className="search-input-wrap"><Search size={20}/><input autoFocus placeholder="Films, series, people..." value={query} onChange={e => setQuery(e.target.value)}/><button onClick={onClose} aria-label="Close search"><X size={19}/></button></div><div className="search-results">{query.length < 2 ? <div className="search-hint"><Sparkles size={15}/>Search something you love.</div> : busy ? <div className="search-hint">Finding your next watch…</div> : results.length ? results.slice(0, 9).map((item, i) => <button className="search-result" key={item.id} onClick={() => { onOpen(item, item.media_type); onClose(); }}><img src={img(item.poster_path, 'w92_and_h138_face') || FALLBACK_POSTERS[i % FALLBACK_POSTERS.length]} alt=""/><span><b>{label(item)}</b><small>{item.media_type === 'tv' ? 'Series' : 'Film'} · {year(item)}</small></span><span className="search-result-arrow"><ArrowRight size={16}/></span></button>) : <div className="search-hint">No titles found. Try another search.</div>}</div></section></div>;
}

function DetailPage({ item, type, onBack, onPlay, saved, onSave }) {
  const [details, setDetails] = useState(item);
  const [season, setSeason] = useState(1);
  const [episodes, setEpisodes] = useState([]);
  const [seasonInfo, setSeasonInfo] = useState(null);
  const [seasonsOpen, setSeasonsOpen] = useState(false);
  const [seasonOpen, setSeasonOpen] = useState(false);
  const isShow = type === 'tv' || item.media_type === 'tv';
  useEffect(() => { let active = true; tmdb(`/${isShow ? 'tv' : 'movie'}/${item.id}`, { append_to_response: isShow ? 'credits,content_ratings' : 'credits,release_dates' }).then(x => { if (active) setDetails({ ...item, ...x }); }).catch(() => {}); return () => { active = false; }; }, [item.id, isShow]);
  useEffect(() => { if (!isShow) return; let active = true; tmdb(`/tv/${item.id}/season/${season}`).then(x => { if (active) { setSeasonInfo(x); setEpisodes(x.episodes || []); } }).catch(() => { if (active) setEpisodes([]); }); return () => { active = false; }; }, [item.id, isShow, season]);
  const heroImage = img(details.backdrop_path, 'original') || FALLBACK_BACKDROPS[item.id % FALLBACK_BACKDROPS.length];
  const title = label(details);
  const genresList = details.genres?.map(g => g.name) || details.genre_ids?.map(g => genres[g]).filter(Boolean) || [];
  const cast = details.credits?.cast?.slice(0, 4).map(x => x.name).join(', ');
  const seasonCount = details.number_of_seasons || Math.max(1, details.seasons?.filter(s => s.season_number > 0).length || 1);
  const play = (s = 1, e = 1) => onPlay(details, isShow ? 'tv' : 'movie', s, e);
  return <main className="detail-page"><div className="detail-backdrop" style={{ backgroundImage: `linear-gradient(90deg, rgba(15,15,14,.98) 0%, rgba(15,15,14,.88) 37%, rgba(15,15,14,.33) 72%, rgba(15,15,14,.34) 100%),linear-gradient(0deg,#10100f 0%,transparent 58%),url('${heroImage}')` }}/><div className="detail-top"><button className="back-button" onClick={onBack}><ArrowLeft size={17}/> <span>Back to discover</span></button><span className="detail-brand">Verilabs<span>®</span></span><button className={`detail-save ${saved ? 'active' : ''}`} onClick={() => onSave(item, isShow ? 'tv' : 'movie')}>{saved ? <Check size={15}/> : <Bookmark size={15}/>}<span>{saved ? 'In your list' : 'Add to list'}</span></button></div>
    <div className="detail-hero-copy"><p className="eyebrow">{isShow ? 'THE SERIES' : 'FEATURED FILM'} <span className="tiny-spark">✳</span></p><h1>{title}</h1><div className="detail-stats"><span className="rating-stars"><Star size={13} fill="currentColor"/>{details.vote_average?.toFixed(1) || '—'}</span><span>{year(details)}</span><span>{isShow ? `${details.number_of_seasons || '—'} season${details.number_of_seasons === 1 ? '' : 's'}` : (details.runtime ? `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m` : 'Feature')}</span><span className="quality-chip">HD</span></div><p className="detail-overview">{details.overview || 'A story waiting to be discovered. Settle in and press play.'}</p><div className="detail-genres">{genresList.slice(0, 3).map(g => <span key={g}>{g}</span>)}</div><div className="detail-buttons"><button className="primary-play" onClick={() => play(1, 1)}><Play size={17} fill="currentColor"/>Play {isShow ? 'S1 · E1' : 'film'}</button><button className="outline-round" onClick={() => onSave(item, isShow ? 'tv' : 'movie')} aria-label="Save title">{saved ? <Check size={18}/> : <Plus size={19}/>}</button></div><div className="detail-extra">{details.tagline && <p className="tagline">“{details.tagline}”</p>}{cast && <p><span>STARRING</span>{cast}</p>}<p><span>RELEASED</span>{details.release_date || details.first_air_date || '—'}</p></div></div>
    {isShow && <section className="episodes-area"><div className="episodes-title"><div><p className="eyebrow">YOUR NEXT CHAPTER</p><h2>Episodes</h2></div><div className="season-select-wrap"><button className={`season-select ${seasonOpen ? 'open' : ''}`} onClick={() => setSeasonOpen(v => !v)}>Season {season}<ChevronDown size={15}/></button>{seasonOpen && <div className="season-menu">{Array.from({ length: seasonCount }, (_, i) => i + 1).map(n => <button className={season === n ? 'selected' : ''} key={n} onClick={() => { setSeason(n); setSeasonOpen(false); }}>{season === n && <Check size={13}/>}Season {n}</button>)}</div>}</div></div><div className="episode-grid">{episodes.length ? episodes.map(ep => <button className="episode-card" key={ep.id} onClick={() => play(season, ep.episode_number)}><div className="episode-image">{ep.still_path ? <img src={img(ep.still_path, 'w500')} alt=""/> : <div className="episode-placeholder"><Tv size={26}/></div>}<span className="episode-play"><Play size={17} fill="currentColor"/></span><small>{ep.runtime ? `${ep.runtime} min` : `EP ${String(ep.episode_number).padStart(2,'0')}`}</small></div><div className="episode-copy"><span>EPISODE {String(ep.episode_number).padStart(2, '0')}</span><h3>{ep.name}</h3><p>{ep.overview || 'The story continues…'}</p></div></button>) : <p className="episode-empty">{seasonInfo ? 'No episodes listed for this season.' : 'Loading episodes…'}</p>}</div></section>}
    {!isShow && <><div className="movie-detail-tail"><span><Clapperboard size={15}/> A feature picked for your evening</span><button className="tail-play" onClick={() => play(1,1)}><Play size={13} fill="currentColor"/> Start watching</button></div><MovieDownloads item={details}/></>}
  </main>;
}

function App() {
  const { film, series, trending, popular, anime, loading } = useBrowseData();
  const [welcomeOpen, setWelcomeOpen] = useState(() => { try { return sessionStorage.getItem('verilabs:greeting-dismissed') !== 'yes'; } catch { return true; } });
  const [activeNav, setActiveNav] = useState('Discover');
  const [detail, setDetail] = useState(null);
  const [player, setPlayer] = useState(null);
  const [search, setSearch] = useState(false);
  const [saved, setSaved] = useState(savedRead);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [hero, setHero] = useState(0);
  const [heroLogo, setHeroLogo] = useState(null);
  const [toast, setToast] = useState('');
  const savedIds = useMemo(() => saved.map(x => x.id), [saved]);
  const dismissWelcome = useCallback(() => { try { sessionStorage.setItem('verilabs:greeting-dismissed', 'yes'); } catch {} setWelcomeOpen(false); }, []);
  const togglesave = useCallback((item, type) => {
    setSaved(current => {
      const exists = current.some(x => x.id === item.id);
      const updated = exists ? current.filter(x => x.id !== item.id) : [{ id: item.id, type, title: label(item), poster_path: item.poster_path, backdrop_path: item.backdrop_path, vote_average: item.vote_average, release_date: item.release_date, first_air_date: item.first_air_date, genre_ids: item.genre_ids }, ...current];
      localStorage.setItem('afterglow:saved', JSON.stringify(updated));
      setToast(exists ? 'Removed from your list' : 'Saved for later');
      setTimeout(() => setToast(''), 2200);
      return updated;
    });
  }, []);
  const open = useCallback((item, type) => { if (type === 'all') { setActiveNav('Movies'); return; } if (!item) return; setDetail({ item, type: type === 'tv' ? 'tv' : 'movie' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);
  const closeDetail = useCallback(() => { setDetail(null); setActiveNav('Discover'); }, []);
  const startPlayer = useCallback((item, type, season = 1, episode = 1) => { setPlayer({ item, type, season, episode }); }, []);
  const slides = trending.length ? trending.filter(x => x.backdrop_path).slice(0, 6) : fallbackMovies;
  const featured = slides[hero % Math.max(slides.length, 1)] || fallbackMovies[0];
  const featuredType = featured.media_type === 'tv' ? 'tv' : 'movie';
  const savedItems = useMemo(() => saved.map(x => ({ ...x, media_type: x.type })), [saved]);
  const allMovies = film.length ? film : fallbackMovies;
  const allSeries = series.length ? series : trending.filter(x => x.media_type === 'tv');
  const allTitles = uniqueTitles([...trending, ...allMovies.map(x => ({ ...x, media_type: 'movie' })), ...allSeries.map(x => ({ ...x, media_type: 'tv' }))]);
  const nav = ['Discover', 'Movies', 'TV', 'Anime', 'Watch Parties'];
  const goNav = key => {
    setMobileMenu(false);
    if (key === 'Watch Parties') { setToast('Watch parties are coming soon'); setTimeout(() => setToast(''), 2400); return; }
    setActiveNav(key); setDetail(null);
    const target = key === 'Discover' ? 'top' : key === 'My List' ? 'my-list' : key === 'TV' ? 'tv-row' : key === 'Anime' ? 'anime-row' : 'movies-row';
    setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' }), 20);
  };
  useEffect(() => {
    let active = true;
    const endpoint = `/${featuredType}/${featured.id}/images`;
    tmdb(endpoint, { include_image_language: 'en,null' }).then(data => {
      const logo = data.logos?.find(x => x.iso_639_1 === 'en') || data.logos?.[0];
      if (active) setHeroLogo(logo ? img(logo.file_path, 'w500') : null);
    }).catch(() => active && setHeroLogo(null));
    return () => { active = false; };
  }, [featured.id, featuredType]);
  useEffect(() => { if (slides.length < 2) return; const timer = setInterval(() => setHero(value => (value + 1) % Math.min(slides.length, 6)), 8500); return () => clearInterval(timer); }, [slides.length]);
  useEffect(() => { const handle = e => { if (e.key === 'Escape') { setSearch(false); setPlayer(null); setMobileMenu(false); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true); } }; window.addEventListener('keydown', handle); return () => window.removeEventListener('keydown', handle); }, []);
  useEffect(() => { const listener = e => { if (e.origin !== 'https://vidora.ac') return; if (e.data?.type === 'MEDIA_DATA' && e.data.data) { try { const existing = JSON.parse(localStorage.getItem('afterglow:progress') || '{}'); existing[e.data.data.id] = e.data.data; localStorage.setItem('afterglow:progress', JSON.stringify(existing)); } catch {} } }; window.addEventListener('message', listener); return () => window.removeEventListener('message', listener); }, []);

  if (detail) return <><DetailPage item={detail.item} type={detail.type} onBack={closeDetail} onPlay={startPlayer} saved={savedIds.includes(detail.item.id)} onSave={togglesave}/>{player && <PlayerModal player={player} onClose={() => setPlayer(null)}/>}</>;
  const movieType = featuredType;
  const topMovies = popular.length ? popular.slice(0, 10) : allMovies.slice(0, 10);
  const topShows = allSeries.slice(0, 10);
  const progress = (() => { try { return Object.values(JSON.parse(localStorage.getItem('afterglow:progress') || '{}')); } catch { return []; } })();
  const continueItems = progress.length ? progress.map(p => ({ id:p.id, title:p.title, name:p.title, poster_path:p.poster_path, backdrop_path:p.backdrop_path, vote_average:0, media_type:p.type === 'tv' ? 'tv' : 'movie', progress:p.progress?.watched && p.progress?.duration ? Math.round(p.progress.watched / p.progress.duration * 100) : 0 })) : trending.slice(0, 10);
  const categories = [{id:16,title:'Animation'},{id:28,title:'Action'},{id:35,title:'Comedy'},{id:27,title:'Horror'},{id:878,title:'Sci-Fi'}];
  const showAll = activeNav === 'Discover';
  const navItems = [
    ['Discover', <Compass size={18}/>], ['Movies', <Film size={18}/>], ['TV', <Tv size={18}/>],
    ['Anime', <Sparkles size={18}/>], ['Watch Parties', <Users size={18}/>],
  ];
  const changeHero = dir => setHero(value => (value + dir + Math.min(slides.length, 6)) % Math.min(slides.length, 6));
  return <div className="app-shell"><header className={`site-header ${mobileMenu ? 'nav-open' : ''}`}>
    <a className="brand" href="#top" aria-label="Verilabs home" onClick={e => { e.preventDefault(); goNav('Discover'); window.scrollTo({top:0,behavior:'smooth'}); }}><svg className="brand-symbol" viewBox="0 0 40 48" aria-hidden="true"><path d="M20 2 39 45H1L20 2Z" fill="currentColor"/><path d="M9 31c7-2 15-2 22 0M13 36c5-1 9-1 14 0" fill="none" stroke="#061018" strokeWidth="2.5"/></svg></a>
    <nav className={`main-nav ${mobileMenu ? 'mobile-open' : ''}`}>{navItems.map(([item, icon]) => <button key={item} className={activeNav === item ? 'active' : ''} onClick={() => goNav(item)}>{icon}<span>{item}</span></button>)}</nav>
    <div className="header-tools"><button className="apps-trigger" aria-label="Get the apps" title="Get the apps"><MonitorPlay size={20}/></button><button className="discord-trigger" aria-label="Join our community" title="Community"><MessageCircle size={19}/></button><button className="search-trigger" onClick={() => setSearch(true)} aria-label="Search"><Search size={22}/></button><button className="list-shortcut" onClick={() => goNav('My List')} aria-label="My list"><Bookmark size={18}/></button><button className="guest-button"><span className="guest-avatar">G</span><span>Guest</span><ChevronDown size={17}/></button><button className="mobile-menu" aria-label="Toggle menu" onClick={() => setMobileMenu(x => !x)}>{mobileMenu ? <X size={21}/> : <Menu size={21}/>}</button></div>
  </header>
  <main id="top"><section className="hero-section" onMouseEnter={() => {}} key={featured.id}>
    <div className="hero-image" style={{backgroundImage:`linear-gradient(90deg,rgba(3,12,17,.78) 0%,rgba(3,12,17,.43) 38%,rgba(3,12,17,.04) 82%),linear-gradient(0deg,#07171d 0%,rgba(5,19,24,.52) 18%,transparent 62%),url('${img(featured.backdrop_path,'original') || FALLBACK_BACKDROPS[hero % FALLBACK_BACKDROPS.length]}')`}}/>
    <div className="hero-content"><div className="hero-copy"><div className="hero-title-lockup">{heroLogo ? <img className="hero-logo" src={heroLogo} alt={label(featured)}/> : <h1>{label(featured)}</h1>}</div>
      <div className="hero-details"><span className="score-ring">{featured.vote_average?.toFixed(1) || '0.0'}</span><i/> <span>{year(featured) || '2026'}</span><i/> <span>{(featured.genre_ids || []).slice(0,2).map(id=>genres[id]).filter(Boolean).join(' / ') || 'Science Fiction / Action'}</span><span className="age-rating">PG-13</span></div>
      <p className="hero-description">{featured.overview || 'A new adventure is waiting. Discover the stories everyone will be talking about.'}</p>
      <div className="hero-buttons"><button className="primary-play" onClick={() => startPlayer(featured,movieType,1,1)}><Play size={18} fill="currentColor"/>Play</button><button className="secondary-info" onClick={() => open(featured,movieType)}><Info size={19}/>More Info</button></div>
    </div></div><div className="hero-pagination" aria-label="Featured titles">{slides.slice(0,6).map((x,i)=><button key={x.id} aria-label={`Show ${label(x)}`} className={i===hero?'selected':''} onClick={()=>setHero(i)}/>)}</div>
    <div className="hero-side-controls"><button aria-label="Previous featured title" onClick={()=>changeHero(-1)}><ChevronLeft size={20}/></button><button aria-label="Next featured title" onClick={()=>changeHero(1)}><ChevronRight size={20}/></button></div>
  </section>
  <div className="browse-content">
    {activeNav==='My List' ? <section id="my-list"><Carousel title="My List" items={savedItems} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave}/>{!savedItems.length&&<div className="empty-list"><Bookmark size={26}/><h3>Your saved titles appear here.</h3><p>Choose a movie or show and add it to your list.</p></div>}</section> : <>
      {showAll && <Carousel title="Continue Watching" items={continueItems} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave} progressMode/>}
      {(showAll || activeNav==='TV') && <Carousel title="Top 10 TV Shows Today" items={topShows} type="tv" onOpen={open} savedIds={savedIds} onSave={togglesave} ranked/>}
      {(showAll || activeNav==='Movies') && <Carousel title="Top 10 Movies Today" items={topMovies} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave} ranked/>}
      {(showAll || activeNav==='Movies' || activeNav==='TV') && <Carousel title="What's Trending" items={trending} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave}/>}
      {(showAll || activeNav==='TV') && <div id="tv-row"><Carousel title="Popular Shows" items={allSeries} type="tv" onOpen={open} savedIds={savedIds} onSave={togglesave}/></div>}
      {(showAll || activeNav==='Movies') && <div id="movies-row"><Carousel title="Popular Movies" items={popular.length ? popular : allMovies} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave}/><Carousel title="In Cinemas" items={film} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave}/></div>}
      {(showAll || activeNav==='Anime') && <div id="anime-row"><Carousel title="Anime" items={anime} type="tv" onOpen={open} savedIds={savedIds} onSave={togglesave}/></div>}
      {showAll && categories.map(cat => <Carousel key={cat.id} title={cat.title} items={allTitles.filter(x=>x.genre_ids?.includes(cat.id))} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave}/>)}
      {loading && <div className="loading-indicator"><span/><span/><span/>Loading titles</div>}
    </>}
  </div></main>
  <footer className="site-footer"><a className="brand" href="#top" aria-label="Verilabs home"><svg className="brand-symbol" viewBox="0 0 40 48" aria-hidden="true"><path d="M20 2 39 45H1L20 2Z" fill="currentColor"/></svg></a><span>VERILABS · MOVIES & SERIES</span><div><button onClick={()=>goNav('Discover')}>DISCOVER</button><button onClick={()=>goNav('Movies')}>MOVIES</button><button onClick={()=>goNav('TV')}>TV</button><button onClick={()=>goNav('Anime')}>ANIME</button></div></footer>
  {search&&<SearchOverlay onClose={()=>setSearch(false)} onOpen={open} savedIds={savedIds} onSave={togglesave} />}{player&&<PlayerModal player={player} onClose={()=>setPlayer(null)} />}{toast&&<div className="toast"><Check size={15}/>{toast}</div>}{welcomeOpen&&<WelcomeModal onDismiss={dismissWelcome}/>}</div>;
}

function PlayerModal({ player, onClose }) {
  const { item, type, season, episode } = player;
  const isShow = type === 'tv';
  const [provider, setProvider] = useState('vidora');
  const path = isShow ? `tv/${item.id}/${season}/${episode}` : `movie/${item.id}`;
  const params = new URLSearchParams({ primaryColor: '36D8EB', secondaryColor: '09252C', iconColor: 'F1F7F8', title: 'true', poster: 'true', autoplay: 'true', ...(isShow ? { nextbutton: 'true' } : {}) });
  const src = provider === 'vidcore'
    ? `https://vidcore.org/embed/${path}`
    : `https://vidora.ac/${path}?${params.toString()}`;
  return <div className="player-backdrop player-fullpage" onClick={onClose}><section className="player-dialog" onClick={e => e.stopPropagation()}><div className="player-top"><button onClick={onClose}><ArrowLeft size={19}/><span>Back</span></button><div><span className="player-kicker">NOW PLAYING</span><strong>{label(item)}{isShow && <small> · S{season} E{episode}</small>}</strong></div><div className="provider-switch" aria-label="Choose playback provider"><button className={provider==='vidora'?'selected':''} onClick={() => setProvider('vidora')}>Vidora</button><button className={provider==='vidcore'?'selected':''} onClick={() => setProvider('vidcore')}>Vidcore</button></div></div><div className="player-frame"><iframe key={src} title={`Watch ${label(item)}`} src={src} sandbox="allow-scripts allow-same-origin allow-forms allow-presentation" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="origin"/></div><div className="player-bottom"><span><span className="player-live-dot"/> NOW PLAYING ON {provider.toUpperCase()}</span><span>{isShow ? `SEASON ${season} · EPISODE ${episode}` : 'ENJOY THE MOVIE'}</span></div></section></div>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
