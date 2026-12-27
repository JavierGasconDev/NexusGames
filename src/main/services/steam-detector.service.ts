import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/db';

export class SteamDetectorService {
  private getSteamCommonPaths(): string[] {
    const paths: string[] = [];

    if (process.platform === 'win32') {
      const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
      const programFiles = process.env['ProgramFiles'] || 'C:\\Program Files';
      paths.push(path.join(programFilesX86, 'Steam', 'steamapps'));
      paths.push(path.join(programFiles, 'Steam', 'steamapps'));
      // Chequear discos D:, E: comunes
      ['D:', 'E:', 'F:'].forEach((drive) => {
        paths.push(path.join(`${drive}\\SteamLibrary`, 'steamapps'));
        paths.push(path.join(`${drive}\\Steam`, 'steamapps'));
      });
    } else if (process.platform === 'linux') {
      const home = process.env.HOME || '';
      paths.push(path.join(home, '.local', 'share', 'Steam', 'steamapps'));
      paths.push(path.join(home, '.steam', 'steam', 'steamapps'));
    } else if (process.platform === 'darwin') {
      const home = process.env.HOME || '';
      paths.push(path.join(home, 'Library', 'Application Support', 'Steam', 'steamapps'));
    }

    return paths.filter((p) => fs.existsSync(p));
  }

  private parseAcf(content: string): { appid?: string; name?: string; installdir?: string } {
    const appidMatch = content.match(/"appid"\s+"(\d+)"/i);
    const nameMatch = content.match(/"name"\s+"([^"]+)"/i);
    const installDirMatch = content.match(/"installdir"\s+"([^"]+)"/i);

    return {
      appid: appidMatch ? appidMatch[1] : undefined,
      name: nameMatch ? nameMatch[1] : undefined,
      installdir: installDirMatch ? installDirMatch[1] : undefined
    };
  }

  public detectAndImportGames(): number {
    const steamAppsPaths = this.getSteamCommonPaths();
    if (steamAppsPaths.length === 0) return 0;

    const db = getDatabase();
    let imported = 0;

    const tx = db.transaction(() => {
      for (const steamAppPath of steamAppsPaths) {
        let files: string[] = [];
        try {
          files = fs.readdirSync(steamAppPath);
        } catch {
          continue;
        }

        for (const file of files) {
          if (file.startsWith('appmanifest_') && file.endsWith('.acf')) {
            const fullPath = path.join(steamAppPath, file);
            let rawContent = '';
            try {
              rawContent = fs.readFileSync(fullPath, 'utf-8');
            } catch {
              continue;
            }

            const data = this.parseAcf(rawContent);

            // Ignorar redistributables y Steamworks tools
            if (!data.appid || !data.name || data.appid === '228980' || data.name.includes('Steamworks')) {
              continue;
            }

            const steamLaunchUri = `steam://rungameid/${data.appid}`;
            const exists = db.prepare(
              'SELECT game_id FROM launch_configs WHERE executable_path = ?'
            ).get(steamLaunchUri);

            if (!exists) {
              const gameId = uuidv4();

              db.prepare(`
                INSERT OR IGNORE INTO games (id, title, platform_id)
                VALUES (?, ?, 'pc_steam')
              `).run(gameId, data.name);

              db.prepare(`
                INSERT INTO launch_configs (game_id, executable_path, is_emulator)
                VALUES (?, ?, 0)
              `).run(gameId, steamLaunchUri);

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

