// /js/auth.js

document.addEventListener('DOMContentLoaded', () => {
    
    // Redirect if already logged in
    const { isAuthenticated, role } = checkAuth();
    if (isAuthenticated) {
        window.location.href = role === 'admin' ? '/admin-dashboard.html' : '/donor-dashboard.html';
        return;
    }

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(loginForm);
            const data = Object.fromEntries(formData);
            
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Logging in...';

            try {
                const res = await fetchApi('/auth/login', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                
                // Store token and user
                localStorage.setItem('savalife_token', res.token);
                localStorage.setItem('savalife_role', res.role);
                localStorage.setItem('savalife_user', JSON.stringify(res.user));
                
                showToast('Login successful!');
                
                setTimeout(() => {
                    window.location.href = res.role === 'admin' ? '/admin-dashboard.html' : '/donor-dashboard.html';
                }, 1000);

            } catch (err) {
                // error toast handled in fetchApi
                submitBtn.disabled = false;
                submitBtn.textContent = 'Login';
            }
        });
    }

    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(registerForm);
            const data = Object.fromEntries(formData);
            
            const submitBtn = registerForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Registering...';

            try {
                await fetchApi('/auth/register', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                
                showToast('Registration successful! Please login.');
                
                setTimeout(() => {
                    window.location.href = '/login.html';
                }, 1500);

            } catch (err) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Register Account';
            }
        });
    }
});
