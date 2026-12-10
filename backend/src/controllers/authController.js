const pool = require('../config/db');
const bcrypt = require('bcryptjs');

const registerStudent = async (req, res) => {
    try {
        const { first_name, last_name, email, password } = req.body;

        // Validate required fields
        if (![first_name, last_name, email, password].every(
            value => typeof value === 'string' && value.trim()
        )) {
            return res.status(400).json({
                message: 'All fields are required'
            });
        }

        if (password.length < 8 || Buffer.byteLength(password) > 72) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters and at most 72 bytes'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
            cleanEmail.length > 150 ||
            first_name.trim().length > 100 ||
            last_name.trim().length > 100) {
            return res.status(400).json({
                message: 'Invalid name or email'
            });
        }

        // Check if email already exists
        const [existingUsers] = await pool.query(
            'SELECT user_id FROM users WHERE email = ?',
            [cleanEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        // Hash the password
        const passwordHash = await bcrypt.hash(password, 12);

        // Insert student into database
        const [result] = await pool.query(
            `INSERT INTO users
            (first_name, last_name, email, password_hash, role)
            VALUES (?, ?, ?, ?, ?)`,
            [
                first_name.trim(),
                last_name.trim(),
                cleanEmail,
                passwordHash,
                'student'
            ]
        );

        res.status(201).json({
            status: 'success',
            message: 'Student registered successfully',
            user_id: result.insertId
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        console.error('Registration error:', error.message);

        res.status(500).json({
            status: 'error',
            message: 'Registration failed'
        });
    }
};

module.exports = { registerStudent };