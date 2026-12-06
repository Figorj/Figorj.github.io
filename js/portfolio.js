(() => {
  const hero = document.querySelector('.hero');
  const scenes = [...hero.querySelectorAll('[data-scene]')];
  const slides = [
    { theme: 'asteroid', title: 'Asteroid 1985 JA', field: 'Orbital mechanics', slug: 'asteroid-orbit' },
    { theme: 'sensor', title: 'Modeling image sensors', field: 'Generative AI', slug: 'sensor-modeling' },
    { theme: 'routes', title: 'Last-mile food delivery', field: 'Quantum computing', slug: 'last-mile-delivery' },
    { theme: 'attention', title: 'Reading code with attention', field: 'Machine learning', slug: 'vulnerability-detection' }
  ];
  let current = 0;
  function changeSlide(step) {
    current = (current + slides.length + step) % slides.length;
    const slide = slides[current];
    for (const scene of scenes) scene.hidden = scene.dataset.scene !== slide.theme;
    hero.dataset.theme = slide.theme;
    document.getElementById('feature-title').textContent = slide.title;
    document.getElementById('feature-field').textContent = slide.field;
    document.getElementById('feature-link').href = 'projects/' + slide.slug + '.html';
    const index = String(current + 1).padStart(2, '0');
    document.getElementById('counter').textContent = index + ' / 04';
    document.getElementById('scene-status').textContent = slide.title + ', project ' + (current + 1) + ' of ' + slides.length;
  }
  document.getElementById('previous').addEventListener('click', () => changeSlide(-1));
  document.getElementById('next').addEventListener('click', () => changeSlide(1));
  hero.querySelector('.viewer-controls').hidden = false;

  const sky = hero.querySelector('.scene-asteroid');
  const motion = window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  sky.addEventListener('pointermove', event => {
    if (!motion.matches) return;
    const bounds = sky.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    sky.style.setProperty('--shift-x', (x * 15) + 'px');
    sky.style.setProperty('--shift-y', (y * 10) + 'px');
    sky.style.setProperty('--angle', (x * 3) + 'deg');
  });
  sky.addEventListener('pointerleave', () => {
    for (const name of ['--shift-x', '--shift-y', '--angle']) sky.style.removeProperty(name);
  });

  const filters = document.querySelector('.filters');
  const cards = [...document.querySelectorAll('.project-card')];
  filters.addEventListener('click', event => {
    const selected = event.target.closest('button');
    if (!selected) return;
    for (const button of filters.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button === selected));
    }
    for (const card of cards) {
      card.hidden = selected.dataset.filter !== 'All' && card.dataset.type !== selected.dataset.filter;
    }
    const count = cards.filter(card => !card.hidden).length;
    document.getElementById('filter-status').textContent = count + (count === 1 ? ' project shown' : ' projects shown');
  });
  filters.hidden = false;
})();
