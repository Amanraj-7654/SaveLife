const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

// Get overall stats for Admin dashboard
router.get('/stats', authMiddleware, requireAdmin, async (req, res) => {
    try {
        const [users] = await pool.query('SELECT COUNT(*) as total FROM users WHERE role="donor"');
        const [requests] = await pool.query('SELECT COUNT(*) as pending FROM blood_requests WHERE status="pending"');
        const [donations] = await pool.query('SELECT COUNT(*) as total FROM donation_history');
        const [inventory] = await pool.query('SELECT SUM(units_available) as total_units FROM blood_inventory');

        res.json({
            donors: users[0].total,
            pending_requests: requests[0].pending,
            total_donations: donations[0].total,
            total_inventory: inventory[0].total_units || 0
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
