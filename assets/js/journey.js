const menu = document.querySelector('.chapter-menu');
menu.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => {
  menu.open = false;
  const section = document.getElementById(link.hash.slice(1));
  section.tabIndex = -1;
  section.focus({preventScroll: true});
}));
menu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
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
