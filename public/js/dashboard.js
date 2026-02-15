/* dashboard.js — user's polls with stats and filtering */
(function () {
    renderNav();

    if (!isLoggedIn()) {
        window.location.href = '/auth?redirect=' + encodeURIComponent('/dashboard');
        return;
    }

    var allPolls = [];
    var currentFilter = 'all';

    window.filterPolls = function (filter) {
        currentFilter = filter;
        var btns = document.querySelectorAll('.filter-btn');
        for (var i = 0; i < btns.length; i++) {
            btns[i].classList.toggle('active', btns[i].getAttribute('data-filter') === filter);
        }
        renderPolls();
    };

    function renderPolls() {
        var grid = document.getElementById('pollsGrid');
        grid.innerHTML = '';

        var filtered = allPolls;
        if (currentFilter === 'active') filtered = allPolls.filter(function (p) { return p.status === 'active'; });
        else if (currentFilter === 'ended') filtered = allPolls.filter(function (p) { return p.status === 'ended'; });
        else if (currentFilter === 'private') filtered = allPolls.filter(function (p) { return p.visibility === 'private'; });

        if (!filtered.length) {
            grid.style.display = 'none';
            document.getElementById('emptyState').style.display = '';
            return;
        }

        document.getElementById('emptyState').style.display = 'none';
        grid.style.display = '';

        for (var i = 0; i < filtered.length; i++) {
            var p = filtered[i];
            var card = document.createElement('a');
            card.href = '/poll/' + p.id;
            card.className = 'poll-card stagger-' + Math.min(i + 1, 5);

            var votes = parseInt(p.total_votes) || 0;
            var opts = parseInt(p.option_count) || 0;
            var isEnded = p.status === 'ended';
            var isPrivate = p.visibility === 'private';

            var badges = '';
            badges += isEnded
                ? '<span class="badge badge-ended">Ended</span>'
                : '<span class="badge badge-live">Live</span>';
            badges += isPrivate
                ? '<span class="badge badge-private">Private</span>'
                : '<span class="badge badge-public">Public</span>';

            // Timer text
            var timerText = '';
            if (!isEnded && p.ends_at) {
                var diff = new Date(p.ends_at).getTime() - Date.now();
                if (diff > 0) {
                    var hrs = Math.floor(diff / 3600000);
                    var mins = Math.floor((diff % 3600000) / 60000);
                    if (hrs > 0) timerText = ' · ⏱ ' + hrs + 'h ' + mins + 'm left';
                    else timerText = ' · ⏱ ' + mins + 'm left';
                }
            }

            card.innerHTML =
                '<div class="poll-card-badges">' + badges + '</div>'
                + '<h3 class="poll-card-question">' + escapeHtml(p.question) + '</h3>'
                + '<div class="poll-card-meta">'
                + '<span>' + votes + ' vote' + (votes !== 1 ? 's' : '') + '</span>'
                + '<span class="meta-dot">·</span>'
                + '<span>' + opts + ' option' + (opts !== 1 ? 's' : '') + '</span>'
                + timerText
                + '</div>';

            grid.appendChild(card);
        }
    }

    async function loadDashboard() {
        try {
            var resp = await fetch('/api/polls/mine', {
                headers: authHeaders()
            });
            allPolls = await resp.json();

            document.getElementById('loadingState').style.display = 'none';

            if (!allPolls.length) {
                document.getElementById('emptyState').style.display = '';
                return;
            }

            // Stats
            var totalVotes = 0;
            var active = 0;
            for (var i = 0; i < allPolls.length; i++) {
                totalVotes += parseInt(allPolls[i].total_votes) || 0;
                if (allPolls[i].status === 'active') active++;
            }

            document.getElementById('statPolls').textContent = allPolls.length;
            document.getElementById('statVotes').textContent = totalVotes;
            document.getElementById('statActive').textContent = active;
            document.getElementById('statsRow').style.display = '';
            document.getElementById('filterRow').style.display = '';

            renderPolls();
        } catch (err) {
            document.getElementById('loadingState').innerHTML = '<p>Failed to load polls.</p>';
        }
    }

    loadDashboard();
})();
