require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/events', require('./routes/events'));

// Health check
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/health', (req, res) => {
    res.json({ status: 'OK', time: new Date().toISOString() });
});

// Connect to MongoDB and start server only if not in test environment
let server;

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fitconnect');
        console.log('MongoDB Connected');
        console.log('Email configured for:', process.env.EMAIL_USER);
        return true;
    } catch (err) {
        console.log('MongoDB Error:', err);
        return false;
    }
};

if (process.env.NODE_ENV !== 'test') {
    connectDB().then(() => {
        server = app.listen(3000, () => {
            console.log('Server running on port 3000');
            console.log('Open: http://localhost:3000');
        });
    });
}

// For testing: Export app and connectDB
module.exports = { app, connectDB, server };