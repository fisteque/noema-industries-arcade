'use strict';

const controls = document.querySelector('.filters');
const filters = [...controls.querySelectorAll('button')];
const games = [...document.querySelectorAll('.tile')];
const random = document.getElementById('random-game');
const versions = document.querySelectorAll('.versions');
const count = document.getElementById('game-count');
const status = document.getElementById('selection-status');

function filterBy(button) {
  const author = button.dataset.filter;
  filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  games.forEach(card => { card.hidden = author !== 'all' && card.dataset.author !== author; });
  count.textContent = games.filter(card => !card.hidden).length;
  status.textContent = button.textContent + ' · počet her ' + count.textContent;
  random.title = author === 'all' ? 'Vybrat ze všech vydaných her' : 'Náhodná hra · ' + button.textContent;
}

function readSelection() {
  // Support the original #noema etc. links and retain the selection after Back.
  const button = filters.find(b => b.dataset.filter === location.hash.slice(1));
  filterBy(button || filters.find(b => b.dataset.filter === history.state?.author) || filters[0]);
  if (button) document.getElementById('games').scrollIntoView();
}
for (const button of filters) {
  button.addEventListener('click', () => {
    const author = button.dataset.filter;
    filterBy(button);
    history.replaceState({author}, '', author === 'all' ? '#games' : '#' + author);
  });
}
controls.hidden = false;
random.hidden = false;
random.addEventListener('click', () => {
  const pool = games.filter(card => !card.hidden);
  if (pool.length) location.assign(pool[Math.floor(Math.random() * pool.length)].querySelector('.game-card').href);
});
readSelection();
window.addEventListener('hashchange', () => {
  if (filters.some(b => b.dataset.filter === location.hash.slice(1))) readSelection();
});

function closeMenus(except) {
  versions.forEach(item => { if (item !== except) item.open = false; });
}
document.addEventListener('click', e => closeMenus(e.target.closest('.versions')));
document.addEventListener('focusin', e => closeMenus(e.target.closest('.versions')));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelector('.versions[open] summary')?.focus();
    closeMenus();
  }
});
window.addEventListener('pagehide', () => closeMenus());
