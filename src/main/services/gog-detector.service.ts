import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/db';

export class GogDetectorService {
  private getGogStandardPaths(): string[] {
    const paths: string[] = [];

    if (process.platform === 'win32') {
      // Rutas de instalación por defecto de GOG Galaxy y GOG Games
      paths.push('C:\\GOG Games');
      const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
      paths.push(path.join(programFilesX86, 'GOG Galaxy', 'Games'));
      const programFiles = process.env['ProgramFiles'] || 'C:\\Program Files';
      paths.push(path.join(programFiles, 'GOG Galaxy', 'Games'));
      ['D:', 'E:', 'F:'].forEach((drive) => {
        paths.push(path.join(`${drive}\\GOG Games`));
      });
    }

    return paths.filter((p) => fs.existsSync(p));
  }

  public detectAndImportGames(): number {
    const gogPaths = this.getGogStandardPaths();
    if (gogPaths.length === 0) return 0;

    const db = getDatabase();
    let imported = 0;

    const tx = db.transaction(() => {
      db.prepare(`
        INSERT OR IGNORE INTO platforms (id, name, manufacturer)
        VALUES ('pc_gog', 'PC (GOG)', 'CD Projekt / GOG')
      `).run();

      for (const rootPath of gogPaths) {
        let gameFolders: fs.Dirent[] = [];
        try {
          gameFolders = fs.readdirSync(rootPath, { withFileTypes: true });
        } catch {
          continue;
        }

        for (const dir of gameFolders) {
          if (!dir.isDirectory()) continue;

          const gameDir = path.join(rootPath, dir.name);
          let gameFiles: string[] = [];
          try {
            gameFiles = fs.readdirSync(gameDir);
          } catch {
            continue;
          }

          // GOG crea archivos 'goggame-*.info' con el AppId y nombre del juego
          const infoFile = gameFiles.find((f) => f.startsWith('goggame-') && f.endsWith('.info'));
          let title = dir.name;
          let exePath = '';

          if (infoFile) {
            try {
              const raw = fs.readFileSync(path.join(gameDir, infoFile), 'utf-8');
              const data = JSON.parse(raw);
              if (data.name) title = data.name;
              if (data.gameId) {
                // Si existe el ID de GOG Galaxy, se puede lanzar con el protocolo o con el ejecutable
                const playTask = data.playTasks?.find((t: any) => t.isPrimary);
                if (playTask?.path) {
                  exePath = path.join(gameDir, playTask.path);
                }
              }
            } catch {}
          }

          // Si no se encontró en .info, buscar el .exe principal
          if (!exePath) {
            const exes = gameFiles.filter(
              (f) =>
                f.endsWith('.exe') &&
                !f.toLowerCase().includes('unins') &&
                !f.toLowerCase().includes('crash')
            );
            if (exes.length > 0) {
              exePath = path.join(gameDir, exes[0]);
            }
          }

          if (exePath && fs.existsSync(exePath)) {
            const exists = db.prepare(
              'SELECT game_id FROM launch_configs WHERE executable_path = ?'
            ).get(exePath);

            if (!exists) {
              const gameId = uuidv4();

              db.prepare(`
                INSERT OR IGNORE INTO games (id, title, platform_id)
                VALUES (?, ?, 'pc_gog')
              `).run(gameId, title);

              db.prepare(`
                INSERT INTO launch_configs (game_id, executable_path, is_emulator)
                VALUES (?, ?, 0)
              `).run(gameId, exePath);

              imported++;
            }
          }
        }
      }
    });

    tx();
    return imported;
  }
}

