const viewer = document.querySelector('.photo-viewer');
const preview = viewer.querySelector('img');
const caption = viewer.querySelector('p');
const counter = viewer.querySelector('.photo-count');
const photos = [...document.querySelectorAll('.photo-open')];
let currentPhoto = 0;
let photoTrigger;
let touchStart;

function showPhoto(index) {
  currentPhoto = (index + photos.length) % photos.length;
  const button = photos[currentPhoto];
  const image = button.querySelector('img');
  preview.src = image.src;
  preview.alt = image.alt;
  caption.textContent = button.closest('figure').querySelector('figcaption').textContent;
  counter.textContent = (currentPhoto + 1) + ' / ' + photos.length;
}

photos.forEach((button, index) => {
  button.addEventListener('click', () => {
    photoTrigger = button;
    showPhoto(index);
    viewer.showModal();
    document.body.classList.add('photo-expanded');
  });
});

preview.addEventListener('load', () => {
  if (viewer.open && preview.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    preview.animate([{opacity: .65}, {opacity: 1}], {duration: 160, easing: 'ease-out'});
  }
});

viewer.querySelector('.photo-previous').addEventListener('click', () => showPhoto(currentPhoto - 1));
viewer.querySelector('.photo-next').addEventListener('click', () => showPhoto(currentPhoto + 1));
viewer.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showPhoto(currentPhoto + (event.key === 'ArrowLeft' ? -1 : 1));
});

const stage = viewer.querySelector('.photo-stage');
stage.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, {passive: true});
stage.addEventListener('touchcancel', () => { touchStart = null; });
stage.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
    showPhoto(currentPhoto + (dx < 0 ? 1 : -1));
  }
}, {passive: true});

viewer.querySelector('.photo-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => {
  touchStart = null;
  document.body.classList.remove('photo-expanded');
  photoTrigger?.focus({preventScroll: true});
});
