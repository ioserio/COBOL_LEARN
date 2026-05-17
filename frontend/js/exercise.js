// exercise.js – lógica del quiz de ejercicios

let exercises = [];
let currentIndex = 0;
let score = 0;
let lessonId = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  const params = new URLSearchParams(window.location.search);
  lessonId = params.get('id');
  if (!lessonId) { window.location.href = '/dashboard.html'; return; }

  document.getElementById('btn-logout').addEventListener('click', logout);
  document.getElementById('btn-back').addEventListener('click', () =>
    window.location.href = `/lesson.html?id=${lessonId}`
  );
  document.getElementById('btn-next').addEventListener('click', nextExercise);
  document.getElementById('btn-finish').addEventListener('click', finishExercises);
  document.getElementById('btn-restart').addEventListener('click', () => location.reload());
  document.getElementById('btn-dashboard').addEventListener('click', () =>
    window.location.href = '/dashboard.html'
  );

  try {
    exercises = await apiGet(`/exercises/lesson/${lessonId}`);
    if (!exercises || exercises.length === 0) {
      document.getElementById('exercise-container').innerHTML =
        '<div class="info-box">No hay ejercicios disponibles para esta lección.</div>';
      return;
    }
    renderExercise(currentIndex);
  } catch (err) {
    document.getElementById('exercise-container').innerHTML =
      `<div class="error-box">❌ ${err.message}</div>`;
  }
});

function renderExercise(idx) {
  const ex = exercises[idx];
  const total = exercises.length;

  document.getElementById('exercise-num').textContent = `Pregunta ${idx + 1} de ${total}`;
  document.getElementById('progress-bar').style.width = `${((idx) / total) * 100}%`;
  document.getElementById('question-text').textContent = ex.question;

  const optionsEl = document.getElementById('options-container');
  optionsEl.innerHTML = '';

  document.getElementById('feedback-box').style.display = 'none';
  document.getElementById('btn-next').style.display = 'none';
  document.getElementById('btn-finish').style.display = 'none';

  if (ex.already_answered) {
    // Show result directly if already answered
    ex.options.forEach(opt => {
      const btn = createOptionBtn(opt);
      if (opt === ex.correct_answer || (ex.was_correct && opt === ex.correct_answer)) {
        btn.classList.add('correct');
      }
      btn.disabled = true;
      optionsEl.appendChild(btn);
    });
    showNavButton(idx, total);
    return;
  }

  ex.options.forEach(opt => {
    const btn = createOptionBtn(opt);
    btn.addEventListener('click', () => selectAnswer(opt, idx));
    optionsEl.appendChild(btn);
  });
}

function createOptionBtn(text) {
  const btn = document.createElement('button');
  btn.className = 'option-btn';
  btn.textContent = text;
  return btn;
}

async function selectAnswer(answer, idx) {
  const ex = exercises[idx];
  const buttons = document.querySelectorAll('.option-btn');
  buttons.forEach(b => b.disabled = true);

  try {
    const result = await apiPost(`/exercises/${ex.id}/answer`, { answer });

    buttons.forEach(btn => {
      if (btn.textContent === result.correct_answer) btn.classList.add('correct');
      else if (btn.textContent === answer && !result.is_correct) btn.classList.add('incorrect');
    });

    const feedbackEl = document.getElementById('feedback-box');
    feedbackEl.style.display = 'block';
    feedbackEl.className = `feedback-box ${result.is_correct ? 'correct' : 'incorrect'}`;
    document.getElementById('feedback-icon').textContent = result.is_correct ? '✅' : '❌';
    document.getElementById('feedback-title').textContent = result.is_correct ? '¡Correcto!' : 'Incorrecto';
    document.getElementById('feedback-explanation').textContent = result.explanation;
    if (result.points_earned > 0) {
      document.getElementById('feedback-points').textContent = `+${result.points_earned} puntos`;
      document.getElementById('feedback-points').style.display = 'inline-block';
    } else {
      document.getElementById('feedback-points').style.display = 'none';
    }

    if (result.is_correct) score++;

    // Update stored user points
    if (result.total_points !== undefined) {
      const user = getUser();
      if (user) {
        user.points = result.total_points;
        user.current_level = result.current_level;
        localStorage.setItem('cobol_user', JSON.stringify(user));
      }
    }

    showNavButton(idx, exercises.length);
  } catch (err) {
    document.getElementById('feedback-box').style.display = 'block';
    document.getElementById('feedback-box').className = 'feedback-box incorrect';
    document.getElementById('feedback-title').textContent = 'Error';
    document.getElementById('feedback-explanation').textContent = err.message;
  }
}

function showNavButton(idx, total) {
  if (idx + 1 < total) {
    document.getElementById('btn-next').style.display = 'inline-flex';
  } else {
    document.getElementById('btn-finish').style.display = 'inline-flex';
  }
}

function nextExercise() {
  currentIndex++;
  renderExercise(currentIndex);
}

function finishExercises() {
  const total = exercises.length;
  const pct = Math.round((score / total) * 100);

  document.getElementById('exercise-panel').style.display = 'none';
  const resultPanel = document.getElementById('result-panel');
  resultPanel.style.display = 'block';

  document.getElementById('result-score').textContent = `${score}/${total}`;
  document.getElementById('result-pct').textContent = `${pct}%`;

  const msg = document.getElementById('result-msg');
  if (pct === 100) msg.textContent = '¡Perfecto! Dominaste esta lección 🏆';
  else if (pct >= 70) msg.textContent = '¡Muy bien! Sigue practicando 💪';
  else msg.textContent = 'Repasa la lección y vuelve a intentarlo 📖';

  const circle = document.getElementById('score-circle');
  const color = pct === 100 ? '#22c55e' : pct >= 70 ? '#f59e0b' : '#ef4444';
  circle.style.setProperty('--score-color', color);
  circle.style.background = `conic-gradient(${color} ${pct * 3.6}deg, #1e293b ${pct * 3.6}deg)`;
}
