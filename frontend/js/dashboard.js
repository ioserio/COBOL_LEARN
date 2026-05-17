// dashboard.js – carga niveles, progreso del usuario y muestra el panel principal

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  const user = getUser();
  if (user) {
    document.getElementById('user-name').textContent = user.username;
  }

  document.getElementById('btn-logout').addEventListener('click', logout);

  try {
    const progress = await apiGet('/progress');
    const levels = await apiGet('/levels');

    renderUserStats(progress);
    renderLevels(levels, progress);
  } catch (err) {
    showError(err.message);
  }
});

function renderUserStats(progress) {
  const { user, stats, next_level } = progress;

  document.getElementById('user-name').textContent = user.username;
  document.getElementById('stat-points').textContent = user.points;
  document.getElementById('stat-lessons').textContent =
    `${stats.completed_lessons}/${stats.total_lessons}`;
  document.getElementById('stat-accuracy').textContent =
    `${stats.accuracy}%`;

  const levelNames = ['', 'Principiante', 'Básico', 'Intermedio', 'Avanzado', 'Experto'];
  document.getElementById('current-level-name').textContent =
    levelNames[user.current_level] || 'Principiante';

  if (next_level) {
    document.getElementById('next-level-info').textContent =
      `Faltan ${next_level.points_needed} pts para ${next_level.name}`;

    const levelPts = [0, 0, 80, 220, 400, 600];
    const nextRequired = user.points + next_level.points_needed;
    const prevRequired = levelPts[user.current_level] || 0;
    const range = nextRequired - prevRequired;
    const earned = user.points - prevRequired;
    const pct = Math.min(100, Math.round((earned / range) * 100));
    document.getElementById('level-bar').style.width = `${pct}%`;
  } else {
    document.getElementById('next-level-info').textContent = '🏆 ¡Nivel máximo alcanzado!';
    document.getElementById('level-bar').style.width = '100%';
  }
}

function renderLevels(levels, progress) {
  const container = document.getElementById('levels-container');
  container.innerHTML = '';

  levels.forEach(lvl => {
    const lvlProg = progress.level_progress.find(lp => lp.level_id === lvl.id);
    const pct = lvlProg && lvlProg.total > 0
      ? Math.round((lvlProg.completed / lvlProg.total) * 100)
      : 0;

    const card = document.createElement('div');
    card.className = `level-card ${lvl.unlocked ? 'unlocked' : 'locked'}`;
    card.innerHTML = `
      <div class="level-card-header" style="background:${lvl.badge_color}22; border-color:${lvl.badge_color}44">
        <div class="level-badge" style="background:${lvl.badge_color}">
          <span class="level-num">${lvl.id}</span>
        </div>
        <div class="level-info">
          <h3>${lvl.name}</h3>
          <p>${lvl.description}</p>
        </div>
        ${lvl.unlocked ? '' : `<div class="lock-icon">🔒 ${lvl.required_points} pts</div>`}
      </div>
      ${lvl.unlocked ? `
        <div class="level-progress">
          <div class="level-prog-bar">
            <div class="level-prog-fill" style="width:${pct}%;background:${lvl.badge_color}"></div>
          </div>
          <span class="level-prog-text">${lvlProg ? lvlProg.completed : 0}/${lvlProg ? lvlProg.total : 0} lecciones</span>
        </div>
        <button class="btn-level" data-level="${lvl.id}" style="border-color:${lvl.badge_color};color:${lvl.badge_color}">
          ${pct === 100 ? '✅ Completado' : pct > 0 ? '▶ Continuar' : '▶ Comenzar'}
        </button>
      ` : `<p class="locked-msg">Necesitas ${lvl.required_points} puntos para desbloquear</p>`}
    `;
    container.appendChild(card);
  });

  document.querySelectorAll('.btn-level').forEach(btn => {
    btn.addEventListener('click', () => {
      const levelId = btn.dataset.level;
      loadLevelLessons(levelId);
    });
  });
}

async function loadLevelLessons(levelId) {
  try {
    const lessons = await apiGet(`/levels/${levelId}/lessons`);
    showLessonsModal(lessons, levelId);
  } catch (err) {
    showError(err.message);
  }
}

function showLessonsModal(lessons, levelId) {
  let modal = document.getElementById('lessons-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'lessons-modal';
    modal.className = 'modal-overlay';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h2>Lecciones del Nivel ${levelId}</h2>
        <button id="close-modal" class="btn-close">✕</button>
      </div>
      <div class="modal-body">
        ${lessons.map(l => `
          <div class="lesson-item ${l.completed ? 'completed' : ''}">
            <div class="lesson-status">${l.completed ? '✅' : '⭕'}</div>
            <div class="lesson-details">
              <h4>${l.lesson_order}. ${l.title}</h4>
              <span class="lesson-pts">+${l.points_reward} pts</span>
            </div>
            <div class="lesson-actions">
              <a href="/lesson.html?id=${l.id}" class="btn-lesson">📖 Leer</a>
              <a href="/exercise.html?id=${l.id}" class="btn-exercise">✏️ Ejercicios</a>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  modal.style.display = 'flex';
  document.getElementById('close-modal').addEventListener('click', () => {
    modal.style.display = 'none';
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  });
}

function showError(msg) {
  const el = document.getElementById('error-global');
  if (el) { el.textContent = msg; el.style.display = 'block'; }
}
