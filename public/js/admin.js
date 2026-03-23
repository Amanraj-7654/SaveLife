// /js/admin.js

document.addEventListener('DOMContentLoaded', async () => {
    const auth = checkAuth();
    if (!auth.isAuthenticated || auth.role !== 'admin') {
        window.location.href = '/login.html';
        return;
    }

    try {
        await Promise.all([
            loadStats(),
            loadRequests(),
            loadAppointments()
        ]);
    } catch (err) {
        console.error("Admin dashboard load error", err);
    }
});

async function loadStats() {
    try {
        const stats = await fetchApi('/admin/stats');
        const container = document.getElementById('adminStats');
        if (!container) return;

        container.innerHTML = `
            <div class="stat-card"><h2>${stats.donors}</h2><p>Registered Donors</p></div>
            <div class="stat-card"><h2>${stats.total_inventory}</h2><p>Blood Units (Total)</p></div>
            <div class="stat-card"><h2>${stats.pending_requests}</h2><p>Pending Requests</p></div>
            <div class="stat-card"><h2>${stats.total_donations}</h2><p>Total Donations</p></div>
        `;
    } catch (err) {
        console.error("Failed to load stats", err);
    }
}

async function loadRequests() {
    try {
        const requests = await fetchApi('/requests');
        const tbody = document.getElementById('adminRequestsTable');
        if (!tbody) return;

        if (requests.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">No blood requests found.</td></tr>';
            return;
        }

        tbody.innerHTML = requests.map(req => {
            const dateStr = new Date(req.created_at).toLocaleDateString();
            
            let actions = '';
            if (req.status === 'pending') {
                actions = `
                    <button class="btn btn-primary" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="updateRequestStatus(${req.id}, 'approved')">Approve</button>
                    <button class="btn btn-outline" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="updateRequestStatus(${req.id}, 'rejected')">Reject</button>
                `;
            }

            return `
                <tr>
                    <td>${dateStr}</td>
                    <td>${req.requester_name}<br><small>${req.requester_phone}</small></td>
                    <td>${req.patient_name}<br><small>${req.hospital_name}</small></td>
                    <td><strong>${req.units_needed} unit(s)</strong> of ${req.blood_group}</td>
                    <td><span class="badge ${req.status}">${req.status}</span></td>
                    <td>${actions}</td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        console.error("Failed to load requests", err);
    }
}

async function updateRequestStatus(id, status) {
    if (!confirm(`Are you sure you want to mark this request as ${status}?`)) return;
    try {
        await fetchApi(`/requests/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
        showToast(`Request ${status} successfully`);
        loadRequests(); // refresh table
        loadStats(); // refresh stats
    } catch (err) {
        // error toast handled in fetchApi
    }
}

async function loadAppointments() {
    try {
        const appointments = await fetchApi('/appointments');
        const tbody = document.getElementById('adminAppointmentsTable');
        if (!tbody) return;

        if (appointments.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">No appointments found.</td></tr>';
            return;
        }

        tbody.innerHTML = appointments.map(app => {
            const dateStr = new Date(app.appointment_date).toLocaleString();
            
            let actions = '';
            if (app.status === 'scheduled') {
                actions = `
                    <button class="btn btn-primary" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="updateAppointment(${app.id}, 'completed')">Mark Completed</button>
                `;
            }

            return `
                <tr>
                    <td>${dateStr}</td>
                    <td>${app.donor_name}<br><small>${app.phone || ''}</small></td>
                    <td><span class="badge" style="background:#333;color:#fff">${app.blood_group || 'N/A'}</span></td>
                    <td><span class="badge ${app.status}">${app.status}</span></td>
                    <td>${actions}</td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        console.error("Failed to load appointments", err);
    }
}

async function updateAppointment(id, status) {
    if (!confirm(`Mark appointment as ${status}? (This will update donor history and inventory)`)) return;
    try {
        await fetchApi(`/appointments/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
        showToast(`Appointment marked as ${status}`);
        loadAppointments();
        loadStats();
    } catch (err) {
        // Handled
    }
}
