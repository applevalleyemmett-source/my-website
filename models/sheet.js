const mongoose = require('mongoose');

const SheetSchema = new mongoose.Schema({
    // This creates a link to the User who owns this data
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // This must match the model name from User.js
        required: true,
        unique: true
    },
    // We use Mixed type because the data structure (sheets, headers) is complex and can change
    sheetsData: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    }
});

module.exports = mongoose.model('Sheet', SheetSchema);