const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

require('dotenv').config();

const { initTables } = require('./db/schema');
const { startPollTimer } = require('./middleware/pollTimer');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' },
});

app.set('trust proxy', 1);
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const authRoutes = require('./routes/auth');
const pollRoutes = require('./routes/polls');
const voteRoutes = require('./routes/votes');

app.use('/api/auth', authRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/polls', voteRoutes(io));

app.get('/auth', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

app.get('/create', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'create.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/explore', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'explore.html'));
});

app.get('/poll/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'poll.html'));
});

io.on('connection', (socket) => {
    socket.on('join_poll', (pollId) => {
        socket.join(pollId);
    });

    socket.on('leave_poll', (pollId) => {
        socket.leave(pollId);
    });
});

const PORT = process.env.PORT || 3000;

initTables()
    .then(() => {
        startPollTimer(io);
        server.listen(PORT, () => {
            console.log(`Running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Failed to init database:', err);
        process.exit(1);
    });
