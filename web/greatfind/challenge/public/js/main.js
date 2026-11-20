const nav = document.getElementById('nav');
const composerSlot = document.getElementById('composer-slot');
const feedEl = document.getElementById('feed');

function renderNav() {
  const user = Auth.getUser();

  if (!user) {
    nav.innerHTML = `<a href="/login.html">Log in</a><a href="/register.html">Sign up</a>`;
    return;
  }

  nav.innerHTML = `
    ${user.role === 'admin' ? '<a href="/admin.html">Admin</a>' : ''}
    <span class="username">${escapeHtml(user.username)}</span>
    <button id="logout-btn">Log out</button>
  `;

  document.getElementById('logout-btn').addEventListener('click', () => {
    Auth.clearSession();
    window.location.href = '/';
  });
}

function renderComposer() {
  const user = Auth.getUser();
  if (!user) {
    composerSlot.innerHTML = '';
    return;
  }

  composerSlot.innerHTML = `
    <div class="composer">
      <textarea id="note-input" maxlength="500" placeholder="Write a note…"></textarea>
      <div class="composer-footer">
        <span class="char-count" id="char-count">500 left</span>
        <button class="btn" id="post-btn">Post</button>
      </div>
    </div>
  `;

  const input = document.getElementById('note-input');
  const count = document.getElementById('char-count');
  const postBtn = document.getElementById('post-btn');

  input.addEventListener('input', () => {
    const left = 500 - input.value.length;
    count.textContent = `${left} left`;
    count.classList.toggle('over', left < 0);
  });

  postBtn.addEventListener('click', async () => {
    const content = input.value.trim();
    if (!content) return;

    postBtn.disabled = false;
    
  });
}

function showToast(message, isError = false) {
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed; bottom: 1.5rem; left: 50%; transform: translateX(-50%);
    background: ${isError ? '#A5453A' : '#2E4450'}; color: #fff;
    padding: 0.6rem 1.1rem; border-radius: 4px; font-size: 0.88rem;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 100;
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function renderNote(post) {
  return `
    <li class="note">
      <p class="note-content">${escapeHtml(post.content)}</p>
      <div class="note-meta">
        <span class="note-author">${escapeHtml(post.authorUsername)}</span>
      </div>
    </li>
  `;
}

async function loadFeed() {
  try {
    const data = await api('/api/posts');
    if (!data.posts.length) {
      feedEl.innerHTML = `<li class="empty-state">No notes yet. Be the first to write one.</li>`;
      return;
    }
    feedEl.innerHTML = data.posts.map(renderNote).join('');
  } catch (err) {
    feedEl.innerHTML = `<li class="empty-state">Couldn't load the board right now.</li>`;
  }
}

renderNav();
renderComposer();
loadFeed();
