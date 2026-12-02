import { useCallback, useEffect, useRef, useState } from 'react';
import AuthPage from '../features/authentication/AuthPage';
import SiteFooter from '../features/site-footer/SiteFooter';
import SiteHeader from '../features/site-header/SiteHeader';
import DestinationSearch from '../features/destination-search/DestinationSearch';
import Hero from '../features/hero/Hero';
import TravelInspiration from '../features/travel-inspiration/TravelInspiration';
import CurationPage from '../features/curation/CurationPage';
import PostPage from '../features/curation/PostPage';
import LocationDirectory from '../features/locations/LocationDirectory';
import LocationPage from '../features/locations/LocationPage';
import PostsPage from '../features/posts/PostsPage';
import RoutesPage from '../features/routes/RoutesPage';
import ProfilePage from '../features/profile/ProfilePage';
import { getProfile } from '../shared/api/profile';
import { getSessionUsername } from '../shared/api/client';

function isAuthRoute(hash: string) {
  return hash === '#login' || hash === '#register' || hash === '#account';
}

export default function App() {
  const [route, setRoute] = useState(() => {
    const hash = window.location.hash;
    return hash && !isAuthRoute(hash) ? hash : '#home';
  });
  const [username, setUsername] = useState<string | null>(() => getSessionUsername());
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  const [collectionSearch, setCollectionSearch] = useState(() => window.sessionStorage.getItem('travely.collectionSearch') ?? '');
  const [isDeepPaused, setIsDeepPaused] = useState(false);
  const previousPageHash = useRef('#home');
  const isAuthOpen = isAuthRoute(route);
  const backgroundRoute = isAuthOpen ? previousPageHash.current : route;
  const isCollection = backgroundRoute.startsWith('#collection');
  const isPost = backgroundRoute.startsWith('#post?');
  const isLocationDirectory = backgroundRoute === '#locations' || backgroundRoute.startsWith('#locations?');
  const isPosts = backgroundRoute === '#posts' || backgroundRoute.startsWith('#posts?');
  const isRoutes = backgroundRoute === '#routes' || backgroundRoute.startsWith('#routes?');
  const isRoute = backgroundRoute === '#route/new' || backgroundRoute.startsWith('#route?');
  const isProfile = backgroundRoute.startsWith('#profile?');
  const routeParams = new URLSearchParams(backgroundRoute.split('?')[1] ?? '');
  const savedCollectionParams = new URLSearchParams(collectionSearch);
  const savedCity = savedCollectionParams.get('city') ?? '';
  const collectionHref = savedCity ? `#collection?${collectionSearch}` : '';
  const routeId = Number(isRoute ? routeParams.get('id') : 0);
  const profileUser = isProfile ? Number(routeParams.get('user')) : 0;
  const isLocation = backgroundRoute === '#location/new' || backgroundRoute.startsWith('#location?');
  const locationParams = isLocation && backgroundRoute.includes('?') ? new URLSearchParams(backgroundRoute.split('?')[1] ?? '') : null;
  const locationId = Number(locationParams?.get('id'));
  const curatedSlug = locationParams?.get('curated') ?? undefined;
  const postParams = isPost ? new URLSearchParams(backgroundRoute.split('?')[1] ?? '') : null;
  const postId = Number(postParams?.get('id'));
  const postCity = postParams?.get('city') ?? '';
  const collectionQuery = isCollection ? new URLSearchParams(backgroundRoute.split('?')[1] ?? '').get('city')?.trim() ?? '' : '';
  const collectionEditPostId = isCollection ? Number(new URLSearchParams(backgroundRoute.split('?')[1] ?? '').get('editPost')) : 0;
  const mode = isAuthOpen ? route.slice(1) as 'login' | 'register' | 'account' : 'login';
  const closeAuth = useCallback(() => {
    const pageHash = previousPageHash.current;
    window.history.replaceState(window.history.state, '', pageHash);
    setRoute(pageHash);
  }, []);

  useEffect(() => {
    // Modal hashes belong to the current visit, not a fresh page load.
    if (isAuthRoute(window.location.hash)) {
      window.history.replaceState(window.history.state, '', '#home');
    }

    function syncLocation() {
      setRoute(window.location.hash || '#home');
      setUsername(getSessionUsername());
    }

    window.addEventListener('hashchange', syncLocation);
    window.addEventListener('travely:session-changed', syncLocation);
    return () => { window.removeEventListener('hashchange', syncLocation); window.removeEventListener('travely:session-changed', syncLocation); };
  }, []);

  useEffect(() => {
    if (!username) { setDisplayName(null); setAvatar(null); setUserId(null); return; }
    const controller = new AbortController();
    void getProfile(undefined, controller.signal).then((profile) => { setDisplayName(profile.nickname || `Мандрівник #${profile.id}`); setAvatar(profile.avatar); setUserId(profile.id); }).catch(() => { if (controller.signal.aborted) return; if (!getSessionUsername()) setUsername(null); else { setDisplayName('Мандрівник'); setAvatar(null); } });
    return () => controller.abort();
  }, [username]);

  useEffect(() => {
    if (!isAuthOpen) previousPageHash.current = route;
  }, [isAuthOpen, route]);

  useEffect(() => {
    if (!isCollection || !collectionQuery) return;
    const params = new URLSearchParams();
    params.set('city', collectionQuery);
    const date = routeParams.get('date');
    const people = routeParams.get('people');
    if (date) params.set('date', date);
    if (people) params.set('people', people);
    const next = params.toString();
    window.sessionStorage.setItem('travely.collectionSearch', next);
    setCollectionSearch(next);
  }, [backgroundRoute, isCollection, collectionQuery]);

  useEffect(() => {
    if (isCollection || isPost || isLocationDirectory || isLocation || isPosts || isRoutes || isRoute || isProfile) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [backgroundRoute, isCollection, isPost, isLocationDirectory, isLocation, isPosts, isRoutes, isRoute, isProfile]);

  useEffect(() => {
    if (!isAuthOpen) {
      setIsDeepPaused(false);
      return;
    }
    const timer = window.setTimeout(() => setIsDeepPaused(true), 1800);
    return () => window.clearTimeout(timer);
  }, [isAuthOpen]);

  return (
    <>
      <SiteHeader username={username ? displayName || 'Мандрівник' : null} avatar={avatar} isPaused={isAuthOpen} collectionSearch={collectionSearch} currentRoute={backgroundRoute.split('?')[0]} />
      <div className={`site-content${isAuthOpen ? ' is-paused' : ''}${isAuthOpen && isDeepPaused ? ' is-deep-paused' : ''}`} aria-hidden={isAuthOpen}>
        {isPost && Number.isInteger(postId) && postId > 0 ? <PostPage id={postId} city={postCity} username={username} userId={userId} /> : isPosts ? <PostsPage username={username} city={routeParams.get('city') ?? ''} /> : isProfile ? <ProfilePage user={profileUser} currentUserId={userId} /> : isRoutes || isRoute ? <RoutesPage id={Number.isInteger(routeId) && routeId > 0 ? routeId : undefined} create={backgroundRoute === '#route/new'} username={username} city={routeParams.get('city') ?? ''} date={routeParams.get('date') ?? ''} people={Number(routeParams.get('people')) || 0} /> : isLocationDirectory ? <LocationDirectory username={username} city={routeParams.get('city') ?? ''} /> : isLocation ? <LocationPage id={Number.isInteger(locationId) && locationId > 0 ? locationId : undefined} curatedSlug={curatedSlug} username={username} collectionHref={locationParams?.get('from') === 'collection' ? collectionHref : ''} /> : isCollection ? <CurationPage query={collectionQuery} date={routeParams.get('date') ?? ''} people={routeParams.get('people') ?? ''} username={username} userId={userId} editPostId={collectionEditPostId} /> : (
          <main id="home">
            <Hero />
            <DestinationSearch />
            <TravelInspiration />
          </main>
        )}
        <SiteFooter />
      </div>
      <AuthPage
        open={isAuthOpen}
        mode={mode}
        username={username}
        onClose={closeAuth}
        onSuccess={(signedInUser) => {
          setUsername(signedInUser);
          closeAuth();
        }}
        onSignOut={() => {
          setUsername(null);
          closeAuth();
        }}
        onProfileChange={(profile) => { setDisplayName(profile.nickname || `Мандрівник #${profile.id}`); setAvatar(profile.avatar); setUserId(profile.id); }}
      />
    </>
  );
}
