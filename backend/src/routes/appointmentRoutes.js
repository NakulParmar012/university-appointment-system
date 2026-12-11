const express = require('express');
const router = express.Router();

const {
    bookAppointment,
    getStudentAppointments,
    cancelAppointment
} = require('../controllers/appointmentController');

router.post('/', bookAppointment);

router.get('/student/:student_id', getStudentAppointments);

router.patch('/:id/cancel', cancelAppointment);

module.exports = router;