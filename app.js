'use strict';

const CHAPTERS = [
  { start: 0, title: 'Холодное открытие', note: 'Реальный стол, телефон и дедлайн' },
  { start: 40, title: 'Идея и первый промпт', note: 'Маленький честный скоуп' },
  { start: 105, title: 'Первый черновик', note: 'На большом экране красиво, на телефоне ломается' },
  { start: 190, title: 'Грязная середина', note: 'Консоль, доки, кофе и ручные правки' },
  { start: 270, title: 'Прорыв и реальность', note: 'Работает, но местами на скотче' },
  { start: 340, title: 'Обратная связь', note: 'Сорок минут тишины и «Норм»' },
  { start: 390, title: 'Честный финал', note: 'Черновики — ИИ, ответственность — человек' }
];

const COST_STEPS = [
  { label: 'Хостинг', amount: 0, note: 'бесплатный тариф' },
  { label: 'Домен', amount: 0, note: 'не покупал' },
  { label: 'Подписка на ИИ', amount: 0, note: 'уже оплачена, не в проекте' },
  { label: 'Инструменты', amount: 0, note: 'без платных сервисов' }
];

const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

let subtitlesBound = false;
let usingMaster = false;

function getVideo() {
  return document.getElementById('film');
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ESCAPE_MAP[character]);
}

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(total / 60);
  const remainingSeconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

function formatRub(amount) {
  return `${new Intl.NumberFormat('ru-RU').format(Number(amount) || 0)} ₽`;
}

function renderEvent(eventData, index) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'chapter-button';
  button.dataset.start = String(eventData.start);
  button.setAttribute('aria-label', `Глава ${index + 1}: ${eventData.title}`);
  button.innerHTML = `
    <span class="chapter-index">${String(index + 1).padStart(2, '0')}</span>
    <span>
      <span class="chapter-title">${escapeHTML(eventData.title)}</span>
      <span class="chapter-note">${escapeHTML(eventData.note)}</span>
    </span>
    <span class="chapter-time">${formatTime(eventData.start)}</span>
  `;
  button.addEventListener('click', () => seekTo(eventData.start));
  item.appendChild(button);
  return item;
}

function renderCostStep(step) {
  const row = document.createElement('div');
  row.className = 'cost-row';

  const text = document.createElement('div');
  text.className = 'cost-text';

  const label = document.createElement('span');
  label.className = 'cost-label';
  label.textContent = step.label;

  const note = document.createElement('small');
  note.className = 'cost-note';
  note.textContent = step.note;

  const amount = document.createElement('strong');
  amount.className = 'cost-amount';
  amount.textContent = formatRub(step.amount);

  text.append(label, note);
  row.append(text, amount);
  return row;
}

function renderCostTotal(total) {
  const totalElement = document.getElementById('cost-total');
  if (totalElement) {
    totalElement.textContent = formatRub(total);
  }
}

function seekTo(seconds) {
  const video = getVideo();
  if (!video) return;

  const safeTime = Math.max(0, Number(seconds) || 0);
  video.currentTime = safeTime;
  video.play().catch(() => {});
  updateActiveChapter(safeTime);
}

function updateActiveChapter(currentTime) {
  const buttons = document.querySelectorAll('.chapter-button');
  buttons.forEach((button, index) => {
    const chapter = CHAPTERS[index];
    if (!chapter) return;
    const nextChapter = CHAPTERS[index + 1];
    const active = currentTime >= chapter.start && (!nextChapter || currentTime < nextChapter.start);
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-current', active ? 'true' : 'false');
  });
}

function updateChapterAvailability() {
  const video = getVideo();
  if (!video) return;

  const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
  const buttons = document.querySelectorAll('.chapter-button');
  buttons.forEach((button, index) => {
    const chapter = CHAPTERS[index];
    if (!chapter) return;
    const unavailable = duration !== Infinity && chapter.start >= duration - 0.5;
    button.disabled = unavailable;
    button.title = unavailable ? 'Доступно в полном мастере' : '';
  });
}

function initChapters() {
  const list = document.getElementById('chapters');
  if (!list) return;
  CHAPTERS.forEach((chapter, index) => {
    list.appendChild(renderEvent(chapter, index));
  });
}

function initCostLedger() {
  const container = document.getElementById('cost-steps');
  if (!container) return;
  COST_STEPS.forEach((step) => {
    container.appendChild(renderCostStep(step));
  });
  const total = COST_STEPS.reduce((sum, step) => sum + step.amount, 0);
  renderCostTotal(total);
}

function initSubtitles() {
  if (subtitlesBound) return;

  const video = getVideo();
  const button = document.getElementById('subtitles-toggle');
  if (!video || !button) return;

  const track = Array.from(video.textTracks).find((item) => item.kind === 'subtitles');
  if (!track) return;

  track.mode = 'showing';
  button.textContent = 'Субтитры: вкл';
  button.setAttribute('aria-pressed', 'true');

  button.addEventListener('click', () => {
    const showing = track.mode === 'showing';
    track.mode = showing ? 'hidden' : 'showing';
    button.textContent = showing ? 'Субтитры: выкл' : 'Субтитры: вкл';
    button.setAttribute('aria-pressed', String(!showing));
  });

  subtitlesBound = true;
}

async function initVideo() {
  const video = getVideo();
  if (!video) return;

  const status = document.getElementById('player-status');

  video.addEventListener('timeupdate', () => {
    updateActiveChapter(video.currentTime);
  });

  video.addEventListener('seeked', () => {
    updateActiveChapter(video.currentTime);
  });

  video.addEventListener('loadedmetadata', () => {
    initSubtitles();
    updateActiveChapter(video.currentTime);
    updateChapterAvailability();
  });

  video.addEventListener('durationchange', () => {
    updateChapterAvailability();
  });

  video.addEventListener('error', () => {
    if (usingMaster) {
      usingMaster = false;
      video.src = video.dataset.demoSrc;
      if (status) {
        status.textContent = 'Мастер не воспроизвёлся. Показана демо-заглушка.';
        status.classList.remove('is-master');
      }
    }
  });

  try {
    const response = await fetch(video.dataset.masterSrc, { method: 'HEAD', cache: 'no-store' });
    if (response.ok) {
      usingMaster = true;
      video.src = video.dataset.masterSrc;
      if (status) {
        status.textContent = 'Полный мастер: video/master.mp4';
        status.classList.add('is-master');
      }
    } else {
      usingMaster = false;
      video.src = video.dataset.demoSrc;
      if (status) {
        status.textContent = 'Демо-заглушка. Полный мастер ещё не смонтирован.';
        status.classList.remove('is-master');
      }
    }
  } catch (error) {
    usingMaster = false;
    video.src = video.dataset.demoSrc;
    if (status) {
      status.textContent = 'Демо-заглушка. Мастер не найден или недоступен.';
      status.classList.remove('is-master');
    }
  }
}

function initKeyboard() {
  document.addEventListener('keydown', (keyboardEvent) => {
    const target = keyboardEvent.target;
    if (target instanceof HTMLElement && target.closest('button, a, input, textarea, select, [contenteditable="true"]')) {
      return;
    }

    const video = getVideo();
    if (!video) return;

    if (keyboardEvent.code === 'Space') {
      keyboardEvent.preventDefault();
      if (video.paused) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }

    if (keyboardEvent.code === 'ArrowRight') {
      keyboardEvent.preventDefault();
      seekTo(video.currentTime + 10);
    }

    if (keyboardEvent.code === 'ArrowLeft') {
      keyboardEvent.preventDefault();
      seekTo(video.currentTime - 10);
    }
  });
}

function init() {
  initChapters();
  initCostLedger();
  initVideo();
  initSubtitles();
  initKeyboard();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
