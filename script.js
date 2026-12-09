document.addEventListener('DOMContentLoaded', function () {
  const storageKey = 'mondayManifest.commitment.v1';
  const taskInput = document.getElementById('taskInput');
  const addTaskBtn = document.getElementById('addTaskBtn');
  const tasksContainer = document.getElementById('tasks');
  const countdown = document.getElementById('countdown');
  const toggleCountdownBtn = document.getElementById('toggleCountdown');
  const charCount = document.getElementById('charCount');
  const status = document.getElementById('commitmentStatus');
  let commitment = null;
  let storageAvailable = true;

  function nextMonday(date) {
    const next = new Date(date);
    const days = (8 - next.getDay()) % 7 || 7;
    next.setDate(next.getDate() + days);
    next.setHours(0, 0, 0, 0);
    return next;
  }

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (typeof parsed.text === 'string' && typeof parsed.completed === 'boolean' &&
          Number.isFinite(parsed.unlockAt)) commitment = parsed;
    }
  } catch (error) {
    storageAvailable = false;
  }

  function save(next) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      commitment = next;
      return true;
    } catch (error) {
      storageAvailable = false;
      render();
      return false;
    }
  }

  function render() {
    const now = new Date();
    const pending = commitment && !commitment.completed;
    const waiting = commitment && commitment.completed && now.getTime() < commitment.unlockAt;
    const blocked = !storageAvailable || pending || waiting;
    taskInput.disabled = !!blocked;
    addTaskBtn.disabled = !!blocked || !taskInput.value.trim();
    charCount.textContent = taskInput.maxLength - taskInput.value.length;

    if (!storageAvailable) {
      status.textContent = 'Your browser could not save your commitment. Please enable browser storage to use Monday Manifest.';
    } else if (pending) {
      status.textContent = 'Complete your current commitment to create a new one.';
    } else if (waiting) {
      status.textContent = 'Your next commitment will be available on Monday.';
    } else {
      status.textContent = '';
    }

    tasksContainer.replaceChildren();
    if (commitment) {
      const task = document.createElement('div');
      task.classList.add('task');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = commitment.completed;
      checkbox.disabled = commitment.completed || !storageAvailable;
      checkbox.setAttribute('aria-label', 'Mark commitment as complete');
      checkbox.addEventListener('change', function () {
        if (!checkbox.checked || commitment.completed) return;
        if (!window.confirm('Mark this commitment as complete? This cannot be undone.')) {
          checkbox.checked = false;
          return;
        }
        if (save({ ...commitment, completed: true })) render();
        else checkbox.checked = false;
      });
      task.appendChild(checkbox);
      task.appendChild(document.createTextNode(commitment.text));
      tasksContainer.appendChild(task);
    }

    updateCountdown(now);
  }

  function updateCountdown(now) {
    const remaining = Math.max(0, nextMonday(now).getTime() - now.getTime());
    const seconds = Math.floor(remaining / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    countdown.textContent = `Time until next Monday: ${days} days, ${hours} hours, ${minutes} minutes, ${secs} seconds`;
  }

  addTaskBtn.addEventListener('click', function () {
    const text = taskInput.value.trim();
    const now = new Date();
    if (!storageAvailable || !text || (commitment && (!commitment.completed || now.getTime() < commitment.unlockAt))) return;
    if (save({ text, completed: false, unlockAt: nextMonday(now).getTime() })) {
      taskInput.value = '';
      render();
    }
  });

  taskInput.addEventListener('input', render);
  toggleCountdownBtn.addEventListener('click', function () {
    countdown.hidden = !countdown.hidden;
  });
  window.addEventListener('storage', function (event) {
    if (event.key === storageKey || event.key === null) window.location.reload();
  });
  render();
  let wasWaiting = !!(commitment && commitment.completed && Date.now() < commitment.unlockAt);
  setInterval(function () {
    const now = new Date();
    const waiting = !!(commitment && commitment.completed && now.getTime() < commitment.unlockAt);
    if (wasWaiting && !waiting) render();
    wasWaiting = waiting;
    updateCountdown(now);
  }, 1000);
});
