// /js/inventory.js

document.addEventListener('DOMContentLoaded', async () => {
    const auth = checkAuth();
    if (!auth.isAuthenticated) {
        window.location.href = '/login.html';
        return;
    }

    try {
        await loadInventory(auth.role);
    } catch (err) {
        console.error(err);
    }
});

async function loadInventory(role) {
    try {
        const inventory = await fetchApi('/inventory');
        const container = document.getElementById('inventoryContainer');
        if (!container) return;

        if (inventory.length === 0) {
            container.innerHTML = '<p class="text-center" style="grid-column: 1 / -1;">No inventory data found.</p>';
            return;
        }

        container.innerHTML = inventory.map(inv => {
            const lowStockStyle = inv.units_available < 10 ? 'color: var(--warning);' : '';
            const criticalStockStyle = inv.units_available < 5 ? 'color: var(--primary-red);' : '';
            
            let adminHtml = '';
            if (role === 'admin') {
                adminHtml = `
                    <div class="admin-controls" style="display:block;">
                        <input type="number" id="update_${inv.blood_group}" value="${inv.units_available}" class="form-control" style="width: 80px; display: inline-block; padding: 0.3rem;">
                        <button class="btn btn-outline" style="padding: 0.3rem 0.8rem; font-size: 0.9rem;" onclick="updateInventory('${inv.blood_group}')">Save</button>
                    </div>
                `;
            }

            return `
                <div class="inv-card" style="flex-direction: column; align-items: stretch;">
                    <div style="display:flex; justify-content: space-between; align-items: center; width: 100%;">
                        <div class="bg-label">${inv.blood_group}</div>
                        <div class="units" style="${lowStockStyle} ${criticalStockStyle}">${inv.units_available} <span style="font-size:1rem; font-weight:normal; color:var(--text-muted)">Units</span></div>
                    </div>
                    ${adminHtml}
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error("Failed to load inventory", err);
    }
}

async function updateInventory(bloodGroup) {
    const input = document.getElementById(`update_${bloodGroup}`);
    const units = parseInt(input.value, 10);
    
    if (isNaN(units) || units < 0) {
        showToast('Please enter a valid number', 'error');
        return;
    }

    try {
        // Need to encode blood_group because it contains '+' sign
        const encodedGroup = encodeURIComponent(bloodGroup);
        await fetchApi(`/inventory/${encodedGroup}`, {
            method: 'PUT',
            body: JSON.stringify({ units_available: units })
        });
        showToast(`Inventory updated for ${bloodGroup}`);
        
        const auth = checkAuth();
        loadInventory(auth.role);
    } catch (err) {
        // handled in fetchApi
    }
}
