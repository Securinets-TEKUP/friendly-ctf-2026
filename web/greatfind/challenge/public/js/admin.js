const nav = document.getElementById('nav');
const greeting = document.getElementById('greeting');
const listEl = document.getElementById('pending-list');

const user = Auth.getUser();

if (!user) {
  window.location.href = '/login.html';
} else if (user.role !== 'admin') {
  window.location.href = '/';
}

nav.innerHTML = `
  <a href="/">Board</a>
  <span class="username">${escapeHtml(user.username)}</span>
  <button id="logout-btn">Log out</button>
`;

document.getElementById('logout-btn').addEventListener('click', () => {
  Auth.clearSession();
  window.location.href = '/';
});

greeting.textContent = `Hello, ${user.username}`;


function renderPending(post) {
  return `
    <li class="note pending">
      <p class="note-content">${escapeHtml(post.content)}</p>

      <div class="note-meta">
        <span class="note-author">
          ${escapeHtml(post.authorUsername)}
        </span>

    
      </div>
    </li>
  `;
}


async function loadPending() {
  try {
    const data = await api('/api/posts/pending');

    if (!data.posts.length) {
      listEl.innerHTML = `
        <li class="empty-state">
          Nothing waiting for review.
        </li>
      `;
      return;
    }

    listEl.innerHTML = data.posts
      .map(renderPending)
      .join('');

  } catch (err) {
    listEl.innerHTML = `
      <li class="empty-state">
        Couldn't load the queue right now.
      </li>
    `;
  }
}


if (user && user.role === 'admin') {
  loadPending();
}