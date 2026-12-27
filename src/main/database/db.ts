import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';
import fs from 'fs';

let dbInstance: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (dbInstance) return dbInstance;

  const userDataPath = app.getPath('userData');
  const dbDir = path.join(userDataPath, 'database');

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const dbPath = path.join(dbDir, 'nexus_launcher.db');
  dbInstance = new Database(dbPath);

  // Pragmas de alto rendimiento para SQLite
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');
  dbInstance.pragma('synchronous = NORMAL');
  dbInstance.pragma('temp_store = MEMORY');
  dbInstance.pragma('cache_size = -32000'); // 32MB caché en RAM
  dbInstance.pragma('mmap_size = 268435456'); // 256MB memory-mapped I/O

  return dbInstance;
}

export function initDatabase(): void {
  const db = getDatabase();

  db.exec(`
    CREATE TABLE IF NOT EXISTS platforms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      manufacturer TEXT,
      icon_path TEXT,
      default_emulator_path TEXT,
      default_emulator_args TEXT,
      ambient_music_path TEXT
    );

    CREATE TABLE IF NOT EXISTS games (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      platform_id TEXT NOT NULL,
      release_date TEXT,
      developer TEXT,
      publisher TEXT,
      description TEXT,
      rating REAL DEFAULT 0,
      is_favorite INTEGER DEFAULT 0,
      play_time_minutes INTEGER DEFAULT 0,
      last_played_at DATETIME,
      completion_status TEXT DEFAULT 'not_played',
      completed_at DATETIME,
      trailer_url TEXT,
      hltb_id INTEGER,
      hltb_main REAL,
      hltb_extra REAL,
      hltb_complete REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(platform_id) REFERENCES platforms(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS launch_configs (
      game_id TEXT PRIMARY KEY,
      executable_path TEXT NOT NULL,
      working_directory TEXT,
      arguments TEXT,
      custom_emulator_path TEXT,
      is_emulator INTEGER DEFAULT 0,
      FOREIGN KEY(game_id) REFERENCES games(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS game_media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id TEXT NOT NULL,
      media_type TEXT NOT NULL,
      local_path TEXT NOT NULL,
      remote_url TEXT,
      FOREIGN KEY(game_id) REFERENCES games(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS collection_games (
      collection_id TEXT NOT NULL,
      game_id TEXT NOT NULL,
      tier TEXT DEFAULT NULL,
      tier_order INTEGER DEFAULT 0,
      PRIMARY KEY (collection_id, game_id),
      FOREIGN KEY(collection_id) REFERENCES collections(id) ON DELETE CASCADE,
      FOREIGN KEY(game_id) REFERENCES games(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_games_platform ON games(platform_id);
    CREATE INDEX IF NOT EXISTS idx_games_favorite ON games(is_favorite);
    CREATE INDEX IF NOT EXISTS idx_games_title ON games(title COLLATE NOCASE);
    CREATE INDEX IF NOT EXISTS idx_game_media_type ON game_media(game_id, media_type);
    CREATE INDEX IF NOT EXISTS idx_game_media_covering ON game_media(game_id, media_type, local_path);
  `);

  // Migraciones automáticas para columnas nuevas en bases de datos existentes
  try {
    const columns = db.pragma('table_info(games)') as Array<{ name: string }>;
    const columnNames = new Set(columns.map((c) => c.name));

    if (!columnNames.has('completion_status')) {
      db.exec("ALTER TABLE games ADD COLUMN completion_status TEXT DEFAULT 'not_played'");
    }

    if (!columnNames.has('completed_at')) {
      db.exec("ALTER TABLE games ADD COLUMN completed_at DATETIME");
    }

    if (!columnNames.has('trailer_url')) {
      db.exec("ALTER TABLE games ADD COLUMN trailer_url TEXT");
    }

    if (!columnNames.has('hltb_id')) {
      db.exec("ALTER TABLE games ADD COLUMN hltb_id INTEGER");
    }
    if (!columnNames.has('hltb_main')) {
      db.exec("ALTER TABLE games ADD COLUMN hltb_main REAL");
    }
    if (!columnNames.has('hltb_extra')) {
      db.exec("ALTER TABLE games ADD COLUMN hltb_extra REAL");
    }
    if (!columnNames.has('hltb_complete')) {
      db.exec("ALTER TABLE games ADD COLUMN hltb_complete REAL");
    }

    db.exec("CREATE INDEX IF NOT EXISTS idx_games_completion_status ON games(completion_status)");

    // Migración para collection_games (tier list)
    const colGamesCols = db.pragma('table_info(collection_games)') as Array<{ name: string }>;
    const colGamesColNames = new Set(colGamesCols.map((c) => c.name));
    if (!colGamesColNames.has('tier')) {
      db.exec("ALTER TABLE collection_games ADD COLUMN tier TEXT DEFAULT NULL");
    }
    if (!colGamesColNames.has('tier_order')) {
      db.exec("ALTER TABLE collection_games ADD COLUMN tier_order INTEGER DEFAULT 0");
    }

    // Migración para platforms (ambient_music_path)
    const platformCols = db.pragma('table_info(platforms)') as Array<{ name: string }>;
    const platformColNames = new Set(platformCols.map((c) => c.name));
    if (!platformColNames.has('ambient_music_path')) {
      db.exec("ALTER TABLE platforms ADD COLUMN ambient_music_path TEXT DEFAULT NULL");
    }
  } catch (err) {
    console.warn('Advertencia ejecutando migración de games:', err);
  }

  // Sembrar plataformas predefinidas si no existen
  const seedPlatforms = [
    { id: 'pc', name: 'PC (Nativo)', manufacturer: 'Microsoft / PC' },
    { id: 'pc_steam', name: 'PC (Steam)', manufacturer: 'Valve' },
    { id: 'switch', name: 'Nintendo Switch', manufacturer: 'Nintendo' },
    { id: 'gamecube_wii', name: 'GameCube / Wii', manufacturer: 'Nintendo' },
    { id: 'n64', name: 'Nintendo 64', manufacturer: 'Nintendo' },
    { id: 'snes', name: 'Super Nintendo', manufacturer: 'Nintendo' },
    { id: 'gba', name: 'Game Boy Advance', manufacturer: 'Nintendo' },
    { id: 'nds', name: 'Nintendo DS', manufacturer: 'Nintendo' },
    { id: '3ds', name: 'Nintendo 3DS', manufacturer: 'Nintendo' },
    { id: 'wiiu', name: 'Wii U', manufacturer: 'Nintendo' },
    { id: 'ps1', name: 'PlayStation 1', manufacturer: 'Sony' },
    { id: 'ps2', name: 'PlayStation 2', manufacturer: 'Sony' },
    { id: 'ps3', name: 'PlayStation 3', manufacturer: 'Sony' },
    { id: 'psp', name: 'PlayStation Portable (PSP)', manufacturer: 'Sony' }
  ];

  const insertPlatform = db.prepare(`
    INSERT OR IGNORE INTO platforms (id, name, manufacturer)
    VALUES (@id, @name, @manufacturer)
  `);

  const tx = db.transaction(() => {
    for (const p of seedPlatforms) {
      insertPlatform.run(p);
    }
  });

  tx();
}

export function getSetting(key: string): string | null {
  const db = getDatabase();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

export function setSetting(key: string, value: string): void {
  const db = getDatabase();
  db.prepare(`
    INSERT INTO settings (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, value);
}

