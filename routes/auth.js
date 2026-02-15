const express = require('express');
const bcrypt = require('bcryptjs');
const queries = require('../db/queries');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/signup', async (req, res) => {
    const { email, password } = req.body;

    if (!email || typeof email !== 'string') {
        return res.status(400).json({ error: 'Email is required.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
        return res.status(400).json({ error: 'Invalid email format.' });
    }

    if (!password || password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    if (password.length > 100) {
        return res.status(400).json({ error: 'Password too long.' });
    }

    try {
        const existing = await queries.getUserByEmail(email.trim().toLowerCase());
        if (existing) {
            return res.status(409).json({ error: 'Email already registered.' });
        }

        const hash = await bcrypt.hash(password, 10);
        const user = await queries.createUser(email.trim().toLowerCase(), hash);
        const token = signToken(user);

        return res.status(201).json({ token, user: { id: user.id, email: user.email } });
    } catch (err) {
        console.error('Signup failed:', err);
        return res.status(500).json({ error: 'Something went wrong.' });
    }
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required.' });
    }

    try {
        const user = await queries.getUserByEmail(email.trim().toLowerCase());
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const token = signToken(user);
        return res.json({ token, user: { id: user.id, email: user.email } });
    } catch (err) {
        console.error('Login failed:', err);
        return res.status(500).json({ error: 'Something went wrong.' });
    }
});

router.get('/me', requireAuth, async (req, res) => {
    try {
        const user = await queries.getUserById(req.user.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }
        return res.json({ user });
    } catch (err) {
        return res.status(500).json({ error: 'Something went wrong.' });
    }
});

module.exports = router;
