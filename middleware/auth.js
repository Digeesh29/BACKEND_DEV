const jwt = require('jsonwebtoken');
const { getDB } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

const generateToken = (userId, email, role = 'user') =>
    jwt.sign({ userId, email, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

const authenticateToken = async (req, res, next) => {
    try {
        const authorizationHeader = req.headers.authorization || '';
        const token = authorizationHeader.startsWith('Bearer ')
            ? authorizationHeader.slice(7).trim()
            : null;

        if (!token) {
            return res.status(401).json({ error: 'Access token required' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        const db = await getDB();
        const user = db.prepare(
            'SELECT id, email, full_name, role, is_active FROM auth_users WHERE id = ?'
        ).get(decoded.userId);

        if (!user) {
            return res.status(401).json({ error: 'Invalid token or user not found' });
        }

        if (!user.is_active) {
            return res.status(403).json({ error: 'Account is inactive' });
        }

        req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            fullName: user.full_name
        };

        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired' });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: 'Invalid token' });
        }

        return res.status(500).json({ error: 'Authentication error' });
    }
};

const requireRole = (...allowedRoles) => (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            error: 'Authentication required'
        });
    }

    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            error: 'Insufficient permissions'
        });
    }

    return next();
};

module.exports = {
    generateToken,
    authenticateToken,
    requireRole,
    JWT_SECRET
};
