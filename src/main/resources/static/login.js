document.getElementById('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const message  = document.getElementById('login-message');

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify({ username, password })
    });

    if (!res.ok) {
      message.textContent = 'Invalid username or password.';
      message.style.color = 'var(--danger)';
      return;
    }

    const user = await res.json();
    sessionStorage.setItem('username', user.username);
    sessionStorage.setItem('userid',   user.id);
    sessionStorage.setItem('userrole', user.role);

    if (user.role === 'admin') {
      window.location.href = 'admin.html';
    } else {
      window.location.href = 'dashboard.html';
    }
  } catch (err) {
    console.error(err);
    message.textContent = 'Network error — is the backend running on 8080?';
    message.style.color = 'var(--danger)';
  }
});
