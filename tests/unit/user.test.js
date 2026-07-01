const mongoose = require('mongoose');
const User = require('../../models/User');

describe('User Model Tests', () => {
    // Connect once before all tests
    beforeAll(async () => {
        const testDB = 'mongodb://localhost:27017/fitconnect_user_test';
        await mongoose.connect(testDB, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('User Test DB Connected');
    });

    // Clear data after each test
    afterEach(async () => {
        await User.deleteMany({});
    });

    // Disconnect after all tests
    afterAll(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
        console.log('User Test DB Closed');
    });

    test('Should create a user with valid data', async () => {
        const user = new User({
            username: 'testuser',
            email: 'test@example.com',
            password: 'password123',
            fullName: 'Test User'
        });
        await user.save();
        expect(user.username).toBe('testuser');
        expect(user.email).toBe('test@example.com');
        expect(user.fullName).toBe('Test User');
    });

    test('Should hash password before saving', async () => {
        const user = new User({
            username: 'hashuser',
            email: 'hash@example.com',
            password: 'mypassword',
            fullName: 'Hash User'
        });
        await user.save();
        expect(user.password).not.toBe('mypassword');
    });

    test('Should not save duplicate username', async () => {
        const user1 = new User({
            username: 'duplicate',
            email: 'user1@example.com',
            password: 'pass123',
            fullName: 'User One'
        });
        await user1.save();

        const user2 = new User({
            username: 'duplicate',
            email: 'user2@example.com',
            password: 'pass456',
            fullName: 'User Two'
        });

        await expect(user2.save()).rejects.toThrow();
    });

    test('Should compare password correctly', async () => {
        const user = new User({
            username: 'compareuser',
            email: 'compare@example.com',
            password: 'correctpassword',
            fullName: 'Compare User'
        });
        await user.save();

        const isMatch = await user.comparePassword('correctpassword');
        expect(isMatch).toBe(true);

        const isNotMatch = await user.comparePassword('wrongpassword');
        expect(isNotMatch).toBe(false);
    });
});