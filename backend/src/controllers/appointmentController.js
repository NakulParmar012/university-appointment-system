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

const getStudentAppointments = async (req, res) => {
    try {
        const student_id = Number(req.params.student_id);

        if (!Number.isSafeInteger(student_id) || student_id <= 0) {
            return res.status(400).json({
                message: 'Invalid student ID'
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
                DATE_FORMAT(a.slot_date, '%Y-%m-%d') AS slot_date,
                a.start_time,
                a.end_time,
                u.first_name AS staff_first_name,
                u.last_name AS staff_last_name,
                sp.job_title,
                sp.office_location,
                d.department_name
            FROM appointments ap
            INNER JOIN availability_slots a
                ON ap.slot_id = a.slot_id
            INNER JOIN staff_profiles sp
                ON ap.staff_id = sp.staff_id
            INNER JOIN users u
                ON sp.user_id = u.user_id
            INNER JOIN departments d
                ON sp.department_id = d.department_id
            WHERE ap.student_id = ?
            ORDER BY a.slot_date DESC, a.start_time DESC`,
            [student_id]
        );

        res.status(200).json({
            status: 'success',
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Appointments error:', error.message);

        res.status(500).json({
            message: 'Failed to retrieve appointments'
        });
    }
};

const cancelAppointment = async (req, res) => {
    try {
        const appointment_id = Number(req.params.id);
        const { student_id } = req.body;

        // Validate IDs
        if (!Number.isSafeInteger(appointment_id) ||
            appointment_id <= 0 ||
            !Number.isSafeInteger(student_id) ||
            student_id <= 0) {
            return res.status(400).json({
                message: 'Invalid appointment or student ID'
            });
        }

        // Cancel the appointment
        const [result] = await pool.query(
            `UPDATE appointments ap
             JOIN availability_slots a
                 ON ap.slot_id = a.slot_id
             SET ap.status = 'cancelled'
             WHERE ap.appointment_id = ?
             AND ap.student_id = ?
             AND ap.status IN ('pending', 'confirmed')
             AND TIMESTAMP(a.slot_date, a.start_time) > NOW()`,
            [appointment_id, student_id]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({
                message: 'Appointment cannot be cancelled'
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Appointment cancelled successfully',
            appointment_id: appointment_id
        });

    } catch (error) {
        console.error('Cancellation error:', error.message);

        res.status(500).json({
            message: 'Failed to cancel appointment'
        });
    }
};

module.exports = {
    bookAppointment,
    getStudentAppointments,
    cancelAppointment
};