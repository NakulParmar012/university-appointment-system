const pool = require('../config/db');

const getStaffAppointments = async (req, res) => {
    try {
        const staff_id = Number(req.params.staff_id);

        if (!Number.isSafeInteger(staff_id) || staff_id <= 0) {
            return res.status(400).json({
                message: 'Invalid staff ID'
            });
        }

        const [rows] = await pool.query(
            `SELECT
                ap.appointment_id,
                ap.student_id,
                ap.staff_id,
                ap.slot_id,
                ap.appointment_reason,
                ap.additional_notes,
                ap.status,
                u.first_name AS student_first_name,
                u.last_name AS student_last_name,
                DATE_FORMAT(a.slot_date, '%Y-%m-%d') AS slot_date,
                a.start_time,
                a.end_time
            FROM appointments ap
            JOIN users u
                ON ap.student_id = u.user_id
            JOIN availability_slots a
                ON ap.slot_id = a.slot_id
            WHERE ap.staff_id = ?
            ORDER BY a.slot_date, a.start_time`,
            [staff_id]
        );

        res.status(200).json({
            status: 'success',
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Staff appointments error:', error.message);

        res.status(500).json({
            message: 'Failed to retrieve staff appointments'
        });
    }
};

const updateAppointmentStatus = async (req, res) => {
    try {
        const appointment_id = Number(req.params.id);
        const { staff_id, status } = req.body;

        if (!Number.isSafeInteger(appointment_id) ||
            appointment_id <= 0 ||
            !Number.isSafeInteger(staff_id) ||
            staff_id <= 0) {
            return res.status(400).json({
                message: 'Invalid appointment or staff ID'
            });
        }

        const allowedStatuses = [
            'confirmed',
            'completed',
            'cancelled',
            'no_show'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid appointment status'
            });
        }

        const [result] = await pool.query(
            `UPDATE appointments ap
             JOIN availability_slots a
                 ON ap.slot_id = a.slot_id
             SET ap.status = ?
             WHERE ap.appointment_id = ?
             AND ap.staff_id = ?
             AND (
                (? = 'confirmed'
                 AND ap.status = 'pending'
                 AND TIMESTAMP(a.slot_date, a.start_time) > NOW())

                OR

                (? = 'cancelled'
                 AND ap.status IN ('pending', 'confirmed')
                 AND TIMESTAMP(a.slot_date, a.start_time) > NOW())

                OR

                (? IN ('completed', 'no_show')
                 AND ap.status = 'confirmed'
                 AND TIMESTAMP(a.slot_date, a.end_time) <= NOW())
             )`,
            [
                status,
                appointment_id,
                staff_id,
                status,
                status,
                status
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({
                message: 'Appointment status cannot be updated'
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Appointment status updated successfully',
            appointment_id,
            appointment_status: status
        });

    } catch (error) {
        console.error('Status update error:', error.message);

        res.status(500).json({
            message: 'Failed to update appointment status'
        });
    }
};

module.exports = {
    getStaffAppointments,
    updateAppointmentStatus
};