import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/db';
import { SUPPORTED_EMULATORS } from '../config/emulators';

export class ScannerService {
  public cleanGameTitle(fileName: string): string {
    const ext = path.extname(fileName);
    const baseName = path.basename(fileName, ext);
    return baseName
      .replace(/\(.*?\)/g, '')   // Remueve etiquetas como (USA), (En,Fr,De)
      .replace(/\[.*?\]/g, '')   // Remueve etiquetas como [!], [b1]
      .replace(/_/g, ' ')        // Reemplaza guiones bajos por espacios
      .replace(/\s+/g, ' ')      // Normaliza espacios
      .trim();
  }

  public async scanDirectory(directoryPath: string, platformId: string): Promise<number> {
    if (!fs.existsSync(directoryPath)) {
      throw new Error(`La ruta especificada no existe: ${directoryPath}`);
    }

    const emulatorProfile = SUPPORTED_EMULATORS.find((e) => e.platformId === platformId);
    
    // Mapeo de extensiones por plataforma para garantizar soporte incluso sin perfil de emulador
    const PLATFORM_EXTENSIONS: Record<string, string[]> = {
      nds: ['.nds', '.dsi', '.zip', '.7z'],
      gba: ['.gba', '.gb', '.gbc', '.zip', '.7z'],
      n64: ['.n64', '.z64', '.v64', '.zip', '.7z'],
      snes: ['.sfc', '.smc', '.zip', '.7z'],
      gamecube_wii: ['.iso', '.gcm', '.rvz', '.wbfs', '.ciso'],
      ps1: ['.cue', '.chd', '.iso', '.pbp', '.bin'],
      ps2: ['.iso', '.chd', '.bin', '.cso'],
      ps3: ['.iso', '.eboot.bin'],
      psp: ['.iso', '.cso', '.chd', '.pbp'],
      switch: ['.nsp', '.xci']
    };

    const extensions = emulatorProfile?.extensions || PLATFORM_EXTENSIONS[platformId] || ['.exe', '.lnk', '.bat', '.cmd'];

    const db = getDatabase();
    let addedCount = 0;

    const insertGame = db.prepare(`
      INSERT OR IGNORE INTO games (id, title, platform_id)
      VALUES (?, ?, ?)
    `);

    const insertLaunchConfig = db.prepare(`
      INSERT OR REPLACE INTO launch_configs (game_id, executable_path, is_emulator, arguments)
      VALUES (?, ?, ?, ?)
    `);

    const isEmulator = platformId !== 'pc' && platformId !== 'pc_steam';
    const launchArgs = emulatorProfile ? emulatorProfile.launchArgsTemplate : '"{rom}"';

    // Función recursiva para escanear carpetas y subcarpetas
    const getAllFiles = (dir: string): string[] => {
      let results: string[] = [];
      try {
        const list = fs.readdirSync(dir, { withFileTypes: true });
        for (const item of list) {
          const full = path.join(dir, item.name);
          if (item.isDirectory()) {
            results = results.concat(getAllFiles(full));
          } else if (item.isFile()) {
            results.push(full);
          }
        }
      } catch (err) {
        console.warn('Error leyendo directorio en escaneo:', dir, err);
      }
      return results;
    };

    const allFilePaths = getAllFiles(directoryPath);

    const tx = db.transaction(() => {
      for (const fullPath of allFilePaths) {
        const fileName = path.basename(fullPath);
        const ext = path.extname(fileName).toLowerCase();
        if (extensions.includes(ext)) {
          const cleanTitle = this.cleanGameTitle(fileName);

          // Verificar si la ruta ya está registrada
          const existing = db.prepare(
            'SELECT game_id FROM launch_configs WHERE executable_path = ?'
          ).get(fullPath);

          if (!existing) {
            const gameId = uuidv4();
            insertGame.run(gameId, cleanTitle, platformId);
            insertLaunchConfig.run(gameId, fullPath, isEmulator ? 1 : 0, launchArgs);
            addedCount++;
          }
        }
      }
    });

    tx();
    return addedCount;
  }
}

