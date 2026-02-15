const express = require('express');
const queries = require('../db/queries');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

/* POST /api/polls — create a poll */
router.post('/', requireAuth, async (req, res) => {
    const { question, options, visibility, duration } = req.body;

    if (!question || !options || !Array.isArray(options) || options.length < 2) {
        return res.status(400).json({ error: 'Provide a question and at least 2 options.' });
    }

    if (options.length > 10) {
        return res.status(400).json({ error: 'Maximum 10 options allowed.' });
    }

    const { nanoid } = await import('nanoid');
    const pollId = nanoid(10);

    const cleaned = options
        .map((o, i) => ({ id: i + 1, text: String(o).trim() }))
        .filter((o) => o.text.length > 0);

    if (cleaned.length < 2) {
        return res.status(400).json({ error: 'At least 2 non-empty options required.' });
    }

    const vis = visibility === 'private' ? 'private' : 'public';

    // Calculate ends_at from duration in minutes
    let endsAt = null;
    if (duration && Number(duration) > 0) {
        endsAt = new Date(Date.now() + Number(duration) * 60 * 1000);
    }

    try {
        await queries.createPoll(pollId, question.trim(), cleaned, vis, req.user.id, endsAt);
        return res.status(201).json({ id: pollId });
    } catch (err) {
        console.error('Create poll failed:', err);
        return res.status(500).json({ error: 'Something went wrong.' });
    }
});

/* GET /api/polls/public — community polls */
router.get('/public', async (req, res) => {
    try {
        const polls = await queries.getPublicPolls();
        return res.json(polls);
    } catch (err) {
        console.error('Fetch public polls failed:', err);
        return res.status(500).json({ error: 'Something went wrong.' });
    }
});

/* GET /api/polls/mine — current user's polls */
router.get('/mine', requireAuth, async (req, res) => {
    try {
        const polls = await queries.getMyPolls(req.user.id);
        return res.json(polls);
    } catch (err) {
        console.error('Fetch my polls failed:', err);
        return res.status(500).json({ error: 'Something went wrong.' });
    }
});

/* GET /api/polls/:id — poll detail */
router.get('/:id', async (req, res) => {
    try {
        const poll = await queries.getPoll(req.params.id);
        if (!poll) return res.status(404).json({ error: 'Poll not found.' });
        return res.json(poll);
    } catch (err) {
        console.error('Fetch poll failed:', err);
        return res.status(500).json({ error: 'Something went wrong.' });
    }
});

/* PATCH /api/polls/:id/end — end a poll (owner only) */
router.patch('/:id/end', requireAuth, async (req, res) => {
    try {
        const result = await queries.endPoll(req.params.id, req.user.id);
        if (!result) {
            return res.status(403).json({ error: 'Only the poll creator can end this poll.' });
        }
        return res.json({ success: true });
    } catch (err) {
        console.error('End poll failed:', err);
        return res.status(500).json({ error: 'Something went wrong.' });
    }
});

module.exports = router;
