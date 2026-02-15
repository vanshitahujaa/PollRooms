/* poll.js — voting, results, owner controls, timer, decision banner */
(function () {
    renderNav();

    var pathParts = window.location.pathname.split('/');
    var pollId = pathParts[pathParts.length - 1];
    var socket = io();
    var loggedIn = isLoggedIn();
    var currentUser = getUser();
    var timerInterval = null;

    socket.emit('join_poll', pollId);

    document.getElementById('shareInput').value = window.location.href;
    document.getElementById('loginBtn').href = '/auth?redirect=' + encodeURIComponent(window.location.pathname);

    window.copyLink = function () {
        navigator.clipboard.writeText(window.location.href);
        var btn = document.querySelector('.btn-copy');
        btn.textContent = 'Copied!';
        setTimeout(function () { btn.textContent = 'Copy link'; }, 2000);
    };

    async function loadPoll() {
        try {
            var resp = await fetch('/api/polls/' + pollId);
            if (!resp.ok) {
                document.getElementById('loadingState').innerHTML = '<p>Poll not found.</p>';
                return;
            }
            var poll = await resp.json();

            document.title = poll.question + ' — Poll Rooms';
            document.getElementById('pollQuestion').textContent = poll.question;

            // Status badge
            var statusEl = document.getElementById('statusBadge');
            if (poll.status === 'ended') {
                statusEl.className = 'badge badge-ended';
                statusEl.textContent = 'Ended';
            } else {
                statusEl.className = 'badge badge-live';
                statusEl.innerHTML = 'Live';
            }

            // Visibility badge
            var visEl = document.getElementById('visBadge');
            if (poll.visibility === 'private') {
                visEl.className = 'badge badge-private';
                visEl.textContent = '🔒 Private';
            } else {
                visEl.className = 'badge badge-public';
                visEl.textContent = '🌍 Public';
            }

            // Timer
            if (poll.endsAt && poll.status === 'active') {
                startTimer(new Date(poll.endsAt));
            }

            // Owner controls
            if (loggedIn && currentUser && poll.createdBy === currentUser.id && poll.status === 'active') {
                document.getElementById('ownerControls').style.display = '';
            }

            // Show content
            document.getElementById('loadingState').style.display = 'none';
            document.getElementById('pollContent').style.display = '';

            if (poll.status === 'ended') {
                showDecision(poll.options, poll.totalVotes);
                renderResults(poll.options, poll.totalVotes);
                return;
            }

            // Check if user has voted
            var hasVoted = false;
            if (loggedIn) {
                try {
                    var checkResp = await fetch('/api/polls/' + pollId + '/check', {
                        headers: authHeaders()
                    });
                    var checkData = await checkResp.json();
                    hasVoted = checkData.hasVoted;
                } catch (e) { }
            }

            if (!loggedIn) {
                document.getElementById('loginPrompt').style.display = '';
                renderResults(poll.options, poll.totalVotes);
            } else if (hasVoted) {
                document.getElementById('alreadyVoted').style.display = '';
                renderResults(poll.options, poll.totalVotes);
            } else {
                renderVoteButtons(poll.options);
            }

        } catch (err) {
            document.getElementById('loadingState').innerHTML = '<p>Failed to load poll.</p>';
        }
    }

    function renderVoteButtons(options) {
        var section = document.getElementById('voteSection');
        section.style.display = '';
        section.innerHTML = '';

        for (var i = 0; i < options.length; i++) {
            var btn = document.createElement('button');
            btn.className = 'vote-btn';
            btn.textContent = options[i].text;
            btn.setAttribute('data-id', options[i].id);
            btn.onclick = handleVote;
            section.appendChild(btn);
        }
    }

    async function handleVote(e) {
        var optionId = parseInt(e.target.getAttribute('data-id'));
        var btns = document.querySelectorAll('.vote-btn');
        for (var i = 0; i < btns.length; i++) btns[i].disabled = true;

        try {
            var resp = await fetch('/api/polls/' + pollId + '/vote', {
                method: 'POST',
                headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders()),
                body: JSON.stringify({ optionId: optionId })
            });
            var data = await resp.json();

            if (!resp.ok) {
                for (var i = 0; i < btns.length; i++) btns[i].disabled = false;
                return;
            }

            document.getElementById('voteSection').style.display = 'none';
            document.getElementById('alreadyVoted').style.display = '';
            renderResults(data.options, null);
        } catch (err) {
            for (var i = 0; i < btns.length; i++) btns[i].disabled = false;
        }
    }

    function renderResults(options, totalVotes) {
        var section = document.getElementById('resultsSection');
        section.style.display = '';
        section.innerHTML = '';

        var total = totalVotes || 0;
        if (!total) {
            for (var j = 0; j < options.length; j++) total += (options[j].votes || 0);
        }

        var maxVotes = 0;
        for (var k = 0; k < options.length; k++) {
            if ((options[k].votes || 0) > maxVotes) maxVotes = options[k].votes || 0;
        }

        for (var i = 0; i < options.length; i++) {
            var opt = options[i];
            var votes = opt.votes || 0;
            var pct = total > 0 ? Math.round((votes / total) * 100) : 0;
            var isWinner = votes === maxVotes && maxVotes > 0;

            var item = document.createElement('div');
            item.className = 'result-item' + (isWinner ? ' winner' : '');
            item.innerHTML =
                '<div class="result-header">'
                + '<span class="result-label">' + escapeHtml(opt.text) + '</span>'
                + '<span class="result-count">' + votes + ' (' + pct + '%)</span>'
                + '</div>'
                + '<div class="result-bar-bg">'
                + '<div class="result-bar-fill" style="width:' + pct + '%"></div>'
                + '</div>';
            section.appendChild(item);
        }

        var totalEl = document.getElementById('totalVotes');
        totalEl.style.display = '';
        totalEl.textContent = total + ' total vote' + (total !== 1 ? 's' : '');
    }

    function showDecision(options, totalVotes) {
        var max = 0, winner = null;
        for (var i = 0; i < options.length; i++) {
            if ((options[i].votes || 0) > max) {
                max = options[i].votes || 0;
                winner = options[i];
            }
        }

        if (winner && max > 0) {
            var banner = document.getElementById('decisionBanner');
            banner.style.display = '';
            document.getElementById('winnerText').textContent = winner.text;
            document.getElementById('winnerVotes').textContent = max + ' vote' + (max !== 1 ? 's' : '') + ' · ' + (totalVotes > 0 ? Math.round((max / totalVotes) * 100) : 0) + '%';
        }

        // Hide vote controls for ended polls
        document.getElementById('voteSection').style.display = 'none';
        document.getElementById('loginPrompt').style.display = 'none';
        document.getElementById('ownerControls').style.display = 'none';
    }

    function startTimer(endsAt) {
        var display = document.getElementById('timerDisplay');

        function update() {
            var now = Date.now();
            var diff = endsAt.getTime() - now;

            if (diff <= 0) {
                clearInterval(timerInterval);
                display.innerHTML = '<span class="timer-icon">⏱</span> Ended';
                window.location.reload();
                return;
            }

            var hrs = Math.floor(diff / 3600000);
            var mins = Math.floor((diff % 3600000) / 60000);
            var secs = Math.floor((diff % 60000) / 1000);

            var text = '';
            if (hrs > 0) text += hrs + 'h ';
            if (mins > 0 || hrs > 0) text += mins + 'm ';
            text += secs + 's';

            display.innerHTML = '<span class="timer-icon">⏱</span> ' + text;
        }

        update();
        timerInterval = setInterval(update, 1000);
    }

    var endConfirmPending = false;
    var endConfirmTimer = null;

    window.endPoll = async function () {
        var btn = document.getElementById('endPollBtn');

        if (!endConfirmPending) {
            // First click — show confirmation state
            endConfirmPending = true;
            btn.textContent = '⚠ Are you sure? Click to confirm';
            btn.style.background = 'rgba(239, 68, 68, 0.2)';

            // Auto-revert after 4 seconds
            endConfirmTimer = setTimeout(function () {
                endConfirmPending = false;
                btn.textContent = '⏹ End poll';
                btn.style.background = '';
            }, 4000);
            return;
        }

        // Second click — actually end the poll
        clearTimeout(endConfirmTimer);
        btn.disabled = true;
        btn.textContent = 'Ending…';

        try {
            var resp = await fetch('/api/polls/' + pollId + '/end', {
                method: 'PATCH',
                headers: authHeaders()
            });

            if (resp.ok) {
                window.location.reload();
            } else {
                btn.disabled = false;
                btn.textContent = '⏹ End poll';
                btn.style.background = '';
                endConfirmPending = false;
            }
        } catch (err) {
            btn.disabled = false;
            btn.textContent = '⏹ End poll';
            btn.style.background = '';
            endConfirmPending = false;
        }
    };

    // Socket updates
    socket.on('vote_update', function (data) {
        renderResults(data.options, null);
    });

    socket.on('poll_ended', function (data) {
        window.location.reload();
    });

    loadPoll();
})();
