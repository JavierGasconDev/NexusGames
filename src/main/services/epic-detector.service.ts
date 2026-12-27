import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/db';

export class EpicDetectorService {
  private getManifestsPath(): string {
    if (process.platform === 'win32') {
      const programData = process.env.ProgramData || 'C:\\ProgramData';
      return path.join(programData, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests');
    }
    return '';
  }

  public detectAndImportGames(): number {
    const manifestsDir = this.getManifestsPath();
    if (!manifestsDir || !fs.existsSync(manifestsDir)) return 0;

    let files: string[] = [];
    try {
      files = fs.readdirSync(manifestsDir);
    } catch {
      return 0;
    }

    const db = getDatabase();
    let imported = 0;

    const tx = db.transaction(() => {
      // Asegurar existencia de plataforma Epic Games
      db.prepare(`
        INSERT OR IGNORE INTO platforms (id, name, manufacturer)
        VALUES ('pc_epic', 'PC (Epic Games)', 'Epic Games')
      `).run();

      for (const file of files) {
        if (!file.endsWith('.item')) continue;

        try {
          const fullPath = path.join(manifestsDir, file);
          const raw = fs.readFileSync(fullPath, 'utf-8');
          const item = JSON.parse(raw);

          // Filtramos títulos válidos
          const title = item.DisplayName;
          const appName = item.AppName;
          const launchExe = item.LaunchExecutable;

          if (!title || !appName) continue;

          // Protocolo oficial de Epic Games Launcher
          const epicUri = `com.epicgames.launcher://apps/${appName}?action=launch&silent=true`;

          const exists = db.prepare(
            'SELECT game_id FROM launch_configs WHERE executable_path = ?'
          ).get(epicUri);

          if (!exists) {
            const gameId = uuidv4();

            db.prepare(`
              INSERT OR IGNORE INTO games (id, title, platform_id)
              VALUES (?, ?, 'pc_epic')
            `).run(gameId, title);

            db.prepare(`
              INSERT INTO launch_configs (game_id, executable_path, is_emulator)
              VALUES (?, ?, 0)
            `).run(gameId, epicUri);

            imported++;
          }
        } catch {
          // Continuar si un archivo .item está corrupto
          continue;
        }
      }
    });

    tx();
    return imported;
  }
}

