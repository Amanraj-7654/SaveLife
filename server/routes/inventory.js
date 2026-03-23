const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

// Get all inventory
router.get('/', authMiddleware, async (req, res) => {
    try {
        const [inventory] = await pool.query('SELECT * FROM blood_inventory ORDER BY blood_group');
        res.json(inventory);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update specific blood group inventory (Admin only)
router.put('/:group', authMiddleware, requireAdmin, async (req, res) => {
    try {
        const { units_available } = req.body;
        // The blood group parameter might contain a plus symbol, meaning URLs look like /AB%2B
        const group = decodeURIComponent(req.params.group);

        await pool.query(
            'UPDATE blood_inventory SET units_available = ? WHERE blood_group = ?',
            [units_available, group]
        );
        res.json({ message: 'Inventory updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
