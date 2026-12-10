const pool = require('../config/db');

const bookAppointment = async (req, res) => {
    let connection;

    try {
        const {
            student_id,
            slot_id,
            appointment_reason,
            additional_notes
        } = req.body;

        // Validate input
        if (!Number.isSafeInteger(student_id) ||
            student_id <= 0 ||
            !Number.isSafeInteger(slot_id) ||
            slot_id <= 0 ||
            typeof appointment_reason !== 'string' ||
            !appointment_reason.trim() ||
            appointment_reason.trim().length > 255 ||
            (additional_notes != null &&
             typeof additional_notes !== 'string')) {
            return res.status(400).json({
                message: 'Invalid appointment details'
            });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Check student account
        const [students] = await connection.query(
            `SELECT user_id FROM users
             WHERE user_id = ?
             AND role = 'student'
             AND is_active = 1`,
            [student_id]
        );

        if (students.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: 'Student not found'
            });
        }

        // Check and lock the available slot
        const [slots] = await connection.query(
            `SELECT a.slot_id, a.staff_id
             FROM availability_slots a
             JOIN staff_profiles sp
                 ON a.staff_id = sp.staff_id
             JOIN users u
                 ON sp.user_id = u.user_id
             JOIN departments d
                 ON sp.department_id = d.department_id
             WHERE a.slot_id = ?
             AND a.is_available = 1
             AND u.is_active = 1
             AND d.is_active = 1
             AND TIMESTAMP(a.slot_date, a.start_time) > NOW()
             FOR UPDATE`,
            [slot_id]
        );

        if (slots.length === 0) {
            await connection.rollback();

            return res.status(409).json({
                message: 'Appointment slot is unavailable'
            });
        }

        // Check whether slot is already booked
        const [existing] = await connection.query(
            `SELECT appointment_id
             FROM appointments
             WHERE active_slot_id = ?
             FOR UPDATE`,
            [slot_id]
        );

        if (existing.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                message: 'Appointment slot is already booked'
            });
        }

        const staff_id = slots[0].staff_id;

        // Create appointment
        const [result] = await connection.query(
            `INSERT INTO appointments
             (student_id, staff_id, slot_id,
              appointment_reason, additional_notes, status)
             VALUES (?, ?, ?, ?, ?, 'pending')`,
            [
                student_id,
                staff_id,
                slot_id,
                appointment_reason.trim(),
                additional_notes || null
            ]
        );

        await connection.commit();

        res.status(201).json({
            status: 'success',
            message: 'Appointment booked successfully',
            appointment_id: result.insertId,
            appointment_status: 'pending'
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Appointment slot is already booked'
            });
        }

        console.error('Booking error:', error.message);

        res.status(500).json({
            message: 'Appointment booking failed'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

module.exports = { bookAppointment };