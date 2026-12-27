import { ipcMain, dialog, shell, app, BrowserWindow } from 'electron';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/db';
import { LauncherService } from '../services/launcher.service';
import { MetadataService } from '../services/metadata.service';
import { ScannerService } from '../services/scanner.service';
import { SteamDetectorService } from '../services/steam-detector.service';
import { EpicDetectorService } from '../services/epic-detector.service';
import { GogDetectorService } from '../services/gog-detector.service';
import { SteamGridDbService } from '../services/steamgriddb.service';
import { ConsoleMediaService } from '../services/console-media.service';
import { TrailerService } from '../services/trailer.service';
import { HltbService } from '../services/hltb.service';
import { YouTubeMusicService } from '../services/youtube-music.service';

export function registerIpcHandlers(): void {
  const launcher = new LauncherService();
  const metadata = new MetadataService();
  const steamGridDb = new SteamGridDbService();
  const consoleMedia = new ConsoleMediaService();
  const scanner = new ScannerService();
  const steamDetector = new SteamDetectorService();
  const epicDetector = new EpicDetectorService();
  const gogDetector = new GogDetectorService();
  const trailer = new TrailerService();
  const hltb = new HltbService();
  const youtubeMusic = new YouTubeMusicService();

  // Obtener plataformas registradas con sus imágenes de hardware asociadas
  ipcMain.handle('platforms:getAll', async () => {
    const db = getDatabase();
    const platforms: any[] = db.prepare('SELECT * FROM platforms ORDER BY name ASC').all();
    return platforms.map((p) => {
      const consoleImagePath = consoleMedia.getConsoleImagePath(p.id);
      return {
        ...p,
        console_image_path: consoleImagePath
      };
    });
  });

  // Obtener o descargar render de hardware de una consola
  ipcMain.handle('platforms:getConsoleImage', async (_, platformId: string) => {
    return consoleMedia.ensureConsoleImage(platformId);
  });

  // Configurar emulador por defecto para una plataforma
  ipcMain.handle('platforms:updateEmulator', async (_, { platformId, emulatorPath, emulatorArgs }) => {
    const db = getDatabase();
    db.prepare(`
      UPDATE platforms 
      SET default_emulator_path = ?, default_emulator_args = ?
      WHERE id = ?
    `).run(emulatorPath, emulatorArgs, platformId);
    return true;
  });

  // Obtener todos los juegos o filtrados por plataforma (consulta optimizada con GROUP BY y LEFT JOIN)
  ipcMain.handle('games:getAll', async (_, platformId?: string) => {
    const db = getDatabase();
    let query = `
      SELECT 
        g.id,
        g.title,
        g.release_date,
        g.developer,
        g.publisher,
        g.description,
        g.rating,
        g.is_favorite,
        g.play_time_minutes,
        g.last_played_at,
        COALESCE(g.completion_status, 'not_played') AS completion_status,
        g.completed_at,
        g.trailer_url,
        g.hltb_id,
        g.hltb_main,
        g.hltb_extra,
        g.hltb_complete,
        p.id AS platform_id,
        p.name AS platform_name,
        MAX(CASE WHEN gm.media_type = 'cover' THEN gm.local_path END) AS cover_path,
        MAX(CASE WHEN gm.media_type = 'boxart' THEN gm.local_path END) AS boxart_path,
        MAX(CASE WHEN gm.media_type = 'hero' THEN gm.local_path END) AS hero_path,
        MAX(CASE WHEN gm.media_type = 'logo' THEN gm.local_path END) AS logo_path,
        MAX(CASE WHEN gm.media_type = 'icon' THEN gm.local_path END) AS icon_path,
        MAX(CASE WHEN gm.media_type = 'theme_music' THEN gm.local_path END) AS music_path
      FROM games g
      JOIN platforms p ON g.platform_id = p.id
      LEFT JOIN game_media gm ON gm.game_id = g.id
    `;

    if (platformId && platformId !== 'all') {
      query += ` WHERE g.platform_id = ? GROUP BY g.id ORDER BY g.title ASC`;
      return db.prepare(query).all(platformId);
    }

    query += ` GROUP BY g.id ORDER BY g.title ASC`;
    return db.prepare(query).all();
  });

  // Obtener detalle individual de un juego (optimizado con JOIN)
  ipcMain.handle('games:getById', async (_, gameId: string) => {
    const db = getDatabase();
    const game = db.prepare(`
      SELECT 
        g.*,
        p.name AS platform_name,
        lc.executable_path,
        lc.arguments,
        lc.custom_emulator_path,
        lc.is_emulator,
        MAX(CASE WHEN gm.media_type = 'cover' THEN gm.local_path END) AS cover_path,
        MAX(CASE WHEN gm.media_type = 'boxart' THEN gm.local_path END) AS boxart_path,
        MAX(CASE WHEN gm.media_type = 'hero' THEN gm.local_path END) AS hero_path,
        MAX(CASE WHEN gm.media_type = 'logo' THEN gm.local_path END) AS logo_path,
        MAX(CASE WHEN gm.media_type = 'icon' THEN gm.local_path END) AS icon_path,
        MAX(CASE WHEN gm.media_type = 'theme_music' THEN gm.local_path END) AS music_path
      FROM games g
      JOIN platforms p ON g.platform_id = p.id
      LEFT JOIN launch_configs lc ON g.id = lc.game_id
      LEFT JOIN game_media gm ON gm.game_id = g.id
      WHERE g.id = ?
      GROUP BY g.id
    `).get(gameId);

    return game || null;
  });

  // Agregar juego manualmente (con soporte de autocompletado y carátula)
  ipcMain.handle('games:addManual', async (_, payload: {
    title: string;
    platformId: string;
    executablePath: string;
    isEmulator: boolean;
    arguments?: string;
    description?: string;
    releaseDate?: string;
    rating?: number;
    coverImageUrl?: string;
  }) => {
    const db = getDatabase();
    const gameId = uuidv4();

    db.transaction(() => {
      db.prepare(`
        INSERT INTO games (id, title, platform_id, description, release_date, rating)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        gameId,
        payload.title,
        payload.platformId,
        payload.description || '',
        payload.releaseDate || null,
        payload.rating || 0
      );

      db.prepare(`
        INSERT INTO launch_configs (game_id, executable_path, is_emulator, arguments)
        VALUES (?, ?, ?, ?)
      `).run(gameId, payload.executablePath || '', payload.isEmulator ? 1 : 0, payload.arguments || '');
    })();

    // Descargar carátula en segundo plano si se seleccionó en el autocompletado
    if (payload.coverImageUrl) {
      try {
        await metadata.downloadCover(gameId, payload.coverImageUrl);
      } catch (err: any) {
        console.warn('No se pudo descargar la carátula seleccionada:', err.message);
      }
    }

    return { success: true, gameId };
  });

  // Eliminar juego
  ipcMain.handle('games:delete', async (_, gameId: string) => {
    const db = getDatabase();
    db.prepare('DELETE FROM games WHERE id = ?').run(gameId);
    return true;
  });

  // Marcar / Desmarcar favorito
  ipcMain.handle('games:toggleFavorite', async (_, gameId: string) => {
    const db = getDatabase();
    db.prepare(`
      UPDATE games 
      SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END 
      WHERE id = ?
    `).run(gameId);
    return true;
  });

  // Cambiar estado de progreso del juego (not_played, playing, completed, mastered, abandoned)
  ipcMain.handle('games:setCompletionStatus', async (_, { gameId, status }: { gameId: string; status: string }) => {
    const db = getDatabase();
    const isFinished = status === 'completed' || status === 'mastered';
    const nowIso = isFinished ? new Date().toISOString() : null;

    db.prepare(`
      UPDATE games 
      SET completion_status = ?,
          completed_at = CASE 
            WHEN ? IN ('completed', 'mastered') THEN COALESCE(completed_at, ?)
            ELSE NULL
          END
      WHERE id = ?
    `).run(status, status, nowIso, gameId);

    return true;
  });

  // Guardar URL o ID de tráiler de un juego
  ipcMain.handle('games:setTrailerUrl', async (_, { gameId, trailerUrl }: { gameId: string; trailerUrl: string | null }) => {
    const db = getDatabase();
    db.prepare('UPDATE games SET trailer_url = ? WHERE id = ?').run(trailerUrl || null, gameId);
    return true;
  });

  // Guardar puntuación de un juego
  ipcMain.handle('games:setRating', async (_, { gameId, rating }: { gameId: string; rating: number }) => {
    const db = getDatabase();
    const clamped = Math.max(0, Math.min(5, rating));
    db.prepare('UPDATE games SET rating = ? WHERE id = ?').run(clamped, gameId);
    return true;
  });

  // Buscar tráilers en YouTube
  ipcMain.handle('games:searchTrailer', async (_, { title, platformName }: { title: string; platformName?: string }) => {
    return await trailer.searchTrailers(title, platformName);
  });

  // Notificar al renderer cuando una sesión de juego inicia o finaliza
  launcher.onSessionChange((session) => {
    BrowserWindow.getAllWindows().forEach((win) => {
      if (!win.isDestroyed()) {
        win.webContents.send('games:session-changed', session);
      }
    });
  });

  // Lanzar juego
  ipcMain.handle('launcher:start', async (_, gameId: string) => {
    return await launcher.launchGame(gameId);
  });

  // Obtener sesión activa actual
  ipcMain.handle('launcher:getActiveSession', async () => {
    return launcher.getActiveSession();
  });

  // Terminar proceso de juego en ejecución
  ipcMain.handle('launcher:killGame', async (_, gameId: string) => {
    return launcher.killGame(gameId);
  });

  // Diálogo para seleccionar carpetas
  ipcMain.handle('dialog:selectFolder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory']
    });
    return result.canceled ? null : result.filePaths[0];
  });

  // Diálogo para seleccionar archivos (.exe, .iso, etc.)
  ipcMain.handle('dialog:selectFile', async (_, extensions?: string[]) => {
    const filters = extensions && extensions.length > 0
      ? [{ name: 'Juegos / Archivos', extensions: extensions.map(e => e.replace('.', '')) }]
      : undefined;

    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters
    });
    return result.canceled ? null : result.filePaths[0];
  });

  // Escanear carpeta de ROMs o juegos
  ipcMain.handle('scanner:run', async (_, { folderPath, platformId }) => {
    return await scanner.scanDirectory(folderPath, platformId);
  });

  // Detección automática de Steam
  ipcMain.handle('steam:import', async () => {
    return steamDetector.detectAndImportGames();
  });

  // Detección automática de Epic Games
  ipcMain.handle('epic:import', async () => {
    return epicDetector.detectAndImportGames();
  });

  // Detección automática de GOG
  ipcMain.handle('gog:import', async () => {
    return gogDetector.detectAndImportGames();
  });

  // Detección masiva de todas las tiendas de PC (Steam + Epic Games + GOG)
  ipcMain.handle('stores:importAll', async () => {
    const steam = steamDetector.detectAndImportGames();
    const epic = epicDetector.detectAndImportGames();
    const gog = gogDetector.detectAndImportGames();
    return {
      steam,
      epic,
      gog,
      total: steam + epic + gog
    };
  });

  // Actualizar configuración de ejecución de un juego
  ipcMain.handle('games:updateLaunchConfig', async (_, { gameId, executablePath, arguments: args, customEmulatorPath, isEmulator }) => {
    const db = getDatabase();
    const cleanPath = (executablePath || '').trim();
    let isEmuVal = 0;
    if (isEmulator !== undefined) {
      isEmuVal = isEmulator ? 1 : 0;
    } else {
      isEmuVal = /\.(exe|bat|cmd|lnk)$/i.test(cleanPath) ? 0 : 1;
    }

    db.prepare(`
      UPDATE launch_configs
      SET executable_path = ?, arguments = ?, custom_emulator_path = ?, is_emulator = ?
      WHERE game_id = ?
    `).run(cleanPath, args || '', customEmulatorPath || null, isEmuVal, gameId);
    return true;
  });

  // Configurar clave de API de RAWG
  ipcMain.handle('settings:setRawgKey', async (_, key: string) => {
    metadata.setApiKey(key);
    return true;
  });

  // IGDB (Twitch): Obtener credenciales guardadas en config
  ipcMain.handle('igdb:getCredentials', async () => {
    return metadata.getIgdbCredentials();
  });

  // IGDB (Twitch): Guardar y aplicar nuevas credenciales
  ipcMain.handle('igdb:setCredentials', async (_, payload: { clientId: string; clientSecret: string }) => {
    metadata.setIgdbCredentials(payload.clientId, payload.clientSecret);
    return true;
  });

  // SteamGridDB: Clave de API
  ipcMain.handle('steamgriddb:getApiKey', async () => {
    return steamGridDb.getApiKey();
  });

  ipcMain.handle('steamgriddb:setApiKey', async (_, key: string) => {
    steamGridDb.setApiKey(key);
    return true;
  });

  // SteamGridDB: Búsqueda de juegos
  ipcMain.handle('steamgriddb:search', async (_, query: string) => {
    return await steamGridDb.searchGames(query);
  });

  // SteamGridDB: Obtener todos los recursos visuales (carátulas, heroes, logos, iconos)
  ipcMain.handle('steamgriddb:getAssets', async (_, sgdbGameId: number) => {
    return await steamGridDb.getGameAssets(sgdbGameId);
  });

  // SteamGridDB: Descargar y aplicar recurso visual a un juego
  ipcMain.handle('steamgriddb:applyAsset', async (_, payload: {
    gameId: string;
    assetType: 'cover' | 'hero' | 'logo' | 'icon';
    imageUrl: string;
  }) => {
    return await steamGridDb.downloadAndApplyAsset(payload.gameId, payload.assetType, payload.imageUrl);
  });

  // SteamGridDB: Eliminar recurso visual
  ipcMain.handle('steamgriddb:removeAsset', async (_, payload: {
    gameId: string;
    assetType: 'cover' | 'hero' | 'logo' | 'icon';
  }) => {
    return await steamGridDb.removeAsset(payload.gameId, payload.assetType);
  });

  // Búsqueda en RAWG
  ipcMain.handle('metadata:search', async (_, query: string) => {
    return await metadata.searchGame(query);
  });

  // Sincronización y descarga de metadatos de RAWG
  ipcMain.handle('metadata:sync', async (_, { gameId, rawgId }) => {
    return await metadata.syncGameDetails(gameId, rawgId);
  });

  // Renombrar título de un juego manualmente
  ipcMain.handle('games:updateTitle', async (_, { gameId, title }: { gameId: string; title: string }) => {
    const db = getDatabase();
    db.prepare('UPDATE games SET title = ? WHERE id = ?').run(title.trim(), gameId);
    return true;
  });

  // Guardar carátula con marco / Boxart manual para un juego
  ipcMain.handle('games:setCustomBoxart', async (_, { gameId, filePath, fileBuffer, fileName }: {
    gameId: string;
    filePath?: string;
    fileBuffer?: ArrayBuffer;
    fileName?: string;
  }) => {
    try {
      const userDataPath = app.getPath('userData');
      const boxartDir = path.join(userDataPath, 'media', 'boxarts');
      if (!fs.existsSync(boxartDir)) {
        fs.mkdirSync(boxartDir, { recursive: true });
      }

      const ext = filePath ? path.extname(filePath) : (fileName ? path.extname(fileName) : '.png');
      const targetFilename = `${gameId}_boxart${ext || '.png'}`;
      const targetPath = path.join(boxartDir, targetFilename);

      if (filePath && fs.existsSync(filePath)) {
        fs.copyFileSync(filePath, targetPath);
      } else if (fileBuffer) {
        fs.writeFileSync(targetPath, Buffer.from(fileBuffer));
      } else {
        return null;
      }

      const db = getDatabase();
      const existing = db.prepare(
        "SELECT id FROM game_media WHERE game_id = ? AND media_type = 'boxart'"
      ).get(gameId) as { id: number } | undefined;

      if (existing) {
        db.prepare("UPDATE game_media SET local_path = ? WHERE id = ?").run(targetPath, existing.id);
      } else {
        db.prepare(
          "INSERT INTO game_media (game_id, media_type, local_path) VALUES (?, 'boxart', ?)"
        ).run(gameId, targetPath);
      }

      return targetPath;
    } catch (err) {
      console.error('Error guardando boxart manual:', err);
      return null;
    }
  });

  // Configurar o guardar música temática de un juego
  ipcMain.handle('games:setCustomMusic', async (_, payload: {
    gameId: string;
    filePath?: string;
    fileBuffer?: ArrayBuffer;
    fileName?: string;
    remoteUrl?: string;
  }) => {
    try {
      const userDataPath = app.getPath('userData');
      const musicDir = path.join(userDataPath, 'media', 'music');
      if (!fs.existsSync(musicDir)) {
        fs.mkdirSync(musicDir, { recursive: true });
      }

      let finalPath = '';
      const remoteUrl = payload.remoteUrl?.trim() || null;

      if (payload.filePath && fs.existsSync(payload.filePath)) {
        const ext = path.extname(payload.filePath) || '.mp3';
        const targetFilename = `${payload.gameId}_theme${ext}`;
        const targetPath = path.join(musicDir, targetFilename);
        fs.copyFileSync(payload.filePath, targetPath);
        finalPath = targetPath;
      } else if (payload.fileBuffer) {
        const ext = payload.fileName ? path.extname(payload.fileName) : '.mp3';
        const targetFilename = `${payload.gameId}_theme${ext || '.mp3'}`;
        const targetPath = path.join(musicDir, targetFilename);
        fs.writeFileSync(targetPath, Buffer.from(payload.fileBuffer));
        finalPath = targetPath;
      } else if (remoteUrl) {
        finalPath = remoteUrl;
      } else {
        return { success: false, error: 'No se proporcionó archivo ni enlace' };
      }

      const db = getDatabase();
      const existing = db.prepare(
        "SELECT id, local_path FROM game_media WHERE game_id = ? AND media_type = 'theme_music'"
      ).get(payload.gameId) as { id: number; local_path: string } | undefined;

      // Si había un archivo local previo diferente, limpiarlo del disco
      if (existing && existing.local_path && existing.local_path !== finalPath && existing.local_path.startsWith(musicDir)) {
        try {
          if (fs.existsSync(existing.local_path)) {
            fs.unlinkSync(existing.local_path);
          }
        } catch {}
      }

      if (existing) {
        db.prepare(
          "UPDATE game_media SET local_path = ?, remote_url = ? WHERE id = ?"
        ).run(finalPath, remoteUrl, existing.id);
      } else {
        db.prepare(
          "INSERT INTO game_media (game_id, media_type, local_path, remote_url) VALUES (?, 'theme_music', ?, ?)"
        ).run(payload.gameId, finalPath, remoteUrl);
      }

      return { success: true, musicPath: finalPath };
    } catch (err: any) {
      console.error('Error guardando música temática:', err);
      return { success: false, error: err.message };
    }
  });

  // Eliminar música temática de un juego
  ipcMain.handle('games:removeCustomMusic', async (_, gameId: string) => {
    try {
      const db = getDatabase();
      const userDataPath = app.getPath('userData');
      const musicDir = path.join(userDataPath, 'media', 'music');

      const existing = db.prepare(
        "SELECT id, local_path FROM game_media WHERE game_id = ? AND media_type = 'theme_music'"
      ).get(gameId) as { id: number; local_path: string } | undefined;

      if (existing) {
        if (existing.local_path && existing.local_path.startsWith(musicDir)) {
          try {
            if (fs.existsSync(existing.local_path)) {
              fs.unlinkSync(existing.local_path);
            }
          } catch {}
        }
        db.prepare("DELETE FROM game_media WHERE id = ?").run(existing.id);
      }

      return { success: true };
    } catch (err: any) {
      console.error('Error eliminando música temática:', err);
      return { success: false, error: err.message };
    }
  });

  // Buscar temas musicales / OST en YouTube
  ipcMain.handle('games:searchYouTubeMusic', async (_, payload: {
    gameTitle: string;
    customQuery?: string;
    platformName?: string;
  }) => {
    return await youtubeMusic.searchMusic(payload.gameTitle, payload.customQuery, payload.platformName);
  });

  // Descargar audio de YouTube y asociarlo al juego
  ipcMain.handle('games:downloadYouTubeMusic', async (_, payload: {
    gameId: string;
    videoId: string;
  }) => {
    const res = await youtubeMusic.downloadAudio(payload.gameId, payload.videoId);
    if (!res.success || !res.filePath) {
      return res;
    }

    const db = getDatabase();
    const remoteUrl = `https://www.youtube.com/watch?v=${payload.videoId}`;
    const existing = db.prepare(
      "SELECT id FROM game_media WHERE game_id = ? AND media_type = 'theme_music'"
    ).get(payload.gameId) as { id: number } | undefined;

    if (existing) {
      db.prepare(
        "UPDATE game_media SET local_path = ?, remote_url = ? WHERE id = ?"
      ).run(res.filePath, remoteUrl, existing.id);
    } else {
      db.prepare(
        "INSERT INTO game_media (game_id, media_type, local_path, remote_url) VALUES (?, 'theme_music', ?, ?)"
      ).run(payload.gameId, res.filePath, remoteUrl);
    }

    return {
      success: true,
      musicPath: res.filePath,
      title: res.title
    };
  });

  // Aplicar metadatos personalizados o de Wikipedia directamente
  ipcMain.handle('metadata:applyCustom', async (_, { gameId, description, releaseDate, rating, coverImageUrl }) => {
    const db = getDatabase();
    db.prepare(`
      UPDATE games 
      SET description = COALESCE(?, description),
          release_date = COALESCE(?, release_date),
          rating = COALESCE(?, rating)
      WHERE id = ?
    `).run(description || null, releaseDate || null, rating || null, gameId);

    if (coverImageUrl) {
      await metadata.downloadCover(gameId, coverImageUrl);
    }
    return true;
  });

  // Abrir la carpeta del juego en el Explorador de archivos
  ipcMain.handle('shell:openItemFolder', async (_, filePath: string) => {
    if (!filePath) return false;
    if (fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath);
      return true;
    }
    return false;
  });

  // Abrir la carpeta de datos de usuario de Nexus
  ipcMain.handle('shell:openUserDataFolder', async () => {
    const userData = app.getPath('userData');
    await shell.openPath(userData);
    return true;
  });

  // Exportar toda la biblioteca (base de datos + carátulas/medios) a un archivo ZIP
  ipcMain.handle('shell:exportAllData', async () => {
    const dateStr = new Date().toISOString().slice(0, 10);
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'Exportar toda la biblioteca de NexusGames',
      defaultPath: `NexusGames-Backup-${dateStr}.zip`,
      filters: [{ name: 'Archivo ZIP', extensions: ['zip'] }]
    });

    if (canceled || !filePath) {
      return { success: false, canceled: true };
    }

    const userDataPath = app.getPath('userData');
    const dbDir = path.join(userDataPath, 'database');
    const mediaDir = path.join(userDataPath, 'media');
    const stagingDir = path.join(app.getPath('temp'), `nexusgames-export-${Date.now()}`);

    try {
      // Asegurar que los cambios WAL estén volcados al archivo principal de SQLite
      try {
        const db = getDatabase();
        db.pragma('wal_checkpoint(TRUNCATE)');
      } catch {
        // Ignorar si no está en modo WAL
      }

      fs.mkdirSync(stagingDir, { recursive: true });
      if (fs.existsSync(dbDir)) {
        fs.cpSync(dbDir, path.join(stagingDir, 'database'), { recursive: true });
      }
      if (fs.existsSync(mediaDir)) {
        fs.cpSync(mediaDir, path.join(stagingDir, 'media'), { recursive: true });
      }

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      const { execFile } = await import('child_process');
      const { promisify } = await import('util');
      const execFileAsync = promisify(execFile);

      const escapePs = (p: string) => p.replace(/'/g, "''");
      await execFileAsync('powershell', [
        '-NoProfile',
        '-Command',
        `Compress-Archive -Path '${escapePs(stagingDir)}\\*' -DestinationPath '${escapePs(filePath)}' -Force`
      ]);

      return { success: true, filePath };
    } catch (err: any) {
      console.error('Error exportando datos:', err);
      return { success: false, error: err?.message || 'Error al exportar datos' };
    } finally {
      try {
        fs.rmSync(stagingDir, { recursive: true, force: true });
      } catch {
        // Ignorar errores al limpiar carpeta temporal
      }
    }
  });

  // ─────────────────────────────────────────────────────────────────
  // HowLongToBeat — búsqueda y persistencia de tiempos de completado
  // ─────────────────────────────────────────────────────────────────

  // Buscar un juego en HLTB y devolver los candidatos con sus tiempos
  ipcMain.handle('games:searchHltb', async (_, { title }: { title: string }) => {
    try {
      const hltbSvc = new HltbService();
      const results = await hltbSvc.search(title);
      return results;
    } catch (err) {
      console.error('HLTB search error:', err);
      return [];
    }
  });

  // Guardar los datos HLTB elegidos en la base de datos
  ipcMain.handle('games:setHltbData', async (_, {
    gameId,
    hltbId,
    hltbMain,
    hltbExtra,
    hltbComplete
  }: {
    gameId: string;
    hltbId: number | null;
    hltbMain: number | null;
    hltbExtra: number | null;
    hltbComplete: number | null;
  }) => {
    const db = getDatabase();
    db.prepare(`
      UPDATE games
      SET hltb_id = ?,
          hltb_main = ?,
          hltb_extra = ?,
          hltb_complete = ?
      WHERE id = ?
    `).run(hltbId, hltbMain, hltbExtra, hltbComplete, gameId);
    return true;
  });

  // Estadísticas de almacenamiento local (Offline-first)
  ipcMain.handle('storage:getStats', async () => {
    const db = getDatabase();
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'database', 'nexus_launcher.db');
    const coversDir = path.join(userDataPath, 'media', 'covers');

    let dbSizeBytes = 0;
    if (fs.existsSync(dbPath)) {
      dbSizeBytes = fs.statSync(dbPath).size;
    }

    let mediaSizeBytes = 0;
    let mediaFileCount = 0;
    const mediaBaseDir = path.join(userDataPath, 'media');
    ['covers', 'heroes', 'logos', 'icons', 'boxarts', 'music'].forEach((sub) => {
      const dir = path.join(mediaBaseDir, sub);
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        mediaFileCount += files.length;
        for (const f of files) {
          try {
            mediaSizeBytes += fs.statSync(path.join(dir, f)).size;
          } catch {}
        }
      }
    });

    const totalGames = (db.prepare('SELECT COUNT(*) as count FROM games').get() as any)?.count || 0;

    return {
      totalGames,
      dbSizeBytes,
      mediaFileCount,
      mediaSizeBytes
    };
  });

  // ─────────────────────────────────────────────────────────────────
  // Gestión de Colecciones / Sagas
  // ─────────────────────────────────────────────────────────────────

  ipcMain.handle('collections:getAll', async () => {
    const db = getDatabase();
    return db.prepare(`
      SELECT 
        c.*,
        COUNT(cg.game_id) AS game_count
      FROM collections c
      LEFT JOIN collection_games cg ON c.id = cg.collection_id
      GROUP BY c.id
      ORDER BY c.name ASC
    `).all();
  });

  ipcMain.handle('collections:create', async (_, { name, description }: { name: string; description?: string }) => {
    const db = getDatabase();
    const id = crypto.randomUUID();
    db.prepare('INSERT INTO collections (id, name, description) VALUES (?, ?, ?)').run(id, name.trim(), description || null);
    return id;
  });

  ipcMain.handle('collections:delete', async (_, collectionId: string) => {
    const db = getDatabase();
    db.prepare('DELETE FROM collections WHERE id = ?').run(collectionId);
    return true;
  });

  ipcMain.handle('collections:getGameCollections', async (_, gameId: string) => {
    const db = getDatabase();
    const rows: any[] = db.prepare('SELECT collection_id FROM collection_games WHERE game_id = ?').all(gameId);
    return rows.map((r) => r.collection_id);
  });

  ipcMain.handle('collections:getGameIds', async (_, collectionId: string) => {
    const db = getDatabase();
    const rows: any[] = db.prepare('SELECT game_id FROM collection_games WHERE collection_id = ?').all(collectionId);
    return rows.map((r) => r.game_id);
  });

  ipcMain.handle('collections:getTierList', async (_, collectionId: string) => {
    const db = getDatabase();
    return db.prepare(`
      SELECT 
        g.id,
        g.title,
        g.platform_id,
        p.name AS platform_name,
        cg.tier,
        cg.tier_order,
        COALESCE(
          MAX(CASE WHEN gm.media_type = 'cover' THEN gm.local_path END),
          g.id
        ) AS cover_path
      FROM collection_games cg
      JOIN games g ON cg.game_id = g.id
      LEFT JOIN platforms p ON g.platform_id = p.id
      LEFT JOIN game_media gm ON gm.game_id = g.id
      WHERE cg.collection_id = ?
      GROUP BY g.id
      ORDER BY 
        CASE 
          WHEN cg.tier = 'S' THEN 1
          WHEN cg.tier = 'A' THEN 2
          WHEN cg.tier = 'B' THEN 3
          WHEN cg.tier = 'C' THEN 4
          WHEN cg.tier = 'D' THEN 5
          WHEN cg.tier = 'F' THEN 6
          ELSE 7
        END ASC,
        cg.tier_order ASC,
        g.title ASC
    `).all(collectionId);
  });

  ipcMain.handle('collections:saveTierList', async (_, { collectionId, tiers }: {
    collectionId: string;
    tiers: Array<{ gameId: string; tier: string | null; tierOrder: number }>;
  }) => {
    const db = getDatabase();
    const tx = db.transaction(() => {
      const stmt = db.prepare(`
        UPDATE collection_games
        SET tier = ?, tier_order = ?
        WHERE collection_id = ? AND game_id = ?
      `);
      for (const item of tiers) {
        stmt.run(item.tier || null, item.tierOrder ?? 0, collectionId, item.gameId);
      }
    });
    tx();
    return true;
  });

  ipcMain.handle('collections:setGameCollections', async (_, { gameId, collectionIds }: { gameId: string; collectionIds: string[] }) => {
    const db = getDatabase();
    const tx = db.transaction(() => {
      if (collectionIds.length === 0) {
        db.prepare('DELETE FROM collection_games WHERE game_id = ?').run(gameId);
      } else {
        const placeholders = collectionIds.map(() => '?').join(',');
        db.prepare(`DELETE FROM collection_games WHERE game_id = ? AND collection_id NOT IN (${placeholders})`).run(gameId, ...collectionIds);
        const insert = db.prepare('INSERT OR IGNORE INTO collection_games (collection_id, game_id) VALUES (?, ?)');
        for (const cid of collectionIds) {
          insert.run(cid, gameId);
        }
      }
    });
    tx();
    return true;
  });
}

