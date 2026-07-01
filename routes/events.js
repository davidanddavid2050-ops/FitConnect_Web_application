const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

const authenticate = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

const sendEmail = async (userEmail, userName, eventTitle, eventDate, eventLocation, action) => {
    try {
        const transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 587,
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
        const mailOptions = {
            from: `"FitConnect" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: `RSVP ${action}: ${eventTitle}`,
            html: `
                <h2>FitConnect RSVP Update</h2>
                <p>Hello ${userName},</p>
                <p>You have <strong>${action}</strong> the event: <strong>${eventTitle}</strong></p>
                <p><strong>Date:</strong> ${new Date(eventDate).toLocaleString()}</p>
                <p><strong>Location:</strong> ${eventLocation}</p>
                <p>Thank you for using FitConnect!</p>
            `
        };
        await transporter.sendMail(mailOptions);
        console.log('Email sent to:', userEmail);
    } catch (error) {
        console.error('Email error:', error.message);
    }
};

router.get('/', async (req, res) => {
    try {
        const events = await Event.find({ status: 'published' })
            .populate('organizer', 'username fullName')
            .sort({ date: 1 });
        res.json({ events });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const event = await Event.findById(req.params.id)
            .populate('organizer', 'username fullName')
            .populate('attendees', 'username fullName email');
        if (!event) return res.status(404).json({ error: 'Event not found' });
        res.json({ event });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', authenticate, async (req, res) => {
    try {
        const { title, description, type, date, location, capacity, price } = req.body;
        const event = new Event({
            title, description, type, date, location, capacity, price,
            organizer: req.userId
        });
        await event.save();
        res.status(201).json({ message: 'Event created', event });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/:id/join', authenticate, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ error: 'Event not found' });
        if (event.attendees.includes(req.userId)) {
            return res.status(400).json({ error: 'Already joined' });
        }
        if (event.attendees.length >= event.capacity) {
            return res.status(400).json({ error: 'Event is full' });
        }
        event.attendees.push(req.userId);
        await event.save();
        
        const User = require('../models/User');
        const user = await User.findById(req.userId);
        if (user) {
            await sendEmail(user.email, user.fullName, event.title, event.date, event.location, 'joined');
        }
        
        res.json({ message: 'Successfully joined event. Email sent!' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id/cancel', authenticate, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ error: 'Event not found' });
        const index = event.attendees.indexOf(req.userId);
        if (index === -1) {
            return res.status(400).json({ error: 'Not registered' });
        }
        event.attendees.splice(index, 1);
        await event.save();
        
        const User = require('../models/User');
        const user = await User.findById(req.userId);
        if (user) {
            await sendEmail(user.email, user.fullName, event.title, event.date, event.location, 'cancelled');
        }
        
        res.json({ message: 'RSVP cancelled. Email sent!' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/dashboard', authenticate, async (req, res) => {
    try {
        const attending = await Event.find({ attendees: req.userId })
            .populate('organizer', 'username fullName');
        const organized = await Event.find({ organizer: req.userId });
        res.json({
            attending,
            organized,
            totalAttending: attending.length,
            totalOrganized: organized.length
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;