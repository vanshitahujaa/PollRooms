const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'pollrooms_secret_key_change_in_production';

function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Login required.' });
    }

    try {
        const token = header.split(' ')[1];
        const decoded = jwt.verify(token, SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired token.' });
    }
}

function optionalAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        req.user = null;
        return next();
    }

    try {
        const token = header.split(' ')[1];
        req.user = jwt.verify(token, SECRET);
    } catch (err) {
        req.user = null;
    }
    next();
}

function signToken(user) {
    return jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: '7d' });
}

module.exports = { requireAuth, optionalAuth, signToken, SECRET };
