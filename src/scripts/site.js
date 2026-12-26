const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Gentle wheel scroll ---------- */

if (!reducedMotion) {
  let targetScrollY = window.scrollY;
  let scrollFrame = 0;
  const root = document.documentElement;

  const animateScroll = () => {
    scrollFrame = 0;
    const current = window.scrollY;
    const distance = targetScrollY - current;
    if (Math.abs(distance) < 0.5) {
      window.scrollTo(0, targetScrollY);
      return;
    }
    window.scrollTo(0, current + distance * 0.18);
    scrollFrame = requestAnimationFrame(animateScroll);
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollFrame) targetScrollY = window.scrollY;
    },
    { passive: true }
  );

  window.addEventListener(
    'wheel',
    (event) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        !event.deltaY ||
        root.classList.contains('is-intro') ||
        (event.target instanceof Element && event.target.closest('dialog[open], [data-native-scroll]'))
      ) return;

      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      const maxScrollY = Math.max(root.scrollHeight - window.innerHeight, 0);
      targetScrollY = Math.min(Math.max(targetScrollY + event.deltaY * unit * 0.88, 0), maxScrollY);
      event.preventDefault();
      if (!scrollFrame) scrollFrame = requestAnimationFrame(animateScroll);
    },
    { passive: false }
  );
}

/* ---------- Graphics that draw themselves in when they scroll into view ---------- */

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.16 }
);
document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));

/* ---------- Team principal profiles ---------- */

document.querySelectorAll('[data-profile-open]').forEach((trigger) => {
  const dialog = document.getElementById(trigger.dataset.profileOpen);
  if (!(dialog instanceof HTMLDialogElement)) return;

  trigger.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('[data-profile-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
});

/* ---------- Home: each word of the tagline has its picture ---------- */

const hero = document.querySelector('[data-hero]');

if (hero) {
  const pictures = [...hero.querySelectorAll('.home-hero-pictures img')];
  const words = [...hero.querySelectorAll('.home-hero-words a')];
  let current = 0;

  // The new picture wipes across the old one, which stays in place underneath.
  const show = (index) => {
    if (index === current) return;
    pictures.forEach((picture) => picture.classList.remove('was-active'));
    pictures[current].classList.replace('is-active', 'was-active');
    pictures[index].classList.add('is-active');
    words[current].classList.remove('is-active');
    words[index].classList.add('is-active');
    current = index;
  };

  // Plays through the words once and returns to the first, unless the visitor takes over.
  const timers = reducedMotion ? [] : [1, 2, 0].map((index, turn) => setTimeout(() => show(index), 4000 + turn * 2600));
  words.forEach((word, index) => {
    ['pointerenter', 'focus'].forEach((type) => {
      word.addEventListener(type, () => {
        timers.forEach(clearTimeout);
        show(index);
      });
    });
  });
}

/* ---------- Work bands (All Works page) ---------- */

const bands = [...document.querySelectorAll('.band')];

if (bands.length) {
  const setOpen = (band, open) => {
    band.classList.toggle('is-open', open);
    band.querySelector('.band-name').setAttribute('aria-expanded', String(open));
  };
  // Links such as /works/#civic arrive with that band open.
  const openLinked = () => bands.filter((band) => `#${band.id}` === location.hash).forEach((band) => setOpen(band, true));

  bands.forEach((band) => {
    band.querySelector('.band-name').addEventListener('click', () => setOpen(band, !band.classList.contains('is-open')));
  });
  window.addEventListener('hashchange', openLinked);
  openLinked();
}

/* ---------- Backdrop video playlist ---------- */

const videoStage = document.querySelector('.video-stage[data-playlist]');
const heroVideos = videoStage ? [...videoStage.querySelectorAll('.hero-video')] : [];
const playlist = videoStage ? JSON.parse(videoStage.dataset.playlist) : [];

if (heroVideos.length === 2 && playlist.length > 0 && !reducedMotion) {
  let activeVideoIndex = 0;
  let activePlaylistIndex = 0;
  let queuedPlaylistIndex = 1 % playlist.length;
  let isTransitioningHero = false;

  const setVideoSource = (video, source) => {
    if (!video || !source || video.dataset.src === source) return;
    video.src = source;
    video.dataset.src = source;
    video.load();
  };

  const safePlay = (video) => {
    const playPromise = video?.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  };

  const queueNextHeroVideo = () => {
    setVideoSource(heroVideos[1 - activeVideoIndex], playlist[queuedPlaylistIndex]);
  };

  const transitionHeroVideo = () => {
    if (isTransitioningHero) return;
    isTransitioningHero = true;

    const currentVideo = heroVideos[activeVideoIndex];
    const nextVideo = heroVideos[1 - activeVideoIndex];

    nextVideo.currentTime = 0;
    safePlay(nextVideo);
    nextVideo.classList.add('is-active');
    currentVideo.classList.remove('is-active');

    window.setTimeout(() => {
      currentVideo.pause();
      activeVideoIndex = 1 - activeVideoIndex;
      activePlaylistIndex = queuedPlaylistIndex;
      queuedPlaylistIndex = (activePlaylistIndex + 1) % playlist.length;
      queueNextHeroVideo();
      isTransitioningHero = false;
    }, 280);
  };

  heroVideos.forEach((video) => {
    video.addEventListener('timeupdate', () => {
      if (video !== heroVideos[activeVideoIndex]) return;
      if (video.duration - video.currentTime <= 0.18) {
        transitionHeroVideo();
      }
    });

    ['ended', 'error'].forEach((type) => {
      video.addEventListener(type, () => {
        if (video === heroVideos[activeVideoIndex]) transitionHeroVideo();
      });
    });
  });

  setVideoSource(heroVideos[0], playlist[0]);
  queueNextHeroVideo();
  safePlay(heroVideos[0]);
}

/* ---------- Gallery lightbox ---------- */

// <dialog> handles Escape, keeping focus inside, and returning it to the picture.
const lightbox = document.querySelector('#lightbox');
const galleryItems = [...document.querySelectorAll('.gallery-item')];

if (galleryItems.length) {
  const picture = lightbox.querySelector('img');
  let current = 0;

  const show = (index) => {
    current = (index + galleryItems.length) % galleryItems.length;
    picture.src = galleryItems[current].href;
    picture.alt = galleryItems[current].querySelector('img').alt;
  };

  galleryItems.forEach((item, index) => {
    item.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      show(index);
      lightbox.showModal();
      document.body.classList.add('modal-open');
    });
  });
  lightbox.addEventListener('click', (event) => {
    const { step } = event.target.dataset;
    if (step) show(current + Number(step));
    else if (event.target !== picture) lightbox.close();
  });
  lightbox.addEventListener('close', () => document.body.classList.remove('modal-open'));
  lightbox.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
}
