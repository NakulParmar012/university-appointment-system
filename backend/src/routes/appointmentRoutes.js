const express = require('express');
const router = express.Router();

const {
    bookAppointment,
    getStudentAppointments
} = require('../controllers/appointmentController');

router.post('/', bookAppointment);

router.get('/student/:student_id', getStudentAppointments);

module.exports = router;