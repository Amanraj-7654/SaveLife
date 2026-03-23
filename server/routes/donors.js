const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware } = require('../middleware/auth');

// Get list of donors with optional filters (blood_group, city)
router.get('/', authMiddleware, async (req, res) => {
    try {
        const { blood_group, city } = req.query;
        let query = 'SELECT id, name, blood_group, city, phone FROM users WHERE role = "donor"';
        const params = [];

        if (blood_group) {
            query += ' AND blood_group = ?';
            params.push(blood_group);
        }
        if (city) {
            query += ' AND city LIKE ?';
            params.push(`%${city}%`);
        }

        const [donors] = await pool.query(query, params);
        res.json(donors);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update current donor profile
router.put('/me', authMiddleware, async (req, res) => {
    try {
        const { name, blood_group, phone, city, address } = req.body;
        await pool.query(
            'UPDATE users SET name = ?, blood_group = ?, phone = ?, city = ?, address = ? WHERE id = ?',
            [name, blood_group, phone, city, address, req.user.id]
        );
        res.json({ message: 'Profile updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
