// /js/donor.js

document.addEventListener('DOMContentLoaded', async () => {
    const auth = checkAuth();
    if (!auth.isAuthenticated || auth.role !== 'donor') {
        window.location.href = '/login.html';
        return;
    }

    const user = JSON.parse(localStorage.getItem('savalife_user') || '{}');
    const welcomeEl = document.getElementById('welcomeUser');
    const bgBadge = document.getElementById('bloodGroupBadge');

    if (welcomeEl) welcomeEl.textContent = `Welcome, ${user.name || 'Donor'}`;
    if (bgBadge) bgBadge.textContent = user.blood_group || 'Unknown';

    try {
        await Promise.all([
            loadProfile(),
            loadRequests(),
            loadAppointments()
        ]);
    } catch (err) {
        console.error(err);
    }
});

async function loadProfile() {
    try {
        const profile = await fetchApi('/auth/me');
        const container = document.getElementById('profileDetails');
        if (!container) return;

        container.innerHTML = `
            <p><strong>Email:</strong> ${profile.email}</p>
            <p><strong>Phone:</strong> ${profile.phone}</p>
            <p><strong>City:</strong> ${profile.city}</p>
            <p><strong>Address:</strong> ${profile.address}</p>
        `;
    } catch (err) {
        console.error("Failed to load profile", err);
    }
}

async function loadRequests() {
    try {
        const requests = await fetchApi('/requests');
        const tbody = document.getElementById('requestsTable');
        if (!tbody) return;

        if (requests.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center">No blood requests made.</td></tr>';
            return;
        }

        tbody.innerHTML = requests.slice(0, 5).map(req => {
            return `
                <tr>
                    <td>${req.patient_name}<br><small>${req.hospital_name}</small></td>
                    <td>${req.units_needed} unit(s) ${req.blood_group}</td>
                    <td><span class="badge ${req.status}">${req.status}</span></td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        console.error("Failed to load requests", err);
    }
}

async function loadAppointments() {
    try {
        const appointments = await fetchApi('/appointments');
        const tbody = document.getElementById('appointmentsTable');
        if (!tbody) return;

        if (appointments.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center">No appointments scheduled.</td></tr>';
            return;
        }

        tbody.innerHTML = appointments.map(app => {
            const dateStr = new Date(app.appointment_date).toLocaleString();
            let actionBtn = '';
            
            if (app.status === 'scheduled') {
                actionBtn = `<button class="btn btn-outline" style="padding:0.2rem 0.5rem; font-size: 0.8rem;" onclick="cancelAppointment(${app.id})">Cancel</button>`;
            }

            return `
                <tr>
                    <td>${dateStr}</td>
                    <td><span class="badge ${app.status}">${app.status}</span></td>
                    <td>${actionBtn}</td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        console.error("Failed to load appointments", err);
    }
}

async function cancelAppointment(id) {
    if (!confirm('Cancel this appointment?')) return;
    try {
        await fetchApi(`/appointments/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'cancelled' })
        });
        showToast('Appointment cancelled');
        loadAppointments();
    } catch (err) {
        // Handled in fetchApi
    }
}
