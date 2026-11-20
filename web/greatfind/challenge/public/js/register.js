const form = document.getElementById('register-form');
const errorBox = document.getElementById('error');

if (Auth.getToken()) {
  window.location.href = '/';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.classList.remove('show');

  const username = form.username.value.trim();
  const password = form.password.value;

  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    Auth.setSession(data.token, data.user);
    window.location.href = '/';
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.classList.add('show');
  }
});
