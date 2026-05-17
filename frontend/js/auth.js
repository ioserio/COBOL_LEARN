// auth.js – maneja formularios de login y registro

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const errorEl = document.getElementById('error-msg');
      const btnText = document.getElementById('btn-text');
      const spinner = document.getElementById('btn-spinner');

      errorEl.textContent = '';
      btnText.textContent = 'Iniciando...';
      if (spinner) spinner.style.display = 'inline-block';

      try {
        const data = await apiPost('/auth/login', { email, password });
        localStorage.setItem('cobol_token', data.token);
        localStorage.setItem('cobol_user', JSON.stringify(data.user));
        window.location.href = '/dashboard.html';
      } catch (err) {
        errorEl.textContent = err.message;
      } finally {
        btnText.textContent = 'Iniciar Sesión';
        if (spinner) spinner.style.display = 'none';
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('username').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const password2 = document.getElementById('password2').value;
      const errorEl = document.getElementById('error-msg');
      const btnText = document.getElementById('btn-text');

      errorEl.textContent = '';
      if (password !== password2) {
        errorEl.textContent = 'Las contraseñas no coinciden';
        return;
      }

      btnText.textContent = 'Registrando...';
      try {
        const data = await apiPost('/auth/register', { username, email, password });
        localStorage.setItem('cobol_token', data.token);
        localStorage.setItem('cobol_user', JSON.stringify(data.user));
        window.location.href = '/dashboard.html';
      } catch (err) {
        errorEl.textContent = err.message;
      } finally {
        btnText.textContent = 'Crear Cuenta';
      }
    });
  }
});
