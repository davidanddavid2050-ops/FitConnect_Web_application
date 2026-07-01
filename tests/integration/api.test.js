const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../../app');
const User = require('../../models/User');
const Event = require('../../models/Event');

// Increase timeout for tests
jest.setTimeout(30000);

describe('API Integration Tests', () => {
    beforeAll(async () => {
        await mongoose.connect('mongodb://localhost:27017/fitconnect_integration_test');
        console.log('Test DB Connected');
    });

    afterAll(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
        console.log('Test DB Closed');
    });

    beforeEach(async () => {
        await User.deleteMany({});
        await Event.deleteMany({});
    });

    test('GET /health should return status OK', async () => {
        const response = await request(app).get('/health');
        expect(response.statusCode).toBe(200);
        expect(response.body.status).toBe('OK');
        expect(response.body.time).toBeDefined();
    });

    test('POST /api/auth/register should create user', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'apitest',
                email: 'api@example.com',
                password: 'password123',
                fullName: 'API Test User'
            });
        
        expect(response.statusCode).toBe(201);
        expect(response.body.message).toBe('User created');
        expect(response.body.token).toBeDefined();
        expect(response.body.user.username).toBe('apitest');
        expect(response.body.user.email).toBe('api@example.com');
    });

    test('POST /api/auth/register should fail with existing email', async () => {
        // First create a user
        await request(app)
            .post('/api/auth/register')
            .send({
                username: 'existinguser',
                email: 'existing@example.com',
                password: 'password123',
                fullName: 'Existing User'
            });

        // Try to register with same email
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'newuser',
                email: 'existing@example.com',
                password: 'password456',
                fullName: 'New User'
            });
        
        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('User already exists');
    });

    test('POST /api/auth/login should authenticate user', async () => {
        // First register
        await request(app)
            .post('/api/auth/register')
            .send({
                username: 'logintest',
                email: 'login@example.com',
                password: 'password123',
                fullName: 'Login Test User'
            });

        // Then login
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'login@example.com',
                password: 'password123'
            });
        
        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Login successful');
        expect(response.body.token).toBeDefined();
        expect(response.body.user.username).toBe('logintest');
    });

    test('POST /api/auth/login should fail with wrong password', async () => {
        // First register
        await request(app)
            .post('/api/auth/register')
            .send({
                username: 'wrongpass',
                email: 'wrong@example.com',
                password: 'password123',
                fullName: 'Wrong Password User'
            });

        // Try login with wrong password
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'wrong@example.com',
                password: 'wrongpassword'
            });
        
        expect(response.statusCode).toBe(401);
        expect(response.body.error).toBe('Invalid credentials');
    });

    test('POST /api/events should create event for authenticated user', async () => {
        // First register and login
        const registerResponse = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'eventcreator',
                email: 'event@example.com',
                password: 'password123',
                fullName: 'Event Creator'
            });

        const token = registerResponse.body.token;

        // Create event
        const response = await request(app)
            .post('/api/events')
            .set('Authorization', `Bearer ${token}`)
            .send({
                title: 'Test Event',
                description: 'Test Description',
                type: 'yoga',
                date: new Date('2026-08-15T08:00:00Z').toISOString(),
                location: 'Test Location',
                capacity: 20,
                price: 0
            });
        
        expect(response.statusCode).toBe(201);
        expect(response.body.message).toBe('Event created');
        expect(response.body.event.title).toBe('Test Event');
    });

    test('GET /api/events should return list of events', async () => {
        // First create an event
        const registerResponse = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'eventviewer',
                email: 'viewer@example.com',
                password: 'password123',
                fullName: 'Event Viewer'
            });

        const token = registerResponse.body.token;

        await request(app)
            .post('/api/events')
            .set('Authorization', `Bearer ${token}`)
            .send({
                title: 'Public Event',
                description: 'Public Description',
                type: 'running',
                date: new Date('2026-08-20T10:00:00Z').toISOString(),
                location: 'Public Location',
                capacity: 30,
                price: 5
            });

        // Get events
        const response = await request(app).get('/api/events');
        expect(response.statusCode).toBe(200);
        expect(response.body.events).toBeDefined();
        expect(response.body.events.length).toBeGreaterThan(0);
    });
});