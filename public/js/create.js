/* create.js — poll creation with visibility + duration */
(function() {
  renderNav();

  if (!isLoggedIn()) {
    window.location.href = '/auth?redirect=' + encodeURIComponent('/create');
    return;
  }

  var currentVis = 'public';
  var currentDur = 0;

  function showToast(msg) {
    var t = document.getElementById('errorToast');
    t.textContent = msg;
    t.classList.add('visible');
    setTimeout(function() { t.classList.remove('visible'); }, 3000);
  }

  window.setVisibility = function(vis) {
    currentVis = vis;
    var btns = document.querySelectorAll('.vis-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-vis') === vis);
    }
    document.getElementById('visHint').textContent = vis === 'public'
      ? 'Anyone logged in can find and vote on this poll.'
      : 'Only people with the link can access this poll.';
  };

  window.setDuration = function(dur) {
    currentDur = dur;
    var btns = document.querySelectorAll('.dur-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', parseInt(btns[i].getAttribute('data-dur')) === dur);
    }
  };

  var optCount = 2;

  window.addOption = function() {
    if (optCount >= 10) {
      showToast('Maximum 10 options.');
      return;
    }
    optCount++;
    var row = document.createElement('div');
    row.className = 'option-row';
    row.innerHTML = '<input type="text" class="form-input option-input" placeholder="Option ' + optCount + '" maxlength="150">'
      + '<button type="button" class="remove-btn" onclick="removeOption(this)" title="Remove">×</button>';
    document.getElementById('optionsList').appendChild(row);
    if (optCount >= 10) document.getElementById('addOptBtn').style.display = 'none';
  };

  window.removeOption = function(btn) {
    var rows = document.querySelectorAll('.option-row');
    if (rows.length <= 2) {
      showToast('At least 2 options required.');
      return;
    }
    btn.parentElement.remove();
    optCount = document.querySelectorAll('.option-row').length;
    document.getElementById('addOptBtn').style.display = '';
  };

  document.getElementById('createForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    var question = document.getElementById('questionInput').value.trim();
    var inputs = document.querySelectorAll('.option-input');
    var options = [];
    for (var i = 0; i < inputs.length; i++) {
      var v = inputs[i].value.trim();
      if (v) options.push(v);
    }

    if (!question) { showToast('Enter a question.'); return; }
    if (options.length < 2) { showToast('Add at least 2 options.'); return; }

    var btn = document.getElementById('submitBtn');
    btn.disabled = true;
    btn.textContent = 'Creating…';

    try {
      var resp = await fetch('/api/polls', {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders()),
        body: JSON.stringify({
          question: question,
          options: options,
          visibility: currentVis,
          duration: currentDur
        })
      });
      var data = await resp.json();

      if (!resp.ok) {
        showToast(data.error || 'Failed to create poll.');
        btn.disabled = false;
        btn.textContent = 'Create poll';
        return;
      }

      window.location.href = '/poll/' + data.id;
    } catch (err) {
      showToast('Network error. Try again.');
      btn.disabled = false;
      btn.textContent = 'Create poll';
    }
  });
})();
