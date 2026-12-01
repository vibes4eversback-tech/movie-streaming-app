import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight, Clapperboard, Compass, Film, Heart, Info, Menu, Play, Plus, Search, Sparkles, Star, Tv, Volume2, X } from 'lucide-react';
import './styles.css';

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
  const [data, setData] = useState({ film: fallbackMovies, series: [], trending: [], popular: [] });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      tmdb('/trending/all/week', { 'include_adult': 'false' }),
      tmdb('/movie/now_playing', { page: 1 }),
      tmdb('/tv/top_rated', { page: 1 }),
      tmdb('/movie/top_rated', { page: 1 }),
    ]).then((results) => {
      if (!alive) return;
      const get = (n) => results[n].status === 'fulfilled' ? results[n].value.results || [] : [];
      const trending = get(0).filter(m => m.media_type !== 'person');
      const films = get(1);
      const shows = get(2);
      const rated = get(3);
      setData({ film: films.length ? films : fallbackMovies, series: shows, trending: trending.length ? trending : [...fallbackMovies, ...shows], popular: rated.length ? rated : fallbackMovies });
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);
  return { ...data, loading };
}

function PosterCard({ item, type, onOpen, saved, onSave, index = 0 }) {
  const title = label(item);
  const poster = img(item.poster_path) || FALLBACK_POSTERS[index % FALLBACK_POSTERS.length];
  return <article className="poster-card" onClick={() => onOpen(item, type)} tabIndex="0" onKeyDown={e => e.key === 'Enter' && onOpen(item, type)}>
    <div className="poster-art"><img src={poster} alt={`${title} poster`} loading="lazy" onError={e => { e.currentTarget.src = FALLBACK_POSTERS[index % FALLBACK_POSTERS.length]; }} />
      <div className="poster-wash"><span className="poster-play"><Play size={19} fill="currentColor" /></span></div>
      <button className={`save-pill ${saved ? 'is-saved' : ''}`} aria-label={saved ? `Remove ${title} from saved` : `Save ${title}`} onClick={e => { e.stopPropagation(); onSave(item, type); }}>{saved ? <Check size={15} /> : <Plus size={15} />}</button>
      {item.vote_average > 0 && <span className="rating-pill"><Star size={10} fill="currentColor" />{item.vote_average.toFixed(1)}</span>}
    </div>
    <div className="poster-meta"><div><h3>{title}</h3><p>{year(item)} <span>·</span> {genres[item.genre_ids?.[0]] || (type === 'tv' ? 'Series' : 'Film')}</p></div><button className="tiny-arrow" aria-label={`Open ${title}`}><ArrowRight size={14} /></button></div>
  </article>;
}

function Carousel({ title, eyebrow, items = [], type = 'movie', onOpen, savedIds, onSave, actionLabel }) {
  const [offset, setOffset] = useState(0);
  const id = React.useId();
  if (!items.length) return null;
  const scroll = dir => document.getElementById(id)?.scrollBy({ left: dir * 680, behavior: 'smooth' });
  return <section className="catalog-section"><div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div><div className="section-actions">{actionLabel && <button className="text-link" onClick={() => onOpen(null, 'all')}>{actionLabel}<ArrowRight size={14}/></button>}<button className="round-arrow" aria-label={`Scroll ${title} left`} onClick={() => scroll(-1)}><ChevronLeft size={17}/></button><button className="round-arrow" aria-label={`Scroll ${title} right`} onClick={() => scroll(1)}><ChevronRight size={17}/></button></div></div>
    <div className="poster-track" id={id}>{items.map((item, index) => <PosterCard key={`${type}-${item.id}`} item={item} index={index} type={item.media_type || type} onOpen={onOpen} saved={savedIds.includes(item.id)} onSave={onSave}/>)}</div></section>;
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
  return <main className="detail-page"><div className="detail-backdrop" style={{ backgroundImage: `linear-gradient(90deg, rgba(15,15,14,.98) 0%, rgba(15,15,14,.88) 37%, rgba(15,15,14,.33) 72%, rgba(15,15,14,.34) 100%),linear-gradient(0deg,#10100f 0%,transparent 58%),url('${heroImage}')` }}/><div className="detail-top"><button className="back-button" onClick={onBack}><ArrowLeft size={17}/> <span>Back to discover</span></button><span className="detail-brand">afterglow<span>®</span></span><button className={`detail-save ${saved ? 'active' : ''}`} onClick={() => onSave(item, isShow ? 'tv' : 'movie')}>{saved ? <Check size={15}/> : <Bookmark size={15}/>}<span>{saved ? 'In your list' : 'Add to list'}</span></button></div>
    <div className="detail-hero-copy"><p className="eyebrow">{isShow ? 'THE SERIES' : 'FEATURED FILM'} <span className="tiny-spark">✳</span></p><h1>{title}</h1><div className="detail-stats"><span className="rating-stars"><Star size={13} fill="currentColor"/>{details.vote_average?.toFixed(1) || '—'}</span><span>{year(details)}</span><span>{isShow ? `${details.number_of_seasons || '—'} season${details.number_of_seasons === 1 ? '' : 's'}` : (details.runtime ? `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m` : 'Feature')}</span><span className="quality-chip">HD</span></div><p className="detail-overview">{details.overview || 'A story waiting to be discovered. Settle in and press play.'}</p><div className="detail-genres">{genresList.slice(0, 3).map(g => <span key={g}>{g}</span>)}</div><div className="detail-buttons"><button className="primary-play" onClick={() => play(1, 1)}><Play size={17} fill="currentColor"/>Play {isShow ? 'S1 · E1' : 'film'}</button><button className="outline-round" onClick={() => onSave(item, isShow ? 'tv' : 'movie')} aria-label="Save title">{saved ? <Check size={18}/> : <Plus size={19}/>}</button></div><div className="detail-extra">{details.tagline && <p className="tagline">“{details.tagline}”</p>}{cast && <p><span>STARRING</span>{cast}</p>}<p><span>RELEASED</span>{details.release_date || details.first_air_date || '—'}</p></div></div>
    {isShow && <section className="episodes-area"><div className="episodes-title"><div><p className="eyebrow">YOUR NEXT CHAPTER</p><h2>Episodes</h2></div><div className="season-select-wrap"><button className={`season-select ${seasonOpen ? 'open' : ''}`} onClick={() => setSeasonOpen(v => !v)}>Season {season}<ChevronDown size={15}/></button>{seasonOpen && <div className="season-menu">{Array.from({ length: seasonCount }, (_, i) => i + 1).map(n => <button className={season === n ? 'selected' : ''} key={n} onClick={() => { setSeason(n); setSeasonOpen(false); }}>{season === n && <Check size={13}/>}Season {n}</button>)}</div>}</div></div><div className="episode-grid">{episodes.length ? episodes.map(ep => <button className="episode-card" key={ep.id} onClick={() => play(season, ep.episode_number)}><div className="episode-image">{ep.still_path ? <img src={img(ep.still_path, 'w500')} alt=""/> : <div className="episode-placeholder"><Tv size={26}/></div>}<span className="episode-play"><Play size={17} fill="currentColor"/></span><small>{ep.runtime ? `${ep.runtime} min` : `EP ${String(ep.episode_number).padStart(2,'0')}`}</small></div><div className="episode-copy"><span>EPISODE {String(ep.episode_number).padStart(2, '0')}</span><h3>{ep.name}</h3><p>{ep.overview || 'The story continues…'}</p></div></button>) : <p className="episode-empty">{seasonInfo ? 'No episodes listed for this season.' : 'Loading episodes…'}</p>}</div></section>}
    {!isShow && <div className="movie-detail-tail"><span><Clapperboard size={15}/> A feature picked for your evening</span><button className="tail-play" onClick={() => play(1,1)}><Play size={13} fill="currentColor"/> Start watching</button></div>}
  </main>;
}

function App() {
  const { film, series, trending, popular, loading } = useBrowseData();
  const [activeNav, setActiveNav] = useState('Discover');
  const [detail, setDetail] = useState(null);
  const [player, setPlayer] = useState(null);
  const [search, setSearch] = useState(false);
  const [saved, setSaved] = useState(savedRead);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [hero, setHero] = useState(0);
  const [toast, setToast] = useState('');
  const savedIds = useMemo(() => saved.map(x => x.id), [saved]);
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
  const open = useCallback((item, type) => { if (type === 'all') { setActiveNav('Films'); return; } if (!item) return; setDetail({ item, type: type === 'tv' ? 'tv' : 'movie' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);
  const closeDetail = useCallback(() => { setDetail(null); setActiveNav('Discover'); }, []);
  const startPlayer = useCallback((item, type, season = 1, episode = 1) => { setPlayer({ item, type, season, episode }); }, []);
  const featured = trending[hero % Math.max(trending.length, 1)] || fallbackMovies[0];
  const featuredType = featured.media_type === 'tv' ? 'tv' : 'movie';
  const savedItems = useMemo(() => saved.map(x => ({ ...x, media_type: x.type })), [saved]);
  const nav = ['Discover', 'Films', 'Series', 'My List'];
  const goNav = key => { setActiveNav(key); setMobileMenu(false); if (key !== 'Discover') setDetail(null); setTimeout(() => { if (key === 'My List') document.getElementById('my-list')?.scrollIntoView({ behavior: 'smooth' }); else document.getElementById(key === 'Series' ? 'series-row' : 'films-row')?.scrollIntoView({ behavior: 'smooth' }); }, 20); };
  useEffect(() => { const handle = e => { if (e.key === 'Escape') { setSearch(false); setPlayer(null); setMobileMenu(false); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true); } }; window.addEventListener('keydown', handle); return () => window.removeEventListener('keydown', handle); }, []);
  useEffect(() => { const listener = e => { if (e.origin !== 'https://vidora.ac') return; if (e.data?.type === 'MEDIA_DATA' && e.data.data) { try { const existing = JSON.parse(localStorage.getItem('afterglow:progress') || '{}'); existing[e.data.data.id] = e.data.data; localStorage.setItem('afterglow:progress', JSON.stringify(existing)); } catch {} } }; window.addEventListener('message', listener); return () => window.removeEventListener('message', listener); }, []);

  if (detail) return <><DetailPage item={detail.item} type={detail.type} onBack={closeDetail} onPlay={startPlayer} saved={savedIds.includes(detail.item.id)} onSave={togglesave}/>{player && <PlayerModal player={player} onClose={() => setPlayer(null)}/>}</>;
  const showingSeries = activeNav === 'Series';
  return <div className="app-shell"><header className="site-header"><a className="brand" href="#top" onClick={e => { e.preventDefault(); goNav('Discover'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>afterglow<span>®</span></a><nav className={`main-nav ${mobileMenu ? 'mobile-open' : ''}`}>{nav.map((item, i) => <button key={item} className={`${activeNav === item ? 'active' : ''} ${i === 3 ? 'nav-list' : ''}`} onClick={() => goNav(item)}>{item === 'My List' && <Bookmark size={13} />}{item}{item === 'My List' && saved.length > 0 && <span className="nav-count">{saved.length}</span>}</button>)}</nav><div className="header-tools"><button className="search-trigger" onClick={() => setSearch(true)} aria-label="Search"><Search size={16}/><span>Search</span><kbd>⌘ K</kbd></button><span className="header-divider"/><button className="avatar" aria-label="Guest profile">m</button><button className="mobile-menu" aria-label="Toggle menu" onClick={() => setMobileMenu(x => !x)}>{mobileMenu ? <X size={21}/> : <Menu size={21}/>}</button></div></header>
    <main id="top"><section className="hero-section"><div className="hero-image" style={{ backgroundImage: `linear-gradient(90deg,rgba(16,16,15,.97) 2%,rgba(16,16,15,.82) 37%,rgba(16,16,15,.25) 72%,rgba(16,16,15,.06) 100%),linear-gradient(0deg,#10100f 0%,rgba(16,16,15,.2) 29%,transparent 62%),url('${img(featured.backdrop_path, 'original') || FALLBACK_BACKDROPS[hero % FALLBACK_BACKDROPS.length]}')` }} key={featured.id}/><div className="hero-content"><div className="hero-topline"><span className="live-dot"/>YOUR FRONT ROW SEAT<span className="topline-asterisk">✳</span><span>ISSUE 001 / 2026</span></div><div className="hero-copy"><p className="eyebrow"><Sparkles size={13}/> EDITOR’S PICK <span>·</span> {featuredType === 'tv' ? 'SERIES' : 'FILM'}</p><h1>{label(featured)}</h1><div className="hero-details"><span><Star size={13} fill="currentColor"/>{featured.vote_average?.toFixed(1) || '8.4'}</span><span>{year(featured) || '2024'}</span><span>{genres[featured.genre_ids?.[0]] || 'Drama'}</span><span className="age-rating">16+</span></div><p className="hero-description">{featured.overview || 'Discover a story made to stay with you. Make tonight a little more cinematic.'}</p><div className="hero-buttons"><button className="primary-play" onClick={() => startPlayer(featured, featuredType, 1, 1)}><Play size={16} fill="currentColor"/>Play {featuredType === 'tv' ? 'S1 · E1' : 'now'}</button><button className="secondary-info" onClick={() => open(featured, featuredType)}><Info size={17}/> More info</button><button className={`hero-save ${savedIds.includes(featured.id) ? 'active' : ''}`} aria-label="Add to your list" onClick={() => togglesave(featured, featuredType)}>{savedIds.includes(featured.id) ? <Check size={17}/> : <Plus size={18}/>}</button></div></div><div className="hero-foot"><div className="carousel-count"><b>{String(hero + 1).padStart(2, '0')}</b><span></span>{String(Math.min(trending.length || fallbackMovies.length, 99)).padStart(2, '0')}</div><div className="hero-dots">{trending.slice(0, 5).map((x, i) => <button aria-label={`Show ${label(x)}`} className={i === hero ? 'selected' : ''} key={x.id} onClick={() => setHero(i)}/>)}</div><div className="hero-arrows"><button aria-label="Previous featured title" onClick={() => setHero(x => (x - 1 + Math.min(trending.length, 5)) % Math.min(trending.length, 5))}><ArrowLeft size={16}/></button><button aria-label="Next featured title" onClick={() => setHero(x => (x + 1) % Math.min(trending.length, 5))}><ArrowRight size={16}/></button></div><span className="hero-note">MADE FOR YOUR NEXT MOVIE NIGHT <span>↗</span></span></div></div><div className="hero-index"><span>01</span> — NOW SHOWING</div></section>
      <div className="content-wrap"><div className="catalog-intro"><div><p className="eyebrow">A LITTLE LESS SCROLLING, A LOT MORE FEELING</p><h2>Find your <span>kind</span> of story.</h2></div><button className="surprise-button" onClick={() => { const choices = trending.length ? trending : fallbackMovies; open(choices[Math.floor(Math.random() * choices.length)], 'movie'); }}><Sparkles size={15}/>Surprise me <ArrowRight size={14}/></button></div>
        {(activeNav === 'Discover' || activeNav === 'Films') && <><Carousel eyebrow="THE TALK OF TONIGHT" title="Trending now" items={trending} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave}/><div className="editorial-banner"><div className="editorial-mark">a<span>®</span></div><div><p className="eyebrow">A GOOD NIGHT, WELL SPENT</p><h3>Some stories stay<br/>with you.</h3></div><p className="editorial-note">A carefully chosen collection<br/>of worlds worth wandering into.</p><span className="editorial-star">✳</span></div><div id="films-row"><Carousel eyebrow="LIGHTS DOWN, FEELINGS UP" title="Films for the feeling" items={film.length ? film : fallbackMovies} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave}/></div><Carousel eyebrow="THE SERIES EDIT" title="One more episode" items={series} type="tv" onOpen={open} savedIds={savedIds} onSave={togglesave}/><Carousel eyebrow="CULTURE, CURATED" title="The ones you'll talk about" items={popular} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave}/></>}
        {activeNav === 'Series' && <div id="series-row"><Carousel eyebrow="YOUR NEXT FAVORITE WORLD" title="Series to settle into" items={series.length ? series : trending.filter(x => x.media_type === 'tv')} type="tv" onOpen={open} savedIds={savedIds} onSave={togglesave}/><Carousel eyebrow="A LITTLE DRAMA, A LOT OF HEART" title="The episode goes on" items={trending.filter(x => x.media_type === 'tv')} type="tv" onOpen={open} savedIds={savedIds} onSave={togglesave}/></div>}
        {activeNav === 'My List' && <div id="my-list"><Carousel eyebrow="YOUR SAVED STORIES" title="Your list" items={savedItems} type="movie" onOpen={open} savedIds={savedIds} onSave={togglesave}/>{!savedItems.length && <div className="empty-list"><Bookmark size={24}/><h3>A little room for a good story.</h3><p>Save a film or series and it will be waiting here.</p></div>}</div>}
        {loading && <div className="loading-indicator"><span/><span/><span/>Curating your cinema</div>}
        <div className="newsletter"><div className="newsletter-icon"><Volume2 size={18}/></div><div><p className="eyebrow">A NOTE FROM THE PROJECTION BOOTH</p><h3>Stay for the good stuff.</h3><p>Fresh picks, stories, and a little movie magic in your inbox.</p></div><form onSubmit={e => { e.preventDefault(); setToast('You’re on the list ✨'); e.currentTarget.reset(); setTimeout(() => setToast(''), 2500); }}><input type="email" placeholder="Your email address" aria-label="Your email address" required/><button aria-label="Subscribe"><ArrowRight size={17}/></button></form><span className="newsletter-flower">✳</span></div>
      </div></main><footer className="site-footer"><a className="brand" href="#top">afterglow<span>®</span></a><span>A GOOD STORY, WELL TOLD. © 2026</span><div><a href="#top">ABOUT</a><a href="#top">CONTACT</a><a href="#top">THE FINE PRINT</a></div><span className="footer-love">MADE FOR MOVIE PEOPLE <Heart size={12}/></span></footer>
      {search && <SearchOverlay onClose={() => setSearch(false)} onOpen={open} savedIds={savedIds} onSave={togglesave} />}{player && <PlayerModal player={player} onClose={() => setPlayer(null)} />}{toast && <div className="toast"><Check size={15}/>{toast}</div>}</div>;
}

function PlayerModal({ player, onClose }) {
  const { item, type, season, episode } = player;
  const isShow = type === 'tv';
  const path = isShow ? `tv/${item.id}/${season}/${episode}` : `movie/${item.id}`;
  const params = new URLSearchParams({ primaryColor: 'd5ff74', secondaryColor: '283018', iconColor: 'f0f0e8', title: 'true', poster: 'true', autoplay: 'true', ...(isShow ? { nextbutton: 'true' } : {}) });
  const src = `https://vidora.ac/${path}?${params.toString()}`;
  return <div className="player-backdrop" onClick={onClose}><section className="player-dialog" onClick={e => e.stopPropagation()}><div className="player-top"><button onClick={onClose}><X size={19}/><span>Close</span></button><div><span className="player-kicker">NOW PLAYING</span><strong>{label(item)}{isShow && <small> · S{season} E{episode}</small>}</strong></div><span className="player-quality">AFTERGLOW <span>●</span></span></div><div className="player-frame"><iframe title={`Watch ${label(item)}`} src={src} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="origin"/></div><div className="player-bottom"><span><span className="player-live-dot"/> SETTLE IN. YOUR FILM IS READY.</span><span>IF PLAYBACK TAKES A MOMENT, GIVE IT A SECOND.</span></div></section></div>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
