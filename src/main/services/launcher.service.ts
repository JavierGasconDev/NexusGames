import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { getDatabase } from '../database/db';

export interface ActiveGameSession {
  gameId: string;
  title: string;
  platformId: string;
  platformName: string;
  coverPath?: string;
  boxartPath?: string;
  startTime: number;
  pid?: number;
}

export class LauncherService {
  private activeProcesses: Map<string, { startTime: number; pid?: number; child?: any; session: ActiveGameSession }> = new Map();
  private sessionListeners: Array<(session: ActiveGameSession | null) => void> = [];

  public onSessionChange(callback: (session: ActiveGameSession | null) => void): () => void {
    this.sessionListeners.push(callback);
    return () => {
      this.sessionListeners = this.sessionListeners.filter((l) => l !== callback);
    };
  }

  private notifySessionChange(session: ActiveGameSession | null): void {
    for (const listener of this.sessionListeners) {
      try {
        listener(session);
      } catch (err) {
        console.error('[Launcher] Error notificando cambio de sesión:', err);
      }
    }
  }

  public getActiveSession(): ActiveGameSession | null {
    const list = Array.from(this.activeProcesses.values());
    if (list.length === 0) return null;
    return list[list.length - 1].session;
  }

  public killGame(gameId: string): boolean {
    const sessionData = this.activeProcesses.get(gameId);
    if (!sessionData) return false;

    try {
      if (process.platform === 'win32' && sessionData.pid) {
        spawn('taskkill', ['/pid', sessionData.pid.toString(), '/T', '/F']);
      } else if (sessionData.child) {
        sessionData.child.kill();
      }
    } catch (err) {
      console.warn('[Launcher] Error terminando proceso del juego:', err);
    }
    return true;
  }

  public isGameRunning(gameId: string): boolean {
    return this.activeProcesses.has(gameId);
  }

  public async launchGame(gameId: string): Promise<{ success: boolean; message: string }> {
    if (this.activeProcesses.has(gameId)) {
      return { success: false, message: 'El juego ya se encuentra en ejecución.' };
    }

    const db = getDatabase();

    const config = db.prepare(`
      SELECT 
        g.id,
        g.title,
        p.id AS platform_id,
        p.name AS platform_name,
        lc.executable_path,
        lc.working_directory,
        lc.arguments,
        lc.custom_emulator_path,
        lc.is_emulator,
        p.default_emulator_path,
        p.default_emulator_args,
        (SELECT local_path FROM game_media WHERE game_id = g.id AND media_type = 'cover' LIMIT 1) AS cover_path,
        (SELECT local_path FROM game_media WHERE game_id = g.id AND media_type = 'boxart' LIMIT 1) AS boxart_path
      FROM games g
      JOIN launch_configs lc ON g.id = lc.game_id
      JOIN platforms p ON g.platform_id = p.id
      WHERE g.id = ?
    `).get(gameId) as any;

    if (!config) {
      throw new Error('Configuración de ejecución no encontrada para este juego.');
    }

    const rawPath = (config.executable_path || '').trim();
    if (!rawPath) {
      throw new Error(`"${config.title}" no tiene configurada ninguna ruta de ejecutable o ROM. Edita la configuración del juego.`);
    }

    let programPath = '';
    let processArgs: string[] = [];
    let workingDir = (config.working_directory || '').trim();
    let useShell = false;

    // 1. Manejo de enlaces y protocolos de tiendas (Steam, Epic, GOG)
    if (rawPath.startsWith('steam://') || rawPath.startsWith('com.epicgames.') || rawPath.startsWith('goggalaxy://')) {
      if (process.platform === 'win32') {
        programPath = 'cmd.exe';
        processArgs = ['/c', 'start', '', rawPath];
      } else if (process.platform === 'darwin') {
        programPath = 'open';
        processArgs = [rawPath];
      } else {
        programPath = 'xdg-open';
        processArgs = [rawPath];
      }
    } else {
      // 2. Comprobar si el archivo en la ruta es un ejecutable directo de Windows (.exe, .bat, .cmd, .lnk)
      const isDirectExecutable = /\.(exe|bat|cmd|lnk)$/i.test(rawPath);
      const isScript = /\.(bat|cmd)$/i.test(rawPath);

      if (isScript) {
        useShell = true;
      }

      // Si está marcado como emulador pero la ruta asignada es DIRECTAMENTE un .exe y no hay emulador configurado:
      // Lo ejecutamos directamente como juego nativo / PC port (ej. SkyRecomp, Ship of Harkinian, etc.)
      const emuConfigured = config.custom_emulator_path || config.default_emulator_path;

      if (config.is_emulator && !isDirectExecutable) {
        // Caso: ROM de consola (.iso, .wbfs, .nsp, .rvz, .z64, etc.) que requiere emulador externo
        if (!emuConfigured) {
          throw new Error(
            `No hay un emulador configurado para la plataforma "${config.platform_name}".\n` +
            `Configura el emulador en "Añadir Juego > Configurar Emuladores" o asigna un ejecutable .exe directo.`
          );
        }

        const emuPath = path.normalize(emuConfigured.trim());
        if (!fs.existsSync(emuPath)) {
          throw new Error(`El emulador configurado no existe en disco: "${emuPath}".`);
        }

        if (!fs.existsSync(rawPath)) {
          throw new Error(`El archivo de la ROM no existe en disco: "${rawPath}".`);
        }

        programPath = emuPath;
        workingDir = workingDir || path.dirname(emuPath);

        const templateArgs = config.arguments || config.default_emulator_args || '"{rom}"';
        const resolvedArgs = templateArgs.replace('{rom}', rawPath);

        processArgs = resolvedArgs.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((arg: string) =>
          arg.replace(/(^"|"$)/g, '')
        ) || [];
      } else {
        // Caso: Ejecutable directo (PC nativo o port descompilado)
        const normalizedExe = path.normalize(rawPath);
        if (!fs.existsSync(normalizedExe)) {
          throw new Error(`El archivo ejecutable no existe en disco: "${normalizedExe}".`);
        }

        programPath = normalizedExe;
        workingDir = workingDir || path.dirname(normalizedExe);

        if (config.arguments) {
          processArgs = config.arguments.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((arg: string) =>
            arg.replace(/(^"|"$)/g, '')
          ) || [];
        }
      }
    }

    try {
      console.log(`[Launcher] Iniciando ${config.title}:`);
      console.log(` - Programa: ${programPath}`);
      console.log(` - Argumentos: ${JSON.stringify(processArgs)}`);
      console.log(` - Directorio de trabajo (CWD): ${workingDir}`);

      const child = spawn(programPath, processArgs, {
        cwd: workingDir || path.dirname(programPath),
        detached: true,
        shell: useShell,
        stdio: 'ignore'
      });

      const startTime = Date.now();
      const session: ActiveGameSession = {
        gameId,
        title: config.title,
        platformId: config.platform_id,
        platformName: config.platform_name,
        coverPath: config.cover_path,
        boxartPath: config.boxart_path,
        startTime,
        pid: child.pid
      };

      this.activeProcesses.set(gameId, { startTime, pid: child.pid, child, session });
      this.notifySessionChange(session);

      // Actualizar timestamp de última sesión
      db.prepare(`UPDATE games SET last_played_at = CURRENT_TIMESTAMP WHERE id = ?`).run(gameId);

      child.on('close', () => {
        const sessionData = this.activeProcesses.get(gameId);
        if (sessionData) {
          const elapsedMinutes = Math.max(1, Math.round((Date.now() - sessionData.startTime) / (1000 * 60)));
          db.prepare(`
            UPDATE games 
            SET play_time_minutes = play_time_minutes + ? 
            WHERE id = ?
          `).run(elapsedMinutes, gameId);

          this.activeProcesses.delete(gameId);
          this.notifySessionChange(this.getActiveSession());
        }
      });

      child.on('error', (err) => {
        console.error(`[Launcher] Error en el proceso hijo de ${config.title}:`, err);
        this.activeProcesses.delete(gameId);
        this.notifySessionChange(this.getActiveSession());
      });

      child.unref();

      return {
        success: true,
        message: `¡${config.title} iniciado correctamente! (PID ${child.pid || 'N/A'})`
      };
    } catch (err: any) {
      console.error(`[Launcher] Excepción al lanzar:`, err);
      throw new Error(`Fallo al iniciar el ejecutable: ${err.message}`);
    }
  }
}
