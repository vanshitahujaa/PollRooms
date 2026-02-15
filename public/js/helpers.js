function getToken() {
    return localStorage.getItem('_pr_token');
}

function getUser() {
    var raw = localStorage.getItem('_pr_user');
    if (!raw) return null;
    try { return JSON.parse(raw); }
    catch (e) { return null; }
}

function setAuth(token, user) {
    localStorage.setItem('_pr_token', token);
    localStorage.setItem('_pr_user', JSON.stringify(user));
}

function clearAuth() {
    localStorage.removeItem('_pr_token');
    localStorage.removeItem('_pr_user');
}

function isLoggedIn() {
    return !!getToken();
}

function authHeaders() {
    var t = getToken();
    if (!t) return {};
    return { 'Authorization': 'Bearer ' + t };
}

function renderNav() {
    var nav = document.getElementById('navRight');
    if (!nav) return;

    var user = getUser();
    if (user) {
        nav.innerHTML = '<a href="/create" class="btn-nav-create">+ Create Poll</a>'
            + '<div class="nav-profile" onclick="toggleProfileMenu()">'
            + '<div class="nav-avatar">' + user.email.charAt(0).toUpperCase() + '</div>'
            + '</div>'
            + '<div class="profile-dropdown" id="profileDropdown">'
            + '<div class="profile-info">'
            + '<div class="profile-avatar-lg">' + user.email.charAt(0).toUpperCase() + '</div>'
            + '<span class="profile-email">' + escapeHtml(user.email) + '</span>'
            + '</div>'
            + '<div class="profile-divider"></div>'
            + '<a href="/dashboard" class="profile-action">📊 My Polls</a>'
            + '<a href="#" class="profile-action danger" onclick="logout(); return false;">Log out</a>'
            + '</div>';
    } else {
        nav.innerHTML = '<a href="/auth" class="btn-nav-login">Log in</a>';
    }
}

function toggleProfileMenu() {
    var dd = document.getElementById('profileDropdown');
    if (!dd) return;
    dd.classList.toggle('open');
}

document.addEventListener('click', function (e) {
    var dd = document.getElementById('profileDropdown');
    if (!dd) return;
    var profile = e.target.closest('.nav-profile');
    if (!profile) dd.classList.remove('open');
});

function logout() {
    clearAuth();
    window.location.href = '/';
}

function escapeHtml(str) {
    var d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
}
