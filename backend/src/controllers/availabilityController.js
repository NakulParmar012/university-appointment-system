const pool = require('../config/db');

const getAvailableSlots = async (req, res) => {
    try {
        const { staff_id } = req.query;

        let query = `
            SELECT
                a.slot_id,
                a.staff_id,
                DATE_FORMAT(a.slot_date, '%Y-%m-%d') AS slot_date,
                a.start_time,
                a.end_time,
                a.is_available,
                u.first_name,
                u.last_name,
                sp.job_title
            FROM availability_slots a
            INNER JOIN staff_profiles sp
                ON a.staff_id = sp.staff_id
            INNER JOIN users u
                ON sp.user_id = u.user_id
            INNER JOIN departments d
                ON sp.department_id = d.department_id
            WHERE a.is_available = 1
            AND u.is_active = 1
            AND d.is_active = 1
            AND TIMESTAMP(a.slot_date, a.start_time) > NOW()
            AND NOT EXISTS (
                SELECT 1
                FROM appointments ap
                WHERE ap.active_slot_id = a.slot_id
            )
        `;

        const params = [];

        // Filter by staff member
        if (staff_id !== undefined) {
            if (!/^[1-9]\d*$/.test(String(staff_id)) ||
                !Number.isSafeInteger(Number(staff_id))) {
                return res.status(400).json({
                    message: 'Invalid staff ID'
                });
            }

            query += ' AND a.staff_id = ?';
            params.push(Number(staff_id));
        }

        query += ' ORDER BY a.slot_date, a.start_time';

        const [rows] = await pool.query(query, params);

        res.status(200).json({
            status: 'success',
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Availability error:', error.message);

        res.status(500).json({
            status: 'error',
            message: 'Failed to retrieve available slots'
        });
    }
};

module.exports = { getAvailableSlots };