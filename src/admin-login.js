import { initIcons, showToast } from './utils.js';
import { supabase } from './supabase.js';

initIcons();

const loginForm = document.getElementById('login-form');
const loginBtnText = document.getElementById('login-text');
const loginLoader = document.getElementById('login-loader');

// Check if already logged in
(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
        window.location.href = '/admin/dashboard.html';
    }
})();

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    // UI Loading
    loginBtnText.classList.add('hidden');
    loginLoader.classList.remove('hidden');

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) throw error;

        showToast('Login successful! Redirecting...', 'success');
        setTimeout(() => {
            window.location.href = '/admin/dashboard.html';
        }, 1000);

    } catch (err) {
        showToast(err.message || 'Invalid credentials', 'error');
        loginBtnText.classList.remove('hidden');
        loginLoader.classList.add('hidden');
    }
});
