import { Router } from 'express';
import { get, run } from '../db.js';
import { authMiddleware, hashPassword, comparePassword, signToken, setAuthCookie, clearAuthCookie } from '../utils/auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'Username and password required' });
  try {
    const password_hash = hashPassword(password);
    await run('INSERT INTO users (username, password_hash) VALUES (?, ?)', [username, password_hash]);
    return res.json({ message: 'Registered' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ message: 'Username already taken' });
    return res.status(500).json({ message: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'Username and password required' });
  try {
    const user = await get('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    const ok = comparePassword(password, user.password_hash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    const token = signToken({ id: user.id, username: user.username });
    setAuthCookie(res, token);
    return res.json({ id: user.id, username: user.username });
  } catch (e) {
    return res.status(500).json({ message: 'Server error' });
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out' });
});

router.get('/me', authMiddleware, (req, res) => {
  res.json({ id: req.user.id, username: req.user.username });
});

export default router;
