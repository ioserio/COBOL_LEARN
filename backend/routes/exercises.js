const router = require('express').Router();
const { getDb } = require('../db/database');
const authMiddleware = require('../middleware/authMiddleware');

// GET /api/exercises/lesson/:lessonId  → ejercicios de una lección (sin revelar respuesta)
router.get('/lesson/:lessonId', authMiddleware, (req, res) => {
  const db = getDb();
  const lessonId = parseInt(req.params.lessonId, 10);

  const lesson = db.prepare('SELECT level_id FROM lessons WHERE id = ?').get(lessonId);
  if (!lesson) return res.status(404).json({ error: 'Lección no encontrada' });

  const level = db.prepare('SELECT required_points FROM levels WHERE id = ?').get(lesson.level_id);
  const user = db.prepare('SELECT points FROM users WHERE id = ?').get(req.user.id);
  if (user.points < level.required_points) {
    return res.status(403).json({ error: 'Nivel bloqueado' });
  }

  const exercises = db.prepare(
    `SELECT id, lesson_id, question, type, options, exercise_order, points_reward
     FROM exercises WHERE lesson_id = ? ORDER BY exercise_order`
  ).all(lessonId);

  // Parse options JSON for each exercise
  const result = exercises.map(e => ({
    ...e,
    options: JSON.parse(e.options)
  }));

  // Include answered info for the user
  const answers = db.prepare(
    'SELECT exercise_id, is_correct FROM user_exercise_answers WHERE user_id = ?'
  ).all(req.user.id);
  const answeredMap = {};
  answers.forEach(a => { answeredMap[a.exercise_id] = a.is_correct; });

  const final = result.map(e => ({
    ...e,
    already_answered: answeredMap[e.id] !== undefined,
    was_correct: answeredMap[e.id] === 1
  }));

  res.json(final);
});

// POST /api/exercises/:id/answer  → responder un ejercicio
router.post('/:id/answer', authMiddleware, (req, res) => {
  const db = getDb();
  const exerciseId = parseInt(req.params.id, 10);
  const { answer } = req.body;

  if (!answer) return res.status(400).json({ error: 'Respuesta requerida' });

  const exercise = db.prepare('SELECT * FROM exercises WHERE id = ?').get(exerciseId);
  if (!exercise) return res.status(404).json({ error: 'Ejercicio no encontrado' });

  // Check if already answered
  const existing = db.prepare(
    'SELECT id FROM user_exercise_answers WHERE user_id = ? AND exercise_id = ?'
  ).get(req.user.id, exerciseId);

  const isCorrect = answer.trim() === exercise.correct_answer.trim();

  if (!existing) {
    db.prepare(
      'INSERT INTO user_exercise_answers (user_id, exercise_id, user_answer, is_correct) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, exerciseId, answer.trim(), isCorrect ? 1 : 0);

    if (isCorrect) {
      const newPoints = db.prepare(
        'UPDATE users SET points = points + ? WHERE id = ?'
      ).run(exercise.points_reward, req.user.id);

      // Check if level should be upgraded
      const user = db.prepare('SELECT points FROM users WHERE id = ?').get(req.user.id);
      const nextLevel = db.prepare(
        'SELECT id FROM levels WHERE required_points <= ? ORDER BY required_points DESC LIMIT 1'
      ).get(user.points);
      if (nextLevel) {
        db.prepare('UPDATE users SET current_level = ? WHERE id = ? AND current_level < ?')
          .run(nextLevel.id, req.user.id, nextLevel.id);
      }
    }
  }

  const updatedUser = db.prepare('SELECT points, current_level FROM users WHERE id = ?').get(req.user.id);

  res.json({
    is_correct: isCorrect,
    correct_answer: exercise.correct_answer,
    explanation: exercise.explanation,
    points_earned: isCorrect && !existing ? exercise.points_reward : 0,
    total_points: updatedUser.points,
    current_level: updatedUser.current_level,
    already_answered: !!existing
  });
});

module.exports = router;
