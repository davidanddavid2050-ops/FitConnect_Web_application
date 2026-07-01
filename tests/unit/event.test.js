const mongoose = require('mongoose');
const Event = require('../../models/Event');
const User = require('../../models/User');

describe('Event Model Tests', () => {
    let testUser;

    beforeAll(async () => {
        const testDB = 'mongodb://localhost:27017/fitconnect_event_test';
        await mongoose.connect(testDB, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        
        testUser = new User({
            username: 'owner',
            email: 'owner@example.com',
            password: 'pass123',
            fullName: 'Event Owner'
        });
        await testUser.save();
        console.log('Event Test DB Connected');
    });

    afterEach(async () => {
        await Event.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
        console.log('Event Test DB Closed');
    });

    test('Should create an event with valid data', async () => {
        const event = new Event({
            title: 'Yoga Class',
            description: 'Relaxing yoga',
            type: 'yoga',
            date: new Date('2026-08-15T08:00:00Z'),
            location: 'Central Park',
            capacity: 20,
            price: 0,
            organizer: testUser._id
        });
        await event.save();
        expect(event.title).toBe('Yoga Class');
        expect(event.type).toBe('yoga');
        expect(event.organizer.toString()).toBe(testUser._id.toString());
    });
});