const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();
const { getDB, saveDatabase } = require('../config/database');
const { generateToken, authenticateToken, requireRole } = require('../middleware/auth');
const { v4: uuid } = require('uuid');

const SALT_ROUNDS = 10;

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        const db = await getDB();
        const user = db.prepare('SELECT id, email, password_hash, full_name, role, is_active FROM auth_users WHERE email = ? AND is_active = 1')
            .get(email.toLowerCase().trim());

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        db.prepare('UPDATE auth_users SET last_login = ? WHERE id = ?')
            .run(new Date().toISOString(), user.id);
        saveDatabase();

        const { password_hash, ...userData } = user;
        const token = generateToken(user.id, user.email, user.role);
        
        res.json({ user: userData, token, tokenType: 'Bearer' });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

router.post('/register', async (req, res) => {
    try {
        const { email, password, full_name } = req.body;

        if (!email || !password || !full_name) {
            return res.status(400).json({ error: 'Email, password, and name required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be 6+ characters' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const db = await getDB();
        const existingUser = db.prepare('SELECT id FROM auth_users WHERE email = ?').get(normalizedEmail);

        if (existingUser) {
            return res.status(409).json({ error: 'Email already exists' });
        }

        const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
        const userId = uuid();

        db.prepare(`
            INSERT INTO auth_users (id, email, password_hash, full_name, role, is_active)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(userId, normalizedEmail, password_hash, full_name.trim(), 'user', 1);
        saveDatabase();

        const newUser = db.prepare('SELECT id, email, full_name, role FROM auth_users WHERE id = ?').get(userId);
        const token = generateToken(newUser.id, newUser.email, newUser.role);

        res.status(201).json({ user: newUser, token, tokenType: 'Bearer' });
    } catch (error) {
        res.status(500).json({ error: 'Registration failed' });
    }
});

router.get('/me', authenticateToken, async (req, res) => {
    try {
        const db = await getDB();
        const user = db.prepare('SELECT id, email, full_name, role FROM auth_users WHERE id = ?').get(req.user.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ user });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Admin: list all users
router.get('/admin/users', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const db = await getDB();
        const users = db.prepare('SELECT id, email, full_name, role, is_active, created_at, last_login FROM auth_users').all();
        res.json({ users });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Admin: change a user's role
router.patch('/admin/users/:id/role', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const { role } = req.body;
        if (!['user', 'admin'].includes(role)) {
            return res.status(400).json({ error: 'Role must be "user" or "admin"' });
        }

        const db = await getDB();
        const target = db.prepare('SELECT id FROM auth_users WHERE id = ?').get(req.params.id);
        if (!target) return res.status(404).json({ error: 'User not found' });

        db.prepare('UPDATE auth_users SET role = ?, updated_at = ? WHERE id = ?')
            .run(role, new Date().toISOString(), req.params.id);
        saveDatabase();

        const updated = db.prepare('SELECT id, email, full_name, role FROM auth_users WHERE id = ?').get(req.params.id);
        res.json({ user: updated });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Admin: toggle user active status
router.patch('/admin/users/:id/status', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const { is_active } = req.body;
        if (typeof is_active !== 'boolean' && is_active !== 0 && is_active !== 1) {
            return res.status(400).json({ error: 'is_active must be true or false' });
        }

        const db = await getDB();
        const target = db.prepare('SELECT id FROM auth_users WHERE id = ?').get(req.params.id);
        if (!target) return res.status(404).json({ error: 'User not found' });

        db.prepare('UPDATE auth_users SET is_active = ?, updated_at = ? WHERE id = ?')
            .run(is_active ? 1 : 0, new Date().toISOString(), req.params.id);
        saveDatabase();

        res.json({ message: `User ${is_active ? 'activated' : 'deactivated'}` });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;