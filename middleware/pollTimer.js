const queries = require('../db/queries');

function startPollTimer(io) {
    setInterval(async () => {
        try {
            const expired = await queries.getExpiredPolls();
            for (const poll of expired) {
                const updated = await queries.getPoll(poll.id);
                if (updated) {
                    io.to(poll.id).emit('poll_ended', {
                        options: updated.options,
                        totalVotes: updated.totalVotes,
                    });
                }
            }
        } catch (err) {
            console.error('Poll timer check failed:', err);
        }
    }, 30000); // check every 30s
}

module.exports = { startPollTimer };
