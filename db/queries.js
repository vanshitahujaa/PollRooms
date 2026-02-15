const { pool } = require('./connection');

/* ── Users ── */

async function createUser(email, passwordHash) {
    const r = await pool.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, created_at',
        [email, passwordHash]
    );
    return r.rows[0];
}

async function getUserByEmail(email) {
    const r = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return r.rows[0] || null;
}

async function getUserById(id) {
    const r = await pool.query('SELECT id, email, created_at FROM users WHERE id = $1', [id]);
    return r.rows[0] || null;
}

/* ── Polls ── */

async function createPoll(id, question, options, visibility, createdBy, endsAt) {
    await pool.query(
        `INSERT INTO polls (id, question, options, visibility, created_by, ends_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, question, JSON.stringify(options), visibility, createdBy, endsAt || null]
    );
}

async function getPoll(id) {
    const r = await pool.query(
        `SELECT p.*, u.email AS creator_email
     FROM polls p
     LEFT JOIN users u ON u.id = p.created_by
     WHERE p.id = $1`,
        [id]
    );
    if (!r.rows[0]) return null;

    const poll = r.rows[0];
    const votes = await pool.query(
        'SELECT option_id, COUNT(*)::int AS count FROM votes WHERE poll_id = $1 GROUP BY option_id',
        [id]
    );

    const voteMap = {};
    votes.rows.forEach((v) => { voteMap[v.option_id] = v.count; });

    const options = (typeof poll.options === 'string' ? JSON.parse(poll.options) : poll.options);
    let totalVotes = 0;

    const enriched = options.map((opt) => {
        const count = voteMap[opt.id] || 0;
        totalVotes += count;
        return { ...opt, votes: count };
    });

    return {
        id: poll.id,
        question: poll.question,
        options: enriched,
        totalVotes,
        visibility: poll.visibility || 'public',
        status: poll.status || 'active',
        endsAt: poll.ends_at,
        createdBy: poll.created_by,
        creatorEmail: poll.creator_email,
        createdAt: poll.created_at,
    };
}

async function getPublicPolls() {
    const r = await pool.query(`
    SELECT p.id, p.question, p.status, p.ends_at, p.created_at, p.options,
      (SELECT COUNT(*)::int FROM votes WHERE poll_id = p.id) AS total_votes,
      jsonb_array_length(p.options) AS option_count
    FROM polls p
    WHERE p.visibility = 'public'
    ORDER BY
      CASE WHEN p.status = 'active' THEN 0 ELSE 1 END,
      p.created_at DESC
    LIMIT 50
  `);

    // For ended polls, compute the winner
    const results = [];
    for (const row of r.rows) {
      const poll = { ...row };
      if (poll.status === 'ended' && poll.total_votes > 0) {
        const opts = typeof poll.options === 'string' ? JSON.parse(poll.options) : poll.options;
        const votes = await pool.query(
          'SELECT option_id, COUNT(*)::int AS count FROM votes WHERE poll_id = $1 GROUP BY option_id ORDER BY count DESC LIMIT 1',
          [poll.id]
        );
        if (votes.rows[0]) {
          const winOpt = opts.find(o => o.id === votes.rows[0].option_id);
          if (winOpt) poll.winner = winOpt.text;
        }
      }
      delete poll.options; // don't send full options list
      results.push(poll);
    }
    return results;
}

async function getMyPolls(userId) {
    const r = await pool.query(`
    SELECT p.id, p.question, p.visibility, p.status, p.ends_at, p.created_at,
      (SELECT COUNT(*)::int FROM votes WHERE poll_id = p.id) AS total_votes,
      jsonb_array_length(p.options) AS option_count
    FROM polls p
    WHERE p.created_by = $1
    ORDER BY p.created_at DESC
  `, [userId]);
    return r.rows;
}

async function endPoll(pollId, userId) {
    const r = await pool.query(
        `UPDATE polls SET status = 'ended' WHERE id = $1 AND created_by = $2 RETURNING id`,
        [pollId, userId]
    );
    return r.rows[0] || null;
}

async function getExpiredPolls() {
    const r = await pool.query(
        `UPDATE polls SET status = 'ended'
     WHERE status = 'active' AND ends_at IS NOT NULL AND ends_at <= NOW()
     RETURNING id`
    );
    return r.rows;
}

/* ── Votes ── */

async function getOptionExists(pollId, optionId) {
    const r = await pool.query('SELECT options FROM polls WHERE id = $1', [pollId]);
    if (!r.rows[0]) return false;
    const opts = typeof r.rows[0].options === 'string'
        ? JSON.parse(r.rows[0].options)
        : r.rows[0].options;
    return opts.some((o) => o.id === optionId);
}

async function hasVotedByUserId(pollId, userId) {
    const r = await pool.query(
        'SELECT 1 FROM votes WHERE poll_id = $1 AND user_id = $2 LIMIT 1',
        [pollId, userId]
    );
    return r.rows.length > 0;
}

async function hasVotedByIp(pollId, ip) {
    const r = await pool.query(
        'SELECT 1 FROM votes WHERE poll_id = $1 AND ip_addr = $2 LIMIT 1',
        [pollId, ip]
    );
    return r.rows.length > 0;
}

async function castVote(pollId, optionId, userId, voterId, ipAddr) {
    await pool.query(
        'INSERT INTO votes (poll_id, option_id, user_id, voter_id, ip_addr) VALUES ($1, $2, $3, $4, $5)',
        [pollId, optionId, userId, voterId, ipAddr]
    );
}

module.exports = {
    createUser,
    getUserByEmail,
    getUserById,
    createPoll,
    getPoll,
    getPublicPolls,
    getMyPolls,
    endPoll,
    getExpiredPolls,
    getOptionExists,
    hasVotedByUserId,
    hasVotedByIp,
    castVote,
};
