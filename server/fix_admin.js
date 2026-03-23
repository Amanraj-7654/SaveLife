const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function fixAdminPassword() {
    try {
        const pool = mysql.createPool({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || 'root',
            database: process.env.DB_NAME || 'blood_donation'
        });

        const newHash = await bcrypt.hash('admin123', 10);
        
        await pool.query(
            "UPDATE users SET password_hash = ? WHERE email = 'admin@savalife.com'",
            [newHash]
        );
        
        console.log("✅ Admin password successfully updated to 'admin123'");
        process.exit(0);
    } catch (err) {
        console.error("❌ Failed to update admin password:", err);
        process.exit(1);
    }
}

fixAdminPassword();
