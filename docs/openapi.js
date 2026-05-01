module.exports = {
    openapi: '3.0.3',
    info: {
        title: 'Backend Developer Intern Assignment API',
        version: '1.0.0',
        description: 'REST API for authentication, role-based access, and task CRUD.'
    },
    servers: [
        {
            url: 'http://localhost:3000/api/v1'
        }
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT'
            }
        }
    },
    paths: {
        '/auth/register': {
            post: {
                summary: 'Register a user',
                responses: {
                    '201': { description: 'Registered' }
                }
            }
        },
        '/auth/login': {
            post: {
                summary: 'Login a user',
                responses: {
                    '200': { description: 'Logged in' }
                }
            }
        },
        '/tasks': {
            get: {
                summary: 'List tasks',
                security: [{ bearerAuth: [] }],
                responses: {
                    '200': { description: 'Task list' }
                }
            },
            post: {
                summary: 'Create task',
                security: [{ bearerAuth: [] }],
                responses: {
                    '201': { description: 'Task created' }
                }
            }
        }
    }
};