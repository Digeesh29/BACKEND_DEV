const express = require('express');
const router = express.Router();
const { getDB, saveDatabase } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { v4: uuid } = require('uuid');

router.get('/', authenticateToken, async (req, res) => {
    try {
        const db = await getDB();
        // admins see all tasks across all users, regular users see only their own
        const tasks = req.user.role === 'admin'
            ? db.prepare('SELECT * FROM tasks').all()
            : db.prepare('SELECT * FROM tasks WHERE user_id = ?').all(req.user.id);
        res.json({ tasks });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch tasks', details: error.message });
    }
});

router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const db = await getDB();
        const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
        
        if (!task) return res.status(404).json({ error: 'Task not found' });
        if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        
        res.json({ task });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch task' });
    }
});

router.post('/', authenticateToken, async (req, res) => {
    try {
        const { title, description = '', status = 'todo', priority = 'medium', due_date } = req.body;
        if (!title?.trim()) return res.status(400).json({ error: 'Title required' });

        const taskId = uuid();
        const db = await getDB();
        db.prepare(`
            INSERT INTO tasks (id, user_id, title, description, status, priority, due_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
            taskId,
            req.user.id,
            title.trim(),
            description?.trim() || null,
            status,
            priority,
            due_date || null
        );
        saveDatabase();

        const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
        res.status(201).json({ task });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create task' });
    }
});

router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const db = await getDB();
        const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
        
        if (!task) return res.status(404).json({ error: 'Task not found' });
        if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const updates = { updated_at: new Date().toISOString() };
        ['title', 'description', 'status', 'priority', 'due_date'].forEach(key => {
            if (req.body[key] !== undefined) updates[key] = req.body[key];
        });

        const setClauses = Object.keys(updates).map(k => `${k} = ?`).join(', ');
        const values = Object.values(updates);
        
        db.prepare(`UPDATE tasks SET ${setClauses} WHERE id = ?`)
            .run(...values, req.params.id);
        saveDatabase();

        const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
        res.json({ task: updated });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update task' });
    }
});

router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const db = await getDB();
        const task = db.prepare('SELECT id, user_id FROM tasks WHERE id = ?').get(req.params.id);
        
        if (!task) return res.status(404).json({ error: 'Task not found' });
        if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
        saveDatabase();
        res.json({ message: 'Task deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete task' });
    }
});

module.exports = router;
