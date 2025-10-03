import { Router } from 'express';
import { all, get, run } from '../db.js';
import { authMiddleware } from '../utils/auth.js';

const router = Router();

// Create a quiz with questions and options
// Payload: { title, description, questions: [ { text, options: [ { text, is_correct } ] } ] }
router.post('/', authMiddleware, async (req, res) => {
  const { title, description, questions } = req.body;
  if (!title || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ message: 'Title and at least one question are required' });
  }
  try {
    const { id: quizId } = await run('INSERT INTO quizzes (title, description, owner_id) VALUES (?, ?, ?)', [title, description || '', req.user.id]);

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const { id: questionId } = await run('INSERT INTO questions (quiz_id, text, position) VALUES (?, ?, ?)', [quizId, q.text, i + 1]);
      for (const opt of q.options) {
        await run('INSERT INTO options (question_id, text, is_correct) VALUES (?, ?, ?)', [questionId, opt.text, opt.is_correct ? 1 : 0]);
      }
    }

    const quiz = await get('SELECT * FROM quizzes WHERE id = ?', [quizId]);
    res.status(201).json(quiz);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Failed to create quiz' });
  }
});

// Get all quizzes (public listing)
router.get('/', async (req, res) => {
  try {
    const quizzes = await all(`SELECT q.*, u.username as owner_username
      FROM quizzes q JOIN users u ON q.owner_id = u.id
      ORDER BY q.created_at DESC`);
    res.json(quizzes);
  } catch (e) {
    res.status(500).json({ message: 'Failed to list quizzes' });
  }
});

// Get a quiz with questions and options
router.get('/:id', async (req, res) => {
  const quizId = req.params.id;
  try {
    const quiz = await get('SELECT * FROM quizzes WHERE id = ?', [quizId]);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    const questions = await all('SELECT * FROM questions WHERE quiz_id = ? ORDER BY position ASC', [quizId]);
    for (const q of questions) {
      q.options = await all('SELECT id, text FROM options WHERE question_id = ?', [q.id]);
    }
    res.json({ ...quiz, questions });
  } catch (e) {
    res.status(500).json({ message: 'Failed to load quiz' });
  }
});

// Delete a quiz (owner only)
router.delete('/:id', authMiddleware, async (req, res) => {
  const quizId = req.params.id;
  try {
    const quiz = await get('SELECT * FROM quizzes WHERE id = ?', [quizId]);
    if (!quiz) return res.status(404).json({ message: 'Not found' });
    if (quiz.owner_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
    await run('DELETE FROM options WHERE question_id IN (SELECT id FROM questions WHERE quiz_id = ?)', [quizId]);
    await run('DELETE FROM questions WHERE quiz_id = ?', [quizId]);
    await run('DELETE FROM quizzes WHERE id = ?', [quizId]);
    res.json({ message: 'Deleted' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to delete quiz' });
  }
});

export default router;
