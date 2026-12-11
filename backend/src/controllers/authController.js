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

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== 'string' || 
            typeof password !== 'string' ||
            !email.trim() || !password ||
            Buffer.byteLength(password) > 72) {
            return res.status(400).json({
                message: 'Invalid email or password'
            });
        }

        const [users] = await pool.query(
    `SELECT
        u.user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.password_hash,
        u.role,
        u.is_active,
        sp.staff_id
    FROM users u
    LEFT JOIN staff_profiles sp
        ON u.user_id = sp.user_id
    WHERE u.email = ?`,
    [email.trim().toLowerCase()]
);

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const user = users[0];

        if (user.is_active !== 1) {
            return res.status(401).json({
            message: 'Invalid email or password'
            });
        }

        const validPassword = await bcrypt.compare(
            password, user.password_hash
        );

        if (!validPassword) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Login successful',
            user: {
                user_id: user.user_id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                role: user.role,
                staff_id: user.staff_id
                }
            
        });
        
    } catch (error) {
        console.error('Login error:', error.message);

        res.status(500).json({
            status: 'error',
            message: 'Login failed'
        });
    }
};

module.exports = { registerStudent, loginUser };