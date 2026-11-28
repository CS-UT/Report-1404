const siteHeader = document.querySelector('.site-header');
let headerFrameRequested = false;

const updateHeaderVisibility = () => {
  const shouldShow = window.scrollY > 120;
  siteHeader.classList.toggle('is-visible', shouldShow);
  siteHeader.setAttribute('aria-hidden', String(!shouldShow));
  siteHeader.inert = !shouldShow;
  headerFrameRequested = false;
};

updateHeaderVisibility();
window.addEventListener('scroll', () => {
  if (!headerFrameRequested) {
    window.requestAnimationFrame(updateHeaderVisibility);
    headerFrameRequested = true;
  }
}, { passive: true });

const revealItems = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const faNumber = new Intl.NumberFormat('fa-IR');
const carouselDelay = 6500;

const activitiesSection = document.querySelector('.activities');
const timelineTraveler = document.querySelector('.timeline-traveler');

if (activitiesSection && timelineTraveler && !prefersReducedMotion) {
  const pathData = 'M600 0C820 75 1120 240 930 390C740 540 195 450 220 680C245 900 1080 760 980 1030C900 1245 255 1135 310 1380C340 1505 380 1525 600 1600';
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const samplerSvg = document.createElementNS(svgNamespace, 'svg');
  const samplerPath = document.createElementNS(svgNamespace, 'path');
  samplerSvg.setAttribute('width', '0');
  samplerSvg.setAttribute('height', '0');
  samplerSvg.setAttribute('aria-hidden', 'true');
  samplerSvg.style.position = 'absolute';
  samplerSvg.style.overflow = 'hidden';
  samplerPath.setAttribute('d', pathData);
  samplerSvg.append(samplerPath);
  activitiesSection.append(samplerSvg);

  const pathLength = samplerPath.getTotalLength();
  const timelineTimeConstant = 45;
  const maxTimelineSpeed = 16;
  let timelineFrame = 0;
  let timelineTargetY = 0;
  let timelineCurrentY = null;
  let timelineLastTime = 0;
  let timelineGeometry = null;
  let timelineIsActive = false;

  const getPointAtY = (targetY) => {
    let start = 0;
    let end = pathLength;

    for (let index = 0; index < 18; index += 1) {
      const middle = (start + end) / 2;
      if (samplerPath.getPointAtLength(middle).y < targetY) start = middle;
      else end = middle;
    }

    const length = (start + end) / 2;
    const point = samplerPath.getPointAtLength(length);
    const before = samplerPath.getPointAtLength(Math.max(0, length - 2));
    const after = samplerPath.getPointAtLength(Math.min(pathLength, length + 2));

    return {
      point,
      angle: Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI,
    };
  };

  const measureTimeline = () => {
    const sectionRect = activitiesSection.getBoundingClientRect();
    const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const trackStart = rootFontSize * 10;
    const trackWidth = Math.min(1200, activitiesSection.clientWidth);
    const segmentHeight = trackWidth * 1600 / 1200;
    const sectionTop = window.scrollY + sectionRect.top;
    const markerY = window.scrollY + window.innerHeight * .56 - sectionTop;
    const trackEnd = activitiesSection.offsetHeight - 32;

    return { markerY, trackStart, trackWidth, segmentHeight, trackEnd };
  };

  const placeTimelineTraveler = (markerY) => {
    const { trackStart, trackWidth, segmentHeight, trackEnd } = timelineGeometry;
    const visibleY = Math.max(trackStart, Math.min(trackEnd, markerY));
    const localY = (visibleY - trackStart) % segmentHeight;
    const svgY = localY / segmentHeight * 1600;
    const { point, angle } = getPointAtY(svgY);
    const trackOffset = (activitiesSection.clientWidth - trackWidth) / 2;
    const markerX = trackOffset + point.x / 1200 * trackWidth;

    timelineTraveler.style.top = `${visibleY}px`;
    timelineTraveler.style.left = `${markerX}px`;
    timelineTraveler.style.setProperty('--timeline-angle', `${angle}deg`);
  };

  const animateTimelineTraveler = (timestamp) => {
    const elapsed = timelineLastTime ? Math.min(34, timestamp - timelineLastTime) : 16;
    timelineLastTime = timestamp;

    const distance = timelineTargetY - timelineCurrentY;
    const easedStep = distance * (1 - Math.exp(-elapsed / timelineTimeConstant));
    const speedLimit = maxTimelineSpeed * elapsed;
    const step = Math.max(-speedLimit, Math.min(speedLimit, easedStep));
    timelineCurrentY += step;

    if (timelineIsActive) placeTimelineTraveler(timelineCurrentY);

    if (Math.abs(distance) > .35) {
      timelineFrame = window.requestAnimationFrame(animateTimelineTraveler);
    } else {
      timelineCurrentY = timelineTargetY;
      if (timelineIsActive) placeTimelineTraveler(timelineCurrentY);
      timelineFrame = 0;
      timelineLastTime = 0;
    }
  };

  const updateTimelineTarget = ({ snap = false } = {}) => {
    timelineGeometry = measureTimeline();
    timelineTargetY = timelineGeometry.markerY;
    timelineIsActive = timelineTargetY >= timelineGeometry.trackStart && timelineTargetY <= timelineGeometry.trackEnd;
    timelineTraveler.classList.toggle('is-active', timelineIsActive);

    if (timelineCurrentY === null || snap) {
      timelineCurrentY = timelineTargetY;
      if (timelineIsActive) placeTimelineTraveler(timelineCurrentY);
    }

    if (!timelineFrame) timelineFrame = window.requestAnimationFrame(animateTimelineTraveler);
  };

  updateTimelineTarget({ snap: true });
  window.addEventListener('scroll', updateTimelineTarget, { passive: true });
  window.addEventListener('resize', () => updateTimelineTarget({ snap: true }));
}

document.querySelectorAll('[data-carousel]').forEach((carousel) => {
  const slides = Array.from(carousel.querySelectorAll('.carousel__slide'));
  const previousButton = carousel.querySelector('[data-carousel-prev]');
  const nextButton = carousel.querySelector('[data-carousel-next]');
  const currentLabel = carousel.querySelector('[data-carousel-current]');
  let currentIndex = 0;
  let timer;
  let isInView = !('IntersectionObserver' in window);
  let isHovered = false;
  let hasFocus = false;

  const showSlide = (nextIndex) => {
    slides[currentIndex].classList.remove('is-active');
    slides[currentIndex].setAttribute('aria-hidden', 'true');
    currentIndex = (nextIndex + slides.length) % slides.length;
    slides[currentIndex].classList.add('is-active');
    slides[currentIndex].setAttribute('aria-hidden', 'false');
    currentLabel.textContent = faNumber.format(currentIndex + 1);
  };

  const stopAutoPlay = () => {
    window.clearInterval(timer);
    timer = undefined;
    carousel.classList.remove('is-playing');
  };

  const startAutoPlay = () => {
    stopAutoPlay();
    if (!prefersReducedMotion && slides.length > 1 && isInView && !isHovered && !hasFocus && !document.hidden) {
      carousel.classList.add('is-playing');
      timer = window.setInterval(() => showSlide(currentIndex + 1), carouselDelay);
    }
  };

  previousButton.addEventListener('click', () => {
    showSlide(currentIndex - 1);
    startAutoPlay();
  });

  nextButton.addEventListener('click', () => {
    showSlide(currentIndex + 1);
    startAutoPlay();
  });

  carousel.addEventListener('mouseenter', () => {
    isHovered = true;
    stopAutoPlay();
  });
  carousel.addEventListener('mouseleave', () => {
    isHovered = false;
    startAutoPlay();
  });
  carousel.addEventListener('focusin', () => {
    hasFocus = true;
    stopAutoPlay();
  });
  carousel.addEventListener('focusout', () => {
    window.requestAnimationFrame(() => {
      hasFocus = carousel.contains(document.activeElement);
      if (!hasFocus) startAutoPlay();
    });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAutoPlay();
    else startAutoPlay();
  });

  if ('IntersectionObserver' in window) {
    const visibilityObserver = new IntersectionObserver((entries) => {
      isInView = entries[0].isIntersecting;
      if (isInView) startAutoPlay();
      else stopAutoPlay();
    }, { threshold: .35 });
    visibilityObserver.observe(carousel);
  } else {
    startAutoPlay();
  }
});
