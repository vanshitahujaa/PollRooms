function getVoterId() {
    let vid = localStorage.getItem('_pvid');
    if (vid) return vid;

    var nav = window.navigator;
    var scr = window.screen;
    var raw = [
        nav.userAgent,
        nav.language,
        scr.width + 'x' + scr.height,
        scr.colorDepth,
        Intl.DateTimeFormat().resolvedOptions().timeZone,
        nav.hardwareConcurrency || 'na',
        nav.platform
    ].join('|');

    var hash = 0;
    for (var i = 0; i < raw.length; i++) {
        var ch = raw.charCodeAt(i);
        hash = ((hash << 5) - hash) + ch;
        hash |= 0;
    }

    vid = 'v_' + Math.abs(hash).toString(36) + '_' + Date.now().toString(36);
    localStorage.setItem('_pvid', vid);
    return vid;
}
