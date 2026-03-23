const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware, requireAdmin } = require('../middleware/auth');

// Create blood request (Donor/User)
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { blood_group, units_needed, hospital_name, patient_name, urgency } = req.body;
        
        const [result] = await pool.query(
            `INSERT INTO blood_requests (requester_user_id, blood_group, units_needed, hospital_name, patient_name, urgency)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [req.user.id, blood_group, units_needed, hospital_name, patient_name, urgency || 'normal']
        );
        res.status(201).json({ message: 'Request submitted', requestId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get user's requests OR all requests if Admin
router.get('/', authMiddleware, async (req, res) => {
    try {
        let query = `
            SELECT r.*, u.name as requester_name, u.phone as requester_phone 
            FROM blood_requests r
            JOIN users u ON r.requester_user_id = u.id
        `;
        const params = [];

        if (req.user.role !== 'admin') {
            query += ' WHERE r.requester_user_id = ?';
            params.push(req.user.id);
        }

        query += ' ORDER BY r.created_at DESC';

        const [requests] = await pool.query(query, params);
        res.json(requests);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Approve/Reject Request (Admin only)
router.patch('/:id/status', authMiddleware, requireAdmin, async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const requestId = req.params.id;
        const { status } = req.body; // 'approved' or 'rejected'

        if (!['approved', 'rejected'].includes(status)) {
            await connection.rollback();
            return res.status(400).json({ error: 'Invalid status' });
        }

        // Check request details if approving
        if (status === 'approved') {
            const [rows] = await connection.query('SELECT blood_group, units_needed FROM blood_requests WHERE id = ?', [requestId]);
            if (rows.length === 0) {
                await connection.rollback();
                return res.status(404).json({ error: 'Request not found' });
            }
            const reqData = rows[0];

            // Check inventory
            const [inv] = await connection.query('SELECT units_available FROM blood_inventory WHERE blood_group = ?', [reqData.blood_group]);
            if (inv.length === 0 || inv[0].units_available < reqData.units_needed) {
                await connection.rollback();
                return res.status(400).json({ error: 'Not enough blood in inventory' });
            }

            // Deduct from inventory
            await connection.query('UPDATE blood_inventory SET units_available = units_available - ? WHERE blood_group = ?', 
                [reqData.units_needed, reqData.blood_group]);
        }

        await connection.query('UPDATE blood_requests SET status = ? WHERE id = ?', [status, requestId]);

        await connection.commit();
        res.json({ message: `Request marked as ${status}` });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(500).json({ error: err.message || 'Server error' });
    } finally {
        connection.release();
    }
});

module.exports = router;
