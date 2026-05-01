const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const authRouter = require('./routes/auth-router');
const tasksRouter = require('./routes/tasks-router');
const openApiSpec = require('./docs/openapi');

const app = express();

// Logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'ok'
    });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/debug', (req, res) => {
    const fs = require('fs');
    fs.appendFileSync(path.join(__dirname, 'debug-endpoint.log'), 'Debug endpoint called at ' + new Date().toISOString() + '\n');
    res.json({ message: 'debug endpoint works!' });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/tasks', tasksRouter);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Route not found'
    });
});

module.exports = app;