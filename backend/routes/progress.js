const router = require('express').Router();
const { getDb } = require('../db/database');
const authMiddleware = require('../middleware/authMiddleware');

// GET /api/progress  → resumen de progreso del usuario
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const userId = req.user.id;

  const user = db.prepare(
    'SELECT id, username, email, points, current_level, streak FROM users WHERE id = ?'
  ).get(userId);

  const totalLessons = db.prepare('SELECT COUNT(*) as count FROM lessons').get().count;
  const completedLessons = db.prepare(
    'SELECT COUNT(*) as count FROM user_lesson_progress WHERE user_id = ? AND completed = 1'
  ).get(userId).count;

  const totalExercises = db.prepare('SELECT COUNT(*) as count FROM exercises').get().count;
  const answeredExercises = db.prepare(
    'SELECT COUNT(*) as count FROM user_exercise_answers WHERE user_id = ?'
  ).get(userId).count;
  const correctExercises = db.prepare(
    'SELECT COUNT(*) as count FROM user_exercise_answers WHERE user_id = ? AND is_correct = 1'
  ).get(userId).count;

  const levels = db.prepare('SELECT * FROM levels ORDER BY id').all();
  const levelProgress = levels.map(lvl => {
    const lvlLessons = db.prepare(
      'SELECT id FROM lessons WHERE level_id = ?'
    ).all(lvl.id);
    const lvlCompleted = lvlLessons.filter(l => {
      const prog = db.prepare(
        'SELECT completed FROM user_lesson_progress WHERE user_id = ? AND lesson_id = ?'
      ).get(userId, l.id);
      return prog && prog.completed === 1;
    }).length;

    return {
      level_id: lvl.id,
      level_name: lvl.name,
      total: lvlLessons.length,
      completed: lvlCompleted,
      unlocked: user.points >= lvl.required_points,
      badge_color: lvl.badge_color,
      badge_icon: lvl.badge_icon
    };
  });

  const nextLevel = levels.find(l => l.required_points > user.points);

  res.json({
    user,
    stats: {
      total_lessons: totalLessons,
      completed_lessons: completedLessons,
      total_exercises: totalExercises,
      answered_exercises: answeredExercises,
      correct_exercises: correctExercises,
      accuracy: answeredExercises > 0
        ? Math.round((correctExercises / answeredExercises) * 100)
        : 0
    },
    level_progress: levelProgress,
    next_level: nextLevel
      ? { name: nextLevel.name, points_needed: nextLevel.required_points - user.points }
      : null
  });
});

// POST /api/progress/lesson/:id/complete  → marcar lección como completada
router.post('/lesson/:id/complete', authMiddleware, (req, res) => {
  const db = getDb();
  const lessonId = parseInt(req.params.id, 10);
  const userId = req.user.id;

  const lesson = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lessonId);
  if (!lesson) return res.status(404).json({ error: 'Lección no encontrada' });

  const existing = db.prepare(
    'SELECT * FROM user_lesson_progress WHERE user_id = ? AND lesson_id = ?'
  ).get(userId, lessonId);

  if (existing && existing.completed) {
    return res.json({ message: 'Lección ya completada', already_completed: true });
  }

  if (existing) {
    db.prepare(
      "UPDATE user_lesson_progress SET completed = 1, completed_at = datetime('now') WHERE user_id = ? AND lesson_id = ?"
    ).run(userId, lessonId);
  } else {
    db.prepare(
      "INSERT INTO user_lesson_progress (user_id, lesson_id, completed, completed_at) VALUES (?, ?, 1, datetime('now'))"
    ).run(userId, lessonId);
  }

  // Award lesson points
  db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(lesson.points_reward, userId);

  // Re-check level upgrade
  const user = db.prepare('SELECT points FROM users WHERE id = ?').get(userId);
  const nextLevel = db.prepare(
    'SELECT id FROM levels WHERE required_points <= ? ORDER BY required_points DESC LIMIT 1'
  ).get(user.points);
  if (nextLevel) {
    db.prepare('UPDATE users SET current_level = ? WHERE id = ? AND current_level < ?')
      .run(nextLevel.id, userId, nextLevel.id);
  }

  const updatedUser = db.prepare('SELECT points, current_level FROM users WHERE id = ?').get(userId);

  res.json({
    message: '¡Lección completada!',
    points_earned: lesson.points_reward,
    total_points: updatedUser.points,
    current_level: updatedUser.current_level
  });
});

module.exports = router;
