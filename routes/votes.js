const express = require('express');
const queries = require('../db/queries');
const { voteLimiter } = require('../middleware/limiter');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

module.exports = (io) => {
    router.post('/:id/vote', voteLimiter, requireAuth, async (req, res) => {
        const pollId = req.params.id;
        const { optionId } = req.body;
        const userId = req.user.id;
        const clientIp = req.ip || req.headers['x-forwarded-for'] || 'unknown';

        try {
            const poll = await queries.getPoll(pollId);
            if (!poll) {
                return res.status(404).json({ error: 'Poll not found.' });
            }

            if (poll.status === 'ended') {
                return res.status(403).json({ error: 'This poll has ended.' });
            }

            if (!optionId || typeof optionId !== 'number') {
                return res.status(400).json({ error: 'Invalid option.' });
            }

            const optExists = await queries.getOptionExists(pollId, optionId);
            if (!optExists) {
                return res.status(400).json({ error: 'Option does not belong to this poll.' });
            }

            const votedByUser = await queries.hasVotedByUserId(pollId, userId);
            if (votedByUser) {
                return res.status(409).json({ error: 'You have already voted on this poll.' });
            }

            await queries.castVote(pollId, optionId, userId, null, clientIp);
            const updated = await queries.getPoll(pollId);

            io.to(pollId).emit('vote_update', {
                options: updated.options,
            });

            return res.json({ success: true, options: updated.options });
        } catch (err) {
            console.error('Vote failed:', err);
            return res.status(500).json({ error: 'Something went wrong.' });
        }
    });

    router.get('/:id/check', optionalAuth, async (req, res) => {
        const pollId = req.params.id;

        try {
            let byUser = false;
            if (req.user) {
                byUser = await queries.hasVotedByUserId(pollId, req.user.id);
            }
            return res.json({ hasVoted: byUser });
        } catch (err) {
            console.error('Check failed:', err);
            return res.json({ hasVoted: false });
        }
    });

    return router;
};
