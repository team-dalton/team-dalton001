const root = document.documentElement;
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/* ---------- Home logo animation (plays by itself on arrival) ---------- */

const logoHero = document.querySelector('.logo-hero');

if (logoHero) {
  const logoVideo = logoHero.querySelector('.logo-video');
  // Reveals the navigation and the scroll cue (see global.css).
  const finishLogo = () => logoHero.classList.add('is-complete');

  if (!logoVideo || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    logoHero.classList.add('is-static', 'is-reduced');
    finishLogo();
  } else {
    // Skips the near-black opening frames so the logo starts appearing straight away.
    const START_TIME = 0.3;
    let started = false;

    // If the browser will not play the video (e.g. Low Power Mode), the still logo fades in instead.
    const showStillLogo = () => {
      logoHero.classList.add('is-static');
      window.setTimeout(finishLogo, 1600);
    };

    const playLogo = () => {
      const playPromise = logoVideo.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(showStillLogo);
      }
    };

    // Browsers pause silent video in background tabs, so only start (or resume) while the page is on screen.
    const startLogo = () => {
      if (document.hidden || logoVideo.ended) return;
      if (!started) {
        started = true;
        logoVideo.currentTime = START_TIME;
        playLogo();
      } else if (logoVideo.paused && !logoHero.classList.contains('is-static')) {
        playLogo();
      }
    };

    logoVideo.addEventListener('ended', finishLogo);
    logoVideo.addEventListener('error', showStillLogo);
    document.addEventListener('visibilitychange', startLogo);
    startLogo();
  }
}

/* ---------- Scroll reveal ---------- */

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  {
    threshold: 0.16,
    rootMargin: '0px 0px -8% 0px',
  }
);

document.querySelectorAll('.reveal').forEach((element) => {
  revealObserver.observe(element);
});

/* ---------- Scroll-driven UI ---------- */

const trackedSections = [...document.querySelectorAll('.tracked-section')];
const darkenEnd = document.querySelector('[data-darken-end]');
const scrollProgress = document.querySelector('.scroll-progress');

const updateVideoDarkness = () => {
  const scrollY = window.scrollY || window.pageYOffset;
  const fallbackDistance = Math.max((root.scrollHeight - window.innerHeight) * 0.55, 1);
  const targetY = darkenEnd ? Math.max(darkenEnd.getBoundingClientRect().top + scrollY, 1) : fallbackDistance;
  root.style.setProperty('--scroll-darkness', clamp(scrollY / targetY, 0, 1).toFixed(3));
};

const updatePageProgress = () => {
  const scrollY = window.scrollY || window.pageYOffset;
  const maxScrollable = Math.max(root.scrollHeight - window.innerHeight, 1);
  root.style.setProperty('--page-progress', clamp(scrollY / maxScrollable, 0, 1).toFixed(3));
};

const updateScrollHighlights = () => {
  const viewportHeight = window.innerHeight;
  trackedSections.forEach((section) => {
    const rect = section.getBoundingClientRect();
    const start = viewportHeight * 0.82;
    const end = viewportHeight * 0.22;
    const distance = rect.height + (start - end);
    const progress = clamp((start - rect.top) / distance, 0, 1);
    section.style.setProperty('--title-progress', progress.toFixed(3));
  });
};

/* ---------- Connecting dots (the motto section on the home page) ---------- */

// The motto sits in the middle from the start. As the section scrolls past, one line joins the
// dots around it: first a ring hugging the words, then outward lap by lap, always circling the
// motto and never crossing it. Once every dot is joined, a web of shorter links fills in.
// Dots near the pointer reach out to it.
const dotsSection = document.querySelector('.dots');
let updateDots = () => {};

if (dotsSection) {
  const canvas = dotsSection.querySelector('.dots-canvas');
  const copy = dotsSection.querySelector('.dots-copy');
  const context = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BRAND = '246, 131, 93';
  const pointer = { x: -9999, y: -9999 };
  let dots = [];
  let links = [];
  let width = 0;
  let height = 0;
  let reach = 0;
  let progress = reduceMotion ? 1 : 0;
  let visible = false;
  let frame = 0;

  // Fixed seed, so the picture is the same on every visit.
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const build = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width;
    height = rect.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    // The clear oval around the motto: no dot sits inside it and no line crosses it.
    const copyRect = copy.getBoundingClientRect();
    const cx = copyRect.left - rect.left + copyRect.width / 2;
    const cy = copyRect.top - rect.top + copyRect.height / 2;
    const rx = copyRect.width / 2 + 28;
    const ry = copyRect.height / 2 + 28;
    // 1 on the edge of the oval, less inside it, more outside.
    const ovalDistance = (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry);
    const angleOf = (dot) => Math.atan2(dot.by - cy, dot.bx - cx);
    const crossesOval = (a, b) =>
      [0.25, 0.5, 0.75].some((t) => ovalDistance(a.bx + (b.bx - a.bx) * t, a.by + (b.by - a.by) * t) < 1.02);
    const makeDot = (bx, by) => ({
      bx,
      by,
      r: 1.4 + random() * 2.2,
      phase: random() * Math.PI * 2,
      speed: 0.35 + random() * 0.5,
      x: 0,
      y: 0,
      order: 0,
    });

    seed = 11;
    // The ring: dots evenly round the oval, just outside it. Joined first, in one sweep.
    const ring = [];
    const ringCount = clamp(Math.round((rx + ry) / 46), 10, 20);
    for (let i = 0; i < ringCount; i += 1) {
      const angle = Math.PI + (i / ringCount) * Math.PI * 2 + (random() - 0.5) * 0.12;
      const scale = 1.12 + random() * 0.1;
      const x = cx + Math.cos(angle) * rx * scale;
      const y = cy + Math.sin(angle) * ry * scale;
      if (x > 8 && x < width - 8 && y > 8 && y < height - 8) ring.push(makeDot(x, y));
    }

    // Everything else: one dot per cell of a loose grid, nudged randomly (scattered, never
    // clumped), leaving a gap between the ring and the rest.
    const target = clamp(Math.round((width * height) / 22500), 22, 64);
    const cols = Math.max(4, Math.round(Math.sqrt((target * width) / height)));
    const rows = Math.max(4, Math.round(target / cols));
    const cellW = width / cols;
    const cellH = height / rows;
    reach = Math.hypot(cellW, cellH) * 1.25;
    const field = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const dot = makeDot((col + 0.15 + random() * 0.7) * cellW, (row + 0.15 + random() * 0.7) * cellH);
        if (ovalDistance(dot.bx, dot.by) > 1.4) field.push(dot);
      }
    }

    // The single line: round the ring, then outward, always stepping to a nearby dot that lies
    // a little further round the motto (clockwise), so it keeps orbiting the words.
    const chain = [...ring];
    const remaining = new Set(field);
    while (remaining.size) {
      const last = chain[chain.length - 1] || [...remaining][0];
      const lastAngle = angleOf(last);
      let next = null;
      let nextScore = Infinity;
      remaining.forEach((dot) => {
        const ahead = (angleOf(dot) - lastAngle + Math.PI * 4) % (Math.PI * 2);
        const score =
          Math.hypot(dot.bx - last.bx, dot.by - last.by) +
          (ahead / (Math.PI * 2)) * reach * 3 +
          (crossesOval(last, dot) ? 1e6 : 0);
        if (score < nextScore) {
          next = dot;
          nextScore = score;
        }
      });
      remaining.delete(next);
      chain.push(next);
    }
    // Where the line has to jump a long way to its next dot, it lifts off: only the spark
    // travels there, so no long stroke slices across the picture.
    chain.forEach((dot, index) => {
      dot.order = index;
      const next = chain[index + 1];
      dot.jump = Boolean(next) && Math.hypot(next.bx - dot.bx, next.by - dot.by) > reach * 1.6;
    });
    dots = chain;

    // The web: each dot also links to its two nearest neighbours that are not already its
    // neighbours on the line (skipping any link that would cut across the motto).
    const seen = new Set();
    links = [];
    dots.forEach((dot, i) => {
      dots
        .map((other, j) => ({ j, distance: Math.hypot(other.bx - dot.bx, other.by - dot.by) }))
        .filter(({ j, distance }) => Math.abs(j - i) > 1 && distance < reach && !crossesOval(dot, dots[j]))
        .sort((x, y) => x.distance - y.distance)
        .slice(0, 2)
        .forEach(({ j }) => {
          const key = i < j ? `${i}-${j}` : `${j}-${i}`;
          if (seen.has(key)) return;
          seen.add(key);
          links.push([dot, dots[j], random()]);
        });
    });
  };

  const draw = (now) => {
    if (!dots.length) return;
    context.clearRect(0, 0, width, height);
    const time = reduceMotion ? 0 : now / 1000;
    dots.forEach((dot) => {
      dot.x = dot.bx + Math.sin(time * dot.speed + dot.phase) * 7;
      dot.y = dot.by + Math.cos(time * dot.speed * 0.8 + dot.phase) * 7;
    });

    // The line is drawn over the first 70% of the scroll; the web fills in over the rest.
    const head = clamp(progress / 0.7, 0, 1) * (dots.length - 1);
    const web = clamp((progress - 0.55) / 0.4, 0, 1);

    context.lineCap = 'round';
    context.lineWidth = 1;
    links.forEach(([a, b, delay]) => {
      const alpha = clamp((web - delay * 0.7) / 0.3, 0, 1) * 0.28;
      if (alpha <= 0) return;
      context.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.stroke();
    });

    // The main line, brighter towards its moving tip.
    context.lineWidth = 1.6;
    const whole = Math.floor(head);
    for (let i = 0; i < Math.min(whole, dots.length - 1); i += 1) {
      const a = dots[i];
      const b = dots[i + 1];
      if (a.jump) continue;
      const freshness = clamp(1 - (head - i) / 12, 0, 1);
      context.strokeStyle = `rgba(${BRAND}, ${0.45 + freshness * 0.5})`;
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.stroke();
    }
    let tip = dots[whole];
    if (whole < dots.length - 1 && progress > 0) {
      const a = dots[whole];
      const b = dots[whole + 1];
      const part = head - whole;
      tip = { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
      if (!a.jump) {
        context.strokeStyle = `rgba(${BRAND}, 0.95)`;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(tip.x, tip.y);
        context.stroke();
      }
    }

    // Lines from the pointer to the dots around it.
    context.lineWidth = 1;
    dots.forEach((dot) => {
      const distance = Math.hypot(dot.x - pointer.x, dot.y - pointer.y);
      if (distance > reach * 1.4) return;
      context.strokeStyle = `rgba(${BRAND}, ${(1 - distance / (reach * 1.4)) * 0.6})`;
      context.beginPath();
      context.moveTo(pointer.x, pointer.y);
      context.lineTo(dot.x, dot.y);
      context.stroke();
    });

    // Dots: dim until the line reaches them, then lit in the logo colour.
    dots.forEach((dot) => {
      const lit = clamp(head - dot.order + 1, 0, 1) * (progress > 0 ? 1 : 0);
      if (lit > 0) {
        context.fillStyle = `rgba(${BRAND}, ${0.18 * lit})`;
        context.beginPath();
        context.arc(dot.x, dot.y, dot.r * 3.2, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = lit > 0 ? `rgba(255, ${Math.round(255 - 110 * lit)}, ${Math.round(255 - 160 * lit)}, ${0.5 + lit * 0.5})` : 'rgba(255, 255, 255, 0.35)';
      context.beginPath();
      context.arc(dot.x, dot.y, dot.r * (1 + lit * 0.35), 0, Math.PI * 2);
      context.fill();
    });

    // A spark at the tip while the line is still travelling.
    if (tip && progress > 0 && head < dots.length - 1) {
      const glow = context.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, 26);
      glow.addColorStop(0, 'rgba(255, 247, 241, 0.95)');
      glow.addColorStop(0.25, `rgba(${BRAND}, 0.6)`);
      glow.addColorStop(1, `rgba(${BRAND}, 0)`);
      context.fillStyle = glow;
      context.beginPath();
      context.arc(tip.x, tip.y, 26, 0, Math.PI * 2);
      context.fill();
    }
  };

  const loop = (now) => {
    frame = 0;
    draw(now);
    if (visible && !reduceMotion) frame = requestAnimationFrame(loop);
  };

  updateDots = () => {
    if (!reduceMotion) {
      const rect = dotsSection.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      // Starts as the section comes up the screen; finishes shortly before the stage unpins.
      const start = viewportHeight * 0.55;
      const travel = start + Math.max(rect.height - viewportHeight, 1) * 0.85;
      progress = clamp((start - rect.top) / travel, 0, 1);
      dotsSection.style.setProperty('--dots-progress', progress.toFixed(3));
    }
    if (reduceMotion) draw(0);
  };

  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch' || !visible) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    },
    { passive: true }
  );
  document.addEventListener('pointerleave', () => {
    pointer.x = -9999;
    pointer.y = -9999;
  });

  // Rebuilt when the screen size changes, or when the motto changes size (e.g. once its font loads).
  const rebuild = new ResizeObserver(() => {
    build();
    draw(performance.now());
  });
  rebuild.observe(canvas);
  rebuild.observe(copy);

  // Only animate while the section is on screen.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !frame && !reduceMotion) frame = requestAnimationFrame(loop);
  }).observe(dotsSection);
}

/* ---------- Motto glow (liquid light that follows the pointer) ---------- */

const taglineGlow = document.querySelector('.dots-motto');

if (taglineGlow && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // Positions are percentages of the text box. `near` follows the pointer closely and `far`
  // trails behind it; the gap between the two is what makes the light feel liquid.
  const near = { x: 30, y: 40 };
  const far = { x: 70, y: 60 };
  const target = { x: 50, y: 50 };
  let lastPointerMove = -Infinity;
  let glowFrame = 0;
  let glowVisible = false;

  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;
      const rect = taglineGlow.getBoundingClientRect();
      target.x = clamp(((event.clientX - rect.left) / rect.width) * 100, -40, 140);
      target.y = clamp(((event.clientY - rect.top) / rect.height) * 100, -150, 250);
      lastPointerMove = performance.now();
    },
    { passive: true }
  );

  const moveGlow = (now) => {
    glowFrame = 0;
    // With no recent pointer movement (and on touch screens) the light drifts by itself.
    if (now - lastPointerMove > 2500) {
      target.x = 50 + Math.sin(now / 1700) * 45;
      target.y = 50 + Math.cos(now / 2300) * 60;
    }
    near.x += (target.x - near.x) * 0.09;
    near.y += (target.y - near.y) * 0.09;
    far.x += (target.x - far.x) * 0.035;
    far.y += (target.y - far.y) * 0.035;
    taglineGlow.style.setProperty('--gx', `${near.x.toFixed(1)}%`);
    taglineGlow.style.setProperty('--gy', `${near.y.toFixed(1)}%`);
    taglineGlow.style.setProperty('--hx', `${far.x.toFixed(1)}%`);
    taglineGlow.style.setProperty('--hy', `${far.y.toFixed(1)}%`);
    if (glowVisible) glowFrame = requestAnimationFrame(moveGlow);
  };

  // Only animate while the words are on screen.
  new IntersectionObserver(([entry]) => {
    glowVisible = entry.isIntersecting;
    if (glowVisible && !glowFrame) glowFrame = requestAnimationFrame(moveGlow);
  }).observe(taglineGlow);
}

/* ---------- About banner (pinned picture that draws in while scrolling) ---------- */

const aboutBanner = document.querySelector('.about-banner');
let updateAboutBanner = () => {};

if (aboutBanner && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  aboutBanner.classList.add('is-animated');
  updateAboutBanner = () => {
    // Zero on narrow screens, where the banner is not pinned.
    const pinnedDistance = aboutBanner.offsetHeight - window.innerHeight;
    const progress = pinnedDistance > 0 ? clamp(window.scrollY / pinnedDistance, 0, 1) : 0;
    aboutBanner.style.setProperty('--banner-progress', progress.toFixed(3));
  };
}

const updateOnScroll = () => {
  updateDots();
  updateAboutBanner();
  updateVideoDarkness();
  updatePageProgress();
  updateScrollHighlights();
};

let uiFrameId = 0;
const scheduleUiUpdate = () => {
  if (uiFrameId) return;
  uiFrameId = requestAnimationFrame(() => {
    uiFrameId = 0;
    updateOnScroll();
  });
};

updateOnScroll();
window.addEventListener('scroll', scheduleUiUpdate, { passive: true });
window.addEventListener('resize', updateOnScroll);

if (scrollProgress) {
  let isProgressDragging = false;
  let progressRect = null;

  const scrollToProgress = (progress) => {
    const maxScrollable = Math.max(root.scrollHeight - window.innerHeight, 1);
    window.scrollTo({ top: progress * maxScrollable, behavior: 'auto' });
    root.style.setProperty('--page-progress', clamp(progress, 0, 1).toFixed(3));
  };

  const refreshProgressRect = () => {
    progressRect = scrollProgress.getBoundingClientRect();
  };

  const progressFromPointer = (clientY) => {
    if (!progressRect) refreshProgressRect();
    if (!progressRect) return 0;
    return clamp((clientY - progressRect.top) / progressRect.height, 0, 1);
  };

  scrollProgress.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    isProgressDragging = true;
    refreshProgressRect();
    scrollProgress.setPointerCapture(event.pointerId);
    scrollToProgress(progressFromPointer(event.clientY));
  });

  scrollProgress.addEventListener('pointermove', (event) => {
    if (!isProgressDragging) return;
    scrollToProgress(progressFromPointer(event.clientY));
  });

  const stopProgressDragging = (event) => {
    if (!isProgressDragging) return;
    isProgressDragging = false;
    if (scrollProgress.hasPointerCapture(event.pointerId)) {
      scrollProgress.releasePointerCapture(event.pointerId);
    }
  };

  scrollProgress.addEventListener('pointerup', stopProgressDragging);
  scrollProgress.addEventListener('pointercancel', stopProgressDragging);
  window.addEventListener('resize', refreshProgressRect);
}

/* ---------- Backdrop video playlist ---------- */

const videoStage = document.querySelector('.video-stage[data-playlist]');
const heroVideos = videoStage ? [...videoStage.querySelectorAll('.hero-video')] : [];
const playlist = videoStage ? JSON.parse(videoStage.dataset.playlist) : [];

if (heroVideos.length === 2 && playlist.length > 0) {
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

/* ---------- Work rotator (home page) ---------- */

document.querySelectorAll('[data-rotator]').forEach((rotator) => {
  const slides = [...rotator.querySelectorAll('.work-slide')];
  const tabs = [...rotator.querySelectorAll('.work-tab')];
  const bar = rotator.querySelector('.work-rotator-bar-fill');
  if (slides.length < 2) return;

  const INTERVAL = 6000;
  const autoplay = Boolean(bar) && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;

  const show = (index) => {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === current);
      slide.inert = i !== current;
    });
    tabs.forEach((tab, i) => {
      tab.classList.toggle('is-active', i === current);
      tab.setAttribute('aria-selected', String(i === current));
    });

    if (autoplay) {
      // This work's share of the bar, e.g. the 2nd of 4 works runs from 25% to 50%.
      bar.style.setProperty('--bar-from', String(current / slides.length));
      bar.style.setProperty('--bar-to', String((current + 1) / slides.length));
      // The flush in between makes the animation begin again for the new step.
      bar.classList.remove('is-running');
      void bar.offsetWidth;
      bar.classList.add('is-running');
    }
  };

  // The bar is the timer: when it has filled, move on to the next work.
  bar?.addEventListener('animationend', () => show(current + 1));

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => show(i));
  });

  // Hold the current work (and freeze the bar) while someone is pointing at it or tabbing through it.
  const pause = () => rotator.classList.add('is-paused');
  const resume = () => rotator.classList.remove('is-paused');
  rotator.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') pause();
  });
  rotator.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') resume();
  });
  rotator.addEventListener('focusin', pause);
  rotator.addEventListener('focusout', resume);

  rotator.style.setProperty('--rotator-interval', `${INTERVAL}ms`);
  show(0);
});

/* ---------- Topic modal (Dalton Tokyo page) ---------- */

const pointChips = [...document.querySelectorAll('.point-chip')];
const topicModal = document.querySelector('#topic-modal');

if (topicModal && pointChips.length) {
  const topicModalFrame = topicModal.querySelector('.topic-modal-frame');
  const topicModalTitle = topicModal.querySelector('#topic-modal-title');
  const topicModalDescription = topicModal.querySelector('#topic-modal-description');
  const topicModalImage = topicModal.querySelector('#topic-modal-image');
  const closeButton = topicModal.querySelector('.topic-modal-close');
  let lastTrigger = null;

  const openTopicModal = (chip) => {
    topicModalTitle.textContent = chip.dataset.title;
    topicModalDescription.textContent = chip.dataset.description;
    topicModalImage.style.backgroundImage = `url("${chip.dataset.image}")`;

    // Grow the modal out of the chip that was clicked.
    const rect = chip.getBoundingClientRect();
    const fromX = rect.left + rect.width / 2 - window.innerWidth / 2;
    const fromY = rect.top + rect.height / 2 - window.innerHeight / 2;
    const fromScale = clamp(rect.width / window.innerWidth, 0.18, 0.42);
    topicModalFrame.style.setProperty('--modal-from-x', `${fromX.toFixed(1)}px`);
    topicModalFrame.style.setProperty('--modal-from-y', `${fromY.toFixed(1)}px`);
    topicModalFrame.style.setProperty('--modal-from-scale', fromScale.toFixed(3));

    lastTrigger = chip;
    topicModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    requestAnimationFrame(() => {
      topicModal.classList.add('is-open');
      closeButton?.focus();
    });
    pointChips.forEach((other) => other.classList.toggle('is-active', other === chip));
  };

  const closeTopicModal = () => {
    if (!topicModal.classList.contains('is-open')) return;
    topicModal.classList.remove('is-open');
    topicModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    pointChips.forEach((chip) => chip.classList.remove('is-active'));
    lastTrigger?.focus();
  };

  pointChips.forEach((chip) => {
    chip.addEventListener('click', () => openTopicModal(chip));
  });

  topicModal.addEventListener('click', (event) => {
    if (event.target instanceof HTMLElement && event.target.dataset.modalClose === 'true') {
      closeTopicModal();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeTopicModal();
  });
}

/* ---------- Principal details (About page) ---------- */

// <dialog> handles Escape, keeping focus inside, and returning focus to the picture by itself.
document.querySelectorAll('[data-dialog]').forEach((trigger) => {
  const dialog = document.getElementById(trigger.dataset.dialog);
  if (!dialog) return;

  trigger.addEventListener('click', () => {
    dialog.showModal();
    document.body.classList.add('modal-open');
  });
  dialog.addEventListener('click', (event) => {
    // The dialog has no padding, so a click on the element itself is a click outside the box.
    if (event.target === dialog || event.target.closest('[data-dialog-close]')) dialog.close();
  });
  dialog.addEventListener('close', () => document.body.classList.remove('modal-open'));
});

/* ---------- Gallery lightbox ---------- */

const lightbox = document.querySelector('#lightbox');
const galleryItems = [...document.querySelectorAll('.gallery-item')];

if (lightbox && galleryItems.length) {
  const lightboxImage = lightbox.querySelector('img');
  let lastGalleryItem = null;

  const closeLightbox = () => {
    if (!lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    lastGalleryItem?.focus();
  };

  galleryItems.forEach((item) => {
    item.addEventListener('click', () => {
      lastGalleryItem = item;
      lightboxImage.src = item.dataset.full;
      lightboxImage.alt = item.querySelector('img')?.alt ?? '';
      lightbox.setAttribute('aria-hidden', 'false');
      lightbox.classList.add('is-open');
    });
  });

  lightbox.addEventListener('click', closeLightbox);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeLightbox();
  });
}
