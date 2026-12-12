const menu = document.querySelector('.chapter-menu');
const menuSummary = menu.querySelector('summary');
const menuLabel = menuSummary.querySelector('.chapter-menu-label');
const currentStop = menuSummary.querySelector('.current-stop');
const stopName = currentStop.querySelector('.current-stop-name');
const stopPosition = currentStop.querySelector('.current-stop-position');
const menuEntries = [...menu.querySelectorAll('nav a')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));
const stops = menuEntries.filter(({section}) => section.classList.contains('chapter'));
let currentEntry;
let currentLanguage;

for (const {link, section} of menuEntries) {
  link.addEventListener('click', () => {
    menu.open = false;
    section.tabIndex = -1;
    section.focus({preventScroll: true});
  });
}
menu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menuSummary.focus();
  }
});

function updateCurrentStop() {
  const root = document.documentElement;
  const language = root.lang;
  const readingLine = menuSummary.offsetHeight + 32;
  const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
  const nextEntry = atEnd
    ? menuEntries.at(-1)
    : menuEntries.findLast(({section}) => section.getBoundingClientRect().top <= readingLine);
  if (nextEntry === currentEntry && language === currentLanguage) return;

  if (nextEntry !== currentEntry) {
    currentEntry?.link.removeAttribute('aria-current');
    nextEntry?.link.setAttribute('aria-current', 'location');
    currentEntry = nextEntry;
  }
  currentLanguage = language;

  const index = stops.indexOf(currentEntry);
  currentStop.hidden = index === -1;
  menuLabel.hidden = index !== -1;
  if (index === -1) {
    menuSummary.removeAttribute('aria-label');
    return;
  }

  const english = language === 'en';
  const name = currentEntry.section.querySelector('h2').firstChild.textContent.trim();
  const position = english
    ? 'Stop ' + (index + 1) + ' of ' + stops.length
    : '第 ' + (index + 1) + '／' + stops.length + ' 站';
  stopName.textContent = name;
  stopPosition.textContent = '· ' + position;
  menuSummary.setAttribute('aria-label', menuLabel.textContent + ', ' + name + ', ' + position);
}

window.addEventListener('scroll', updateCurrentStop, {passive: true});
window.addEventListener('resize', updateCurrentStop);
window.addEventListener('pageshow', updateCurrentStop);
new MutationObserver(updateCurrentStop).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['lang'],
});

document.querySelectorAll('.map-frame').forEach(frame => {
  const viewport = frame.querySelector('.map-viewport');
  if (!viewport) return;
  const image = viewport.querySelector('img');
  const controls = frame.querySelector('.map-controls');
  const zoomIn = controls.querySelector('[data-map-action="in"]');
  const zoomOut = controls.querySelector('[data-map-action="out"]');
  const reset = controls.querySelector('[data-map-action="reset"]');
  let scale = 1;
  let x = 0;
  let y = 0;
  let drag = null;

  function render() {
    x = Math.min(0, Math.max(x, viewport.clientWidth * (1 - scale)));
    y = Math.min(0, Math.max(y, viewport.clientHeight * (1 - scale)));
    image.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
    viewport.classList.toggle('is-zoomed', scale > 1);
    zoomIn.disabled = scale === 3;
    zoomOut.disabled = reset.disabled = scale === 1;
  }

  function zoom(next) {
    const target = Math.min(3, Math.max(1, next));
    const ratio = target / scale;
    x = viewport.clientWidth / 2 * (1 - ratio) + x * ratio;
    y = viewport.clientHeight / 2 * (1 - ratio) + y * ratio;
    scale = target;
    render();
  }

  zoomIn.addEventListener('click', () => zoom(scale + 0.5));
  zoomOut.addEventListener('click', () => zoom(scale - 0.5));
  reset.addEventListener('click', () => zoom(1));
  viewport.addEventListener('keydown', event => {
    const directions = {ArrowLeft: [48, 0], ArrowRight: [-48, 0], ArrowUp: [0, 48], ArrowDown: [0, -48]};
    if (event.key === '+' || event.key === '=') zoom(scale + 0.5);
    else if (event.key === '-') zoom(scale - 0.5);
    else if (event.key === 'Escape') zoom(1);
    else if (scale > 1 && Object.hasOwn(directions, event.key)) {
      const [dx, dy] = directions[event.key];
      x += dx;
      y += dy;
      render();
    } else return;
    event.preventDefault();
  });

  viewport.addEventListener('pointerdown', event => {
    if (scale === 1 || !event.isPrimary || event.button !== 0) return;
    drag = {id: event.pointerId, startX: event.clientX - x, startY: event.clientY - y};
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
  });
  viewport.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    x = event.clientX - drag.startX;
    y = event.clientY - drag.startY;
    render();
  });
  viewport.addEventListener('lostpointercapture', () => {
    drag = null;
    viewport.classList.remove('is-dragging');
  });
  new ResizeObserver(render).observe(viewport);
  controls.hidden = false;
  render();
});
document.querySelectorAll('.live-map').forEach(details => {
  details.addEventListener('toggle', () => {
    const map = details.querySelector('iframe');
    if (details.open && !map.hasAttribute('src')) map.src = map.dataset.mapSrc;
  });
});

function addScrollAnimations() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches || !window.IntersectionObserver || !Element.prototype.animate) return;

  const targets = document.querySelectorAll('.chapter-copy > small, .chapter-photos figure');
  const pending = new Set([...targets].filter(element => element.getBoundingClientRect().top >= window.innerHeight));
  const running = new Set();
  const fade = [{opacity: 0}, {opacity: 1}];
  const rise = [
    {opacity: 0, transform: 'translateY(10px)'},
    {opacity: 1, transform: 'translateY(0)'},
  ];

  const observer = new IntersectionObserver(entries => {
    if (reducedMotion.matches) return;

    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting || !pending.has(target)) continue;

      const isDate = target.matches('small');
      const top = target.getBoundingClientRect().top;
      // Match visual rows because photos regroup into different rows on phones.
      const group = isDate ? [target] : [...target.closest('.chapter-photos').querySelectorAll('figure')]
        .filter(photo => pending.has(photo) && Math.abs(photo.getBoundingClientRect().top - top) < 1);

      for (const element of group) {
        pending.delete(element);
        observer.unobserve(element);
      }
      if (group.some(element => element.matches(':focus-within'))) continue;

      const elements = isDate ? [target, target.nextElementSibling] : group;
      for (const element of elements) {
        const animation = element.animate(isDate ? rise : fade, {
          duration: isDate ? 250 : 300,
          easing: 'ease-out',
        });
        running.add(animation);
        animation.addEventListener('finish', () => running.delete(animation), {once: true});
      }
    }
  }, {rootMargin: '0px 0px 12px 0px'});

  for (const element of pending) {
    observer.observe(element);
  }
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    observer.disconnect();
    for (const animation of running) animation.cancel();
    running.clear();
  });
}

window.addEventListener('pageshow', addScrollAnimations, {once: true});
