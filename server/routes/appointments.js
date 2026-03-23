const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

// Schedule an appointment
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { appointment_date, notes } = req.body;
        const [result] = await pool.query(
            'INSERT INTO appointments (donor_id, appointment_date, notes) VALUES (?, ?, ?)',
            [req.user.id, appointment_date, notes]
        );
        res.status(201).json({ message: 'Appointment scheduled', appointmentId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get user's appointments or all if admin
router.get('/', authMiddleware, async (req, res) => {
    try {
        let query = `
            SELECT a.*, u.name as donor_name, u.blood_group, u.phone
            FROM appointments a
            JOIN users u ON a.donor_id = u.id
        `;
        const params = [];

        if (req.user.role !== 'admin') {
            query += ' WHERE a.donor_id = ?';
            params.push(req.user.id);
        }

        query += ' ORDER BY a.appointment_date ASC';

        const [appointments] = await pool.query(query, params);
        res.json(appointments);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update appointment status (Admin: completed/cancelled, User: cancelled)
router.patch('/:id/status', authMiddleware, async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const appointmentId = req.params.id;
        const { status } = req.body; // 'completed' or 'cancelled'

        // Get appointment info
        const [apps] = await connection.query('SELECT donor_id FROM appointments WHERE id = ?', [appointmentId]);
        if (apps.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Not found' });
        }
        
        if (req.user.role !== 'admin' && apps[0].donor_id !== req.user.id) {
            await connection.rollback();
            return res.status(403).json({ error: 'Forbidden' });
        }

        await connection.query('UPDATE appointments SET status = ? WHERE id = ?', [status, appointmentId]);

        // If completed, add to donation_history and increment inventory by 1 unit
        if (status === 'completed' && req.user.role === 'admin') {
            await connection.query('INSERT INTO donation_history (donor_id, donation_date, location) VALUES (?, NOW(), ?)', 
                [apps[0].donor_id, 'SavaLife Center']);
            
            // Get user's blood group
            const [u] = await connection.query('SELECT blood_group FROM users WHERE id = ?', [apps[0].donor_id]);
            if (u.length > 0 && u[0].blood_group) {
                await connection.query('UPDATE blood_inventory SET units_available = units_available + 1 WHERE blood_group = ?', 
                    [u[0].blood_group]);
            }
        }

        await connection.commit();
        res.json({ message: `Appointment marked as ${status}` });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    } finally {
        connection.release();
    }
});

module.exports = router;
