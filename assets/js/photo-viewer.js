const viewer = document.querySelector('.photo-viewer');
let photoTrigger;

document.querySelectorAll('.photo-open').forEach(button => {
  button.addEventListener('click', () => {
    photoTrigger = button;
    const image = button.querySelector('img');
    const preview = viewer.querySelector('img');
    preview.src = image.src;
    preview.alt = image.alt;
    viewer.querySelector('p').textContent = button.closest('figure').querySelector('figcaption').textContent;
    viewer.showModal();
    document.body.classList.add('photo-expanded');
  });
});

viewer.querySelector('.photo-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => {
  document.body.classList.remove('photo-expanded');
  photoTrigger?.focus({preventScroll: true});
});
