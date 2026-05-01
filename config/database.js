const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const bcrypt = require('bcrypt');

const ADMIN_EMAIL = 'admin@taskmanager.com';
const ADMIN_PASSWORD = 'admin123';
const ADMIN_NAME = 'Admin';

const dbPath = path.join(__dirname, '..', process.env.DB_PATH || 'tasks.db');
let db = null;

async function initializeDatabase() {
    const SQL = await initSqlJs();
    
    let data = null;
    if (fs.existsSync(dbPath)) {
        data = fs.readFileSync(dbPath);
    }
    
    db = new SQL.Database(data);
    
    // Check if tables exist
    const result = db.exec("SELECT name FROM sqlite_master WHERE type='table' LIMIT 1");
    
    if (!result || result.length === 0) {
        console.log('Creating database schema...');
        db.run(`CREATE TABLE auth_users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name TEXT NOT NULL,
            role TEXT DEFAULT 'user',
            is_active INTEGER DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            last_login TEXT
        )`);

        db.run(`CREATE TABLE tasks (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            status TEXT DEFAULT 'todo',
            priority TEXT DEFAULT 'medium',
            due_date TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )`);
        
        saveDatabase();
    }

    // Seed default admin if not exists
    const adminExists = db.exec(`SELECT id FROM auth_users WHERE role = 'admin' LIMIT 1`);
    if (!adminExists || adminExists.length === 0) {
        const { v4: uuid } = require('uuid');
        const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
        db.run(
            `INSERT INTO auth_users (id, email, password_hash, full_name, role, is_active) VALUES (?, ?, ?, ?, 'admin', 1)`,
            [uuid(), ADMIN_EMAIL, passwordHash, ADMIN_NAME]
        );
        console.log(`Admin account created — email: ${ADMIN_EMAIL}  password: ${ADMIN_PASSWORD}`);
        saveDatabase();
    }

    return {
        prepare: (sql) => ({
            run: (...params) => {
                try {
                    const stmt = db.prepare(sql);
                    if (params.length) stmt.bind(params);
                    stmt.step();
                    stmt.free();
                    return { changes: db.getRowsModified() };
                } catch (err) {
                    console.error('[DB.run] Error:', err);
                    throw err;
                }
            },
            get: (...params) => {
                try {
                    const stmt = db.prepare(sql);
                    if (params.length) stmt.bind(params);
                    const result = stmt.step() ? stmt.getAsObject() : null;
                    stmt.free();
                    return result;
                } catch (err) {
                    console.error('[DB.get] Error:', err);
                    throw err;
                }
            },
            all: (...params) => {
                try {
                    const stmt = db.prepare(sql);
                    if (params.length) stmt.bind(params);
                    const rows = [];
                    while (stmt.step()) {
                        rows.push(stmt.getAsObject());
                    }
                    stmt.free();
                    return rows;
                } catch (err) {
                    console.error('[DB.all] Error:', err);
                    throw err;
                }
            }
        })
    };
}

function saveDatabase() {
    if (db) {
        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(dbPath, buffer);
    }
}

setInterval(saveDatabase, 5000);
process.on('exit', saveDatabase);
process.on('SIGINT', () => {
    saveDatabase();
    process.exit();
});

let dbInterface = null;

module.exports = {
    async getDB() {
        if (!dbInterface) {
            dbInterface = await initializeDatabase();
        }
        return dbInterface;
    },
    saveDatabase
};

