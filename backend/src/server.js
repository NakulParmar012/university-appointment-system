require('dotenv').config();

const express = require('express');
const cors = require('cors');
const pool = require('./config/db');
const staffRoutes = require('./routes/staffRoutes');
const authRoutes = require('./routes/authRoutes');
const availabilityRoutes = require('./routes/availabilityRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const staffAppointmentRoutes = require('./routes/staffAppointmentRoutes');


const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/staff', staffRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/staff-appointments', staffAppointmentRoutes);
app.get('/', (req, res) => {
    res.send('University Appointment Booking System API is running!');
});

app.get('/api/health', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT 1 AS db_connected');

        res.status(200).json({
            status: 'success',
            message: 'Node.js connected to MySQL successfully',
            database: rows[0].db_connected === 1
        });

    } catch (error) {
        console.error('Database error:', error.message);

        res.status(500).json({
            status: 'error',
            message: 'Database connection failed'
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});