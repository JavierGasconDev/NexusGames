import { app, BrowserWindow, protocol, net, shell, session } from 'electron';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { initDatabase } from './database/db';
import { registerIpcHandlers } from './ipc/register-handlers';

// Registrar esquema de protocolo seguro antes de app.ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'game-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      bypassCSP: true,
      corsEnabled: true,
      stream: true
    }
  }
]);

// Optimización de rendimiento y aceleración por GPU para Chromium
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

let mainWindow: BrowserWindow | null = null;

function getAppIcon(): string | undefined {
  const iconDev = path.join(__dirname, '../../icons/GameHub_Windows.ico');
  if (fs.existsSync(iconDev)) return iconDev;

  const iconProd = path.join(process.resourcesPath, 'icons/GameHub_Windows.ico');
  if (fs.existsSync(iconProd)) return iconProd;

  const iconApp = path.join(app.getAppPath(), 'icons/GameHub_Windows.ico');
  if (fs.existsSync(iconApp)) return iconApp;

  return undefined;
}

function createWindow(): void {
  const iconPath = getAppIcon();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#0a0a0f',
    title: 'Nexus Launcher',
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.on('ready-to-show', () => {
    mainWindow?.maximize();
  });

  // Conceder permisos de reproducción multimedia al renderer (necesario para YouTube iframe)
  mainWindow.webContents.session.setPermissionRequestHandler((_wc, permission, callback) => {
    const allowed = ['media', 'audioCapture', 'videoCapture', 'fullscreen', 'notifications'];
    callback(allowed.includes(permission));
  });

  // Abrir enlaces externos en el navegador predeterminado del sistema
  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: 'deny' };
  });

  // Diagnóstico ligero en consola para desarrollo (sin escrituras síncronas en disco)
  const isDev = Boolean(process.env.ELECTRON_RENDERER_URL);

  mainWindow.webContents.on('did-fail-load', (_, errorCode, errorDescription, validatedURL) => {
    if (isDev) {
      console.warn(`[did-fail-load] Code: ${errorCode}, Desc: ${errorDescription}, URL: ${validatedURL}`);
    }
  });

  mainWindow.webContents.on('did-finish-load', () => {
    if (isDev) {
      console.log(`[did-finish-load] Page loaded: ${mainWindow?.webContents.getURL()}`);
    }
  });

  // Cargar frontend según entorno
  if (isDev) {
    console.log(`Cargando URL de desarrollo: ${process.env.ELECTRON_RENDERER_URL}`);
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL!);
    mainWindow.webContents.openDevTools();
  } else {
    const fileUrl = path.join(__dirname, '../renderer/index.html');
    mainWindow.loadFile(fileUrl);
  }
}

app.whenReady().then(() => {
  // Inicializar base de datos SQLite y handlers IPC
  initDatabase();
  registerIpcHandlers();

  // ─────────────────────────────────────────────────────────────────
  // Fix definitivo para iframes de YouTube en Electron
  // 1. YouTube exige un Referer web válido (si falta, lanza error 153: missing.referrer).
  // 2. Si el Referer es youtube.com, lanza error 152-4: embedder.identity.denied
  //    porque un embed de YouTube no puede tener a YouTube mismo como anfitrión.
  // 3. Por tanto, inyectamos un origen web válido de la app (https://nexuslauncher.app/)
  //    cuando la petición proviene de file:// o carga un embed.
  // ─────────────────────────────────────────────────────────────────
  const CHROME_UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

  const EMBED_REFERER = 'https://nexuslauncher.app/';
  const EMBED_ORIGIN = 'https://nexuslauncher.app';

  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*', '*://*.googlevideo.com/*', '*://*.google.com/*', '*://*.doubleclick.net/*'] },
    (details, callback) => {
      const headers = { ...details.requestHeaders };
      headers['User-Agent'] = CHROME_UA;

      // Inyectar el origen web de Nexus en la carga del embed y peticiones sin referer (file://)
      if (details.url.includes('/embed/') || !headers['Referer'] || headers['Referer'].startsWith('file://')) {
        headers['Referer'] = EMBED_REFERER;
        headers['Origin'] = EMBED_ORIGIN;
      }

      callback({ requestHeaders: headers });
    }
  );

  session.defaultSession.webRequest.onHeadersReceived(
    { urls: ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*', '*://*.googlevideo.com/*', '*://*.google.com/*', '*://*.doubleclick.net/*'] },
    (details, callback) => {
      const headers: Record<string, string | string[]> = {};

      for (const [key, value] of Object.entries(details.responseHeaders || {})) {
        const keyLower = key.toLowerCase();
        // Eliminar restricciones de inclusión en iframe
        if (keyLower === 'x-frame-options') continue;
        if (keyLower === 'content-security-policy') {
          const csp = Array.isArray(value) ? value[0] : value;
          const relaxed = csp
            .replace(/frame-ancestors[^;]*(;|$)/g, 'frame-ancestors *;')
            .replace(/frame-src[^;]*(;|$)/g, '');
          headers[key] = [relaxed];
          continue;
        }
        headers[key] = value;
      }

      callback({ responseHeaders: headers });
    }
  );

  // Protocolo seguro y de alto rendimiento para leer portadas, audios y capturas locales con caché
  protocol.handle('game-media', async (request) => {
    try {
      const parsedUrl = new URL(request.url);
      let targetPath = parsedUrl.searchParams.get('path');

      if (!targetPath) {
        // Compatibilidad: si la URL no usa searchParams, extraer del pathname
        const stripped = request.url.replace(/^game-media:\/\/(?:nexus\/media\?)?/, '');
        targetPath = decodeURIComponent(stripped);
      }

      if (!targetPath) {
        return new Response('File path missing', { status: 400 });
      }

      const normalized = path.normalize(targetPath);
      const fileUrl = pathToFileURL(normalized).toString();

      // net.fetch asíncrono con soporte de range headers para streaming de audio/video
      const fileResponse = await net.fetch(fileUrl, {
        headers: request.headers
      });
      if (!fileResponse.ok && fileResponse.status !== 206) {
        return new Response('Media file not found on disk', { status: 404 });
      }

      // Inyectar cabeceras de caché persistente para que Chromium reutilice los recursos decodificados
      const headers = new Headers(fileResponse.headers);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');

      return new Response(fileResponse.body, {
        status: fileResponse.status,
        statusText: fileResponse.statusText,
        headers
      });
    } catch {
      return new Response('Media protocol error', { status: 404 });
    }
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

