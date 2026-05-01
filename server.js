require('dotenv').config();

const app = require('./app');
const { getDB } = require('./config/database');

const PORT = process.env.PORT || 3000;

// Initialize database before starting server
(async () => {
    try {
        await getDB();
        console.log('Database initialized');
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Failed to initialize database:', error);
        process.exit(1);
    }
})();
