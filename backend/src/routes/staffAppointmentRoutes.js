const express = require('express');
const router = express.Router();

const {
    getStaffAppointments,
    updateAppointmentStatus
} = require('../controllers/staffAppointmentController');

router.get('/:staff_id', getStaffAppointments);

router.patch('/:id/status', updateAppointmentStatus);

module.exports = router;