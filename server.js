// 1. Import Tools
require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Sheet = require('./models/Sheet');

// 2. Create the server application
const app = express();
const PORT = 3000;

// --- MIDDLEWARE ---
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
// ------------------

// --- DATABASE CONNECTION ---
mongoose.connect(process.env.DATABASE_URL)
    .then(() => console.log('Successfully connected to the database! ✅'))
    .catch(err => console.error('Error connecting to the database:', err));
// -------------------------

// --- AUTHENTICATION MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.sendStatus(401);
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};
// -----------------------------

// --- API ENDPOINTS FOR USERS ---

// REGISTER a new user
app.post('/api/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required.' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ username, password: hashedPassword });
        await newUser.save();
        res.status(201).json({ message: 'User created successfully!' });
    } catch (error) {
        res.status(500).json({ message: 'Error registering user. Username might already exist.' });
    }
});

// LOGIN an existing user
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials.' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials.' });
        }
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
        res.json({ token });
    } catch (error) {
        console.error("Login Error:", error); // Add this line for more detailed server-side error logging
        res.status(500).json({ message: 'Server error during login.' });
    }
});

// --- PROTECTED API ENDPOINTS FOR SPREADSHEET DATA ---

// GET sheet data for the logged-in user
app.get('/api/sheets', authenticateToken, async (req, res) => {
    try {
        const sheetData = await Sheet.findOne({ userId: req.user.userId });
        if (!sheetData) {
            return res.json({});
        }
        res.json(sheetData.sheetsData);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching sheet data.' });
    }
});

// SAVE sheet data for the logged-in user
app.post('/api/sheets', authenticateToken, async (req, res) => {
    try {
        const dataToSave = req.body;
        await Sheet.findOneAndUpdate(
            { userId: req.user.userId },
            { sheetsData: dataToSave },
            { upsert: true, new: true }
        );
        res.status(200).json({ message: 'Data saved successfully!' });
    } catch (error) {
        res.status(500).json({ message: 'Error saving sheet data.' });
    }
});

// 4. Start the server
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});