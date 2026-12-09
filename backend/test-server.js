const express = require('express');

const app = express();

app.get('/', (req, res) => {
    res.send('Express is working!');
});

const server = app.listen(5001, () => {
    console.log('Test server running on port 5001');
});

console.log('Server listening:', server.listening);