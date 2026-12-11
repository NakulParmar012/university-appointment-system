const pool = require('../config/db');

const getAllStaff = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                sp.staff_id,
                u.first_name,
                u.last_name,
                u.role,
                sp.job_title,
                sp.office_location,
                sp.bio,
                d.department_name
            FROM staff_profiles sp
            INNER JOIN users u
                ON sp.user_id = u.user_id
            INNER JOIN departments d
                ON sp.department_id = d.department_id
            WHERE u.is_active = 1
                AND d.is_active = 1
                AND u.role IN (
                    'lecturer',
                    'academic_advisor',
                    'support_staff'
                )
            ORDER BY u.first_name, u.last_name
        `);

        res.status(200).json({
            status: 'success',
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Staff API error:', error.message);

        res.status(500).json({
            status: 'error',
            message: 'Failed to retrieve staff'
        });
    }
};

module.exports = { getAllStaff };