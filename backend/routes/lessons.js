const router = require('express').Router();
const { getDb } = require('../db/database');
const authMiddleware = require('../middleware/authMiddleware');

// GET /api/levels  → todos los niveles con estado de desbloqueo del usuario
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT points, current_level FROM users WHERE id = ?').get(req.user.id);
  const levels = db.prepare('SELECT * FROM levels ORDER BY id').all();

  const result = levels.map(lvl => ({
    ...lvl,
    unlocked: user.points >= lvl.required_points,
    is_current: lvl.id === user.current_level
  }));

  res.json(result);
});

// GET /api/levels/:id/lessons  → lecciones de un nivel con progreso del usuario
router.get('/:id/lessons', authMiddleware, (req, res) => {
  const db = getDb();
  const levelId = parseInt(req.params.id, 10);
  const user = db.prepare('SELECT points FROM users WHERE id = ?').get(req.user.id);
  const level = db.prepare('SELECT * FROM levels WHERE id = ?').get(levelId);

  if (!level) return res.status(404).json({ error: 'Nivel no encontrado' });
  if (user.points < level.required_points) {
    return res.status(403).json({ error: 'Nivel bloqueado. Necesitas más puntos.' });
  }

  const lessons = db.prepare(
    'SELECT id, level_id, title, lesson_order, points_reward FROM lessons WHERE level_id = ? ORDER BY lesson_order'
  ).all(levelId);

  const progress = db.prepare(
    'SELECT lesson_id, completed FROM user_lesson_progress WHERE user_id = ?'
  ).all(req.user.id);

  const progressMap = {};
  progress.forEach(p => { progressMap[p.lesson_id] = p.completed; });

  const result = lessons.map(l => ({
    ...l,
    completed: !!progressMap[l.id]
  }));

  res.json(result);
});

// GET /api/lessons/:id  → contenido completo de una lección
router.get('/:id', authMiddleware, (req, res) => {
  const db = getDb();
  const lessonId = parseInt(req.params.id, 10);
  const lesson = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lessonId);
  if (!lesson) return res.status(404).json({ error: 'Lección no encontrada' });

  // Check level access
  const level = db.prepare('SELECT required_points FROM levels WHERE id = ?').get(lesson.level_id);
  const user = db.prepare('SELECT points FROM users WHERE id = ?').get(req.user.id);
  if (user.points < level.required_points) {
    return res.status(403).json({ error: 'Nivel bloqueado' });
  }

  const progress = db.prepare(
    'SELECT completed FROM user_lesson_progress WHERE user_id = ? AND lesson_id = ?'
  ).get(req.user.id, lessonId);

  res.json({ ...lesson, completed: !!(progress && progress.completed) });
});

module.exports = router;
