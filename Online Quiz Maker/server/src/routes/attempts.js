import { Router } from 'express';
import { all, get, run } from '../db.js';

const router = Router();

// Submit answers and get score
// Payload: { answers: [ { question_id, selected_option_id } ] }
router.post('/:quizId/submit', async (req, res) => {
  const quizId = req.params.quizId;
  const { answers } = req.body;
  if (!Array.isArray(answers)) return res.status(400).json({ message: 'Answers required' });
  try {
    const questions = await all('SELECT id FROM questions WHERE quiz_id = ?', [quizId]);
    const total = questions.length;
    let score = 0;

    // Build map for correctness
    const optionRows = await all(
      'SELECT o.id, o.is_correct FROM options o JOIN questions q ON o.question_id = q.id WHERE q.quiz_id = ?',
      [quizId]
    );
    const correctMap = new Map(optionRows.map(r => [r.id, r.is_correct]));

    for (const ans of answers) {
      if (ans.selected_option_id && correctMap.get(ans.selected_option_id) === 1) score++;
    }

    const { id: attemptId } = await run(
      'INSERT INTO attempts (quiz_id, user_id, score, total) VALUES (?, ?, ?, ?)',
      [quizId, null, score, total]
    );

    for (const ans of answers) {
      const isCorrect = ans.selected_option_id ? (correctMap.get(ans.selected_option_id) === 1 ? 1 : 0) : 0;
      await run(
        'INSERT INTO attempt_answers (attempt_id, question_id, selected_option_id, is_correct) VALUES (?, ?, ?, ?)',
        [attemptId, ans.question_id, ans.selected_option_id || null, isCorrect]
      );
    }

    // Return detailed results including which options were correct
    const quiz = await get('SELECT * FROM quizzes WHERE id = ?', [quizId]);
    const questionRows = await all('SELECT * FROM questions WHERE quiz_id = ? ORDER BY position ASC', [quizId]);
    for (const q of questionRows) {
      q.options = await all('SELECT id, text, is_correct FROM options WHERE question_id = ?', [q.id]);
    }

    res.json({ attemptId, score, total, quiz, questions: questionRows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Failed to submit' });
  }
});

export default router;
