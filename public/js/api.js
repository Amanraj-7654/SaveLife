const API_BASE = '/api';

// Utility to handle fetch calls with auth token
async function fetchApi(endpoint, options = {}) {
    const token = localStorage.getItem('savalife_token');
    
    const defaultHeaders = {
        'Content-Type': 'application/json',
    };

    if (token) {
        defaultHeaders['Authorization'] = `Bearer ${token}`;
    }

    const config = {
        ...options,
        headers: {
            ...defaultHeaders,
            ...options.headers,
        },
    };

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, config);
        const data = await response.json().catch(() => ({}));
        
        if (!response.ok) {
            throw new Error(data.error || 'Something went wrong');
        }
        return data;
    } catch (err) {
        showToast(err.message, 'error');
        throw err;
    }
}

// UI Toast Notification
function showToast(message, type = 'success') {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    toast.style.borderLeftColor = type === 'error' ? '#e63946' : '#2a9d8f';
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Authentication Check
function checkAuth() {
    const token = localStorage.getItem('savalife_token');
    const role = localStorage.getItem('savalife_role');
    return { isAuthenticated: !!token, role };
}

function logout() {
    localStorage.removeItem('savalife_token');
    localStorage.removeItem('savalife_role');
    localStorage.removeItem('savalife_user');
    window.location.href = '/login.html';
}

// Helper to render dynamic navlinks based on auth state
function renderNav() {
    const navRight = document.getElementById('nav-right');
    if (!navRight) return;

    const { isAuthenticated, role } = checkAuth();

    if (isAuthenticated) {
        const dashboardLink = role === 'admin' ? '/admin-dashboard.html' : '/donor-dashboard.html';
        navRight.innerHTML = `
            <a href="${dashboardLink}">Dashboard</a>
            <a href="/blood-inventory.html">Inventory</a>
            <a href="/find-donor.html">Find Donors</a>
            <a href="#" onclick="logout()" class="btn btn-outline" style="padding: 0.4rem 1rem">Logout</a>
        `;
    } else {
        navRight.innerHTML = `
            <a href="/login.html" class="btn btn-outline">Login</a>
            <a href="/register.html" class="btn btn-primary">Join as Donor</a>
        `;
    }
}

document.addEventListener('DOMContentLoaded', renderNav);
