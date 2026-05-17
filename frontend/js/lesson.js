// lesson.js – muestra el contenido de una lección

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  const params = new URLSearchParams(window.location.search);
  const lessonId = params.get('id');
  if (!lessonId) { window.location.href = '/dashboard.html'; return; }

  document.getElementById('btn-logout').addEventListener('click', logout);
  document.getElementById('btn-back').addEventListener('click', () => history.back());

  try {
    const lesson = await apiGet(`/lessons/${lessonId}`);
    renderLesson(lesson);
  } catch (err) {
    document.getElementById('lesson-content').innerHTML =
      `<div class="error-box">❌ ${err.message}</div>`;
  }
});

function renderLesson(lesson) {
  document.getElementById('lesson-title').textContent = lesson.title;
  document.getElementById('lesson-content').innerHTML = lesson.content;
  document.getElementById('lesson-points').textContent = `+${lesson.points_reward} pts`;

  const completedBadge = document.getElementById('completed-badge');
  if (lesson.completed) {
    completedBadge.style.display = 'inline-flex';
  }

  const btnExercises = document.getElementById('btn-exercises');
  btnExercises.href = `/exercise.html?id=${lesson.id}`;

  const btnComplete = document.getElementById('btn-complete');
  if (lesson.completed) {
    btnComplete.textContent = '✅ Lección Completada';
    btnComplete.disabled = true;
    btnComplete.classList.add('completed');
  } else {
    btnComplete.addEventListener('click', async () => {
      try {
        const result = await apiPost(`/progress/lesson/${lesson.id}/complete`, {});
        btnComplete.textContent = '✅ ¡Completada!';
        btnComplete.disabled = true;
        btnComplete.classList.add('completed');
        completedBadge.style.display = 'inline-flex';

        showToast(`+${result.points_earned} puntos ganados 🎉`, 'success');

        // Update stored user
        const user = getUser();
        if (user) {
          user.points = result.total_points;
          user.current_level = result.current_level;
          localStorage.setItem('cobol_user', JSON.stringify(user));
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
}

function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  setTimeout(() => toast.classList.remove('show'), 3500);
}
