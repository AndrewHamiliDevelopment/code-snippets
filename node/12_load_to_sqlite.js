/**
 * Load records into a SQLite database.
 * Python equivalent: python/12_load_to_sqlite.py
 *
 * Requires: npm install better-sqlite3
 * better-sqlite3 is synchronous and the most commonly used SQLite library in Node.js.
 */

require('./load-env');

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

function openDb(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  return new Database(dbPath);
}

function createTable(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      name      TEXT,
      address   TEXT,
      age       INTEGER,
      loaded_at TEXT
    )
  `);
}

function loadRows(db, rows) {
  const insert = db.prepare(`
    INSERT INTO customers (name, address, age, loaded_at)
    VALUES (@name, @address, @age, @loaded_at)
  `);

  const insertMany = db.transaction(records => {
    for (const record of records) insert.run(record);
  });

  insertMany(rows);
}

// --- run ---
const db = openDb('output/db/etl_demo.sqlite');
createTable(db);
loadRows(db, [{ name: 'John', address: 'Pasig', age: 21, loaded_at: '2026-04-29T08:00:00' }]);
console.log('Loaded 1 row into output/db/etl_demo.sqlite');
db.close();
