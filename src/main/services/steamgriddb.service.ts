import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { getDatabase, getSetting, setSetting } from '../database/db';

export interface SteamGridItem {
  id: number;
  score: number;
  style: string;
  width: number;
  height: number;
  nsfw: boolean;
  humor: boolean;
  url: string;
  thumb: string;
  author: {
    name: string;
    avatar?: string;
  };
  mime: string;
  types?: string[];
}

export interface SteamGridSearchResult {
  id: number;
  name: string;
  types: string[];
  verified: boolean;
  release_date?: number;
}

export interface GameAssetCollection {
  grids: SteamGridItem[];
  heroes: SteamGridItem[];
  logos: SteamGridItem[];
  icons: SteamGridItem[];
}

export class SteamGridDbService {
  private baseUrl = 'https://www.steamgriddb.com/api/v2';
  private mediaBaseDir: string;

  constructor() {
    const userData = app.getPath('userData');
    this.mediaBaseDir = path.join(userData, 'media');

    // Asegurar directorios de almacenamiento local
    ['covers', 'heroes', 'logos', 'icons'].forEach((sub) => {
      const dir = path.join(this.mediaBaseDir, sub);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  public getApiKey(): string {
    return getSetting('steamgriddb_api_key') || '';
  }

  public setApiKey(key: string): void {
    setSetting('steamgriddb_api_key', key.trim());
  }

  private getHeaders(): Record<string, string> {
    const key = this.getApiKey();
    const headers: Record<string, string> = {
      'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)'
    };
    if (key) {
      headers['Authorization'] = `Bearer ${key}`;
    }
    return headers;
  }

  /**
   * Busca juegos en el catálogo de SteamGridDB por nombre
   */
  public async searchGames(query: string): Promise<SteamGridSearchResult[]> {
    if (!query || query.trim().length === 0) return [];
    try {
      const trimmed = query.trim();
      const response = await axios.get(`${this.baseUrl}/search/autocomplete/${encodeURIComponent(trimmed)}`, {
        headers: this.getHeaders(),
        timeout: 8000
      });

      if (response.data && response.data.success && Array.isArray(response.data.data)) {
        return response.data.data;
      }
      return [];
    } catch (err: any) {
      if (err.response?.status === 401) {
        throw new Error('AUTH_REQUIRED');
      }
      console.warn('Error buscando en SteamGridDB:', err.message);
      return [];
    }
  }

  /**
   * Obtiene todos los recursos visuales (carátulas, fondos, logos, iconos) para un juego
   */
  public async getGameAssets(sgdbGameId: number): Promise<GameAssetCollection> {
    const headers = this.getHeaders();
    const result: GameAssetCollection = {
      grids: [],
      heroes: [],
      logos: [],
      icons: []
    };

    const [gridsRes, heroesRes, logosRes, iconsRes] = await Promise.allSettled([
      axios.get(`${this.baseUrl}/grids/game/${sgdbGameId}?dimensions=600x900,460x215,920x430`, {
        headers,
        timeout: 8000
      }),
      axios.get(`${this.baseUrl}/heroes/game/${sgdbGameId}`, {
        headers,
        timeout: 8000
      }),
      axios.get(`${this.baseUrl}/logos/game/${sgdbGameId}`, {
        headers,
        timeout: 8000
      }),
      axios.get(`${this.baseUrl}/icons/game/${sgdbGameId}`, {
        headers,
        timeout: 8000
      })
    ]);

    if (gridsRes.status === 'fulfilled' && gridsRes.value.data?.success) {
      result.grids = gridsRes.value.data.data || [];
    } else if (gridsRes.status === 'rejected' && gridsRes.reason?.response?.status === 401) {
      throw new Error('AUTH_REQUIRED');
    }

    if (heroesRes.status === 'fulfilled' && heroesRes.value.data?.success) {
      result.heroes = heroesRes.value.data.data || [];
    }

    if (logosRes.status === 'fulfilled' && logosRes.value.data?.success) {
      result.logos = logosRes.value.data.data || [];
    }

    if (iconsRes.status === 'fulfilled' && iconsRes.value.data?.success) {
      result.icons = iconsRes.value.data.data || [];
    }

    return result;
  }

  /**
   * Descarga un recurso de SteamGridDB a disco local y lo vincula en SQLite game_media
   */
  public async downloadAndApplyAsset(
    gameId: string,
    assetType: 'cover' | 'hero' | 'logo' | 'icon',
    imageUrl: string
  ): Promise<string | null> {
    try {
      const folderName = `${assetType}s`;
      const targetDir = path.join(this.mediaBaseDir, folderName);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      // Inferir extensión de archivo (.png, .webp, .jpg)
      let ext = '.png';
      try {
        const parsed = new URL(imageUrl);
        const urlExt = path.extname(parsed.pathname);
        if (urlExt && ['.png', '.jpg', '.jpeg', '.webp'].includes(urlExt.toLowerCase())) {
          ext = urlExt.toLowerCase();
        }
      } catch {}

      const fileName = `${gameId}_${assetType}${ext}`;
      const localFilePath = path.join(targetDir, fileName);

      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)',
          'Referer': 'https://www.steamgriddb.com/'
        },
        timeout: 15000
      });

      fs.writeFileSync(localFilePath, Buffer.from(response.data));

      const db = getDatabase();
      const tx = db.transaction(() => {
        db.prepare('DELETE FROM game_media WHERE game_id = ? AND media_type = ?').run(gameId, assetType);
        db.prepare(`
          INSERT INTO game_media (game_id, media_type, local_path, remote_url)
          VALUES (?, ?, ?, ?)
        `).run(gameId, assetType, localFilePath, imageUrl);
      });
      tx();

      return localFilePath;
    } catch (err: any) {
      console.error(`Error descargando recurso ${assetType} desde SteamGridDB:`, err.message);
      return null;
    }
  }

  /**
   * Elimina un recurso visual de un juego
   */
  public async removeAsset(gameId: string, assetType: 'cover' | 'hero' | 'logo' | 'icon'): Promise<boolean> {
    try {
      const db = getDatabase();
      const row = db.prepare('SELECT local_path FROM game_media WHERE game_id = ? AND media_type = ?').get(gameId, assetType) as { local_path: string } | undefined;
      
      if (row?.local_path && fs.existsSync(row.local_path)) {
        try { fs.unlinkSync(row.local_path); } catch {}
      }

      db.prepare('DELETE FROM game_media WHERE game_id = ? AND media_type = ?').run(gameId, assetType);
      return true;
    } catch (err: any) {
      console.error(`Error eliminando ${assetType}:`, err.message);
      return false;
    }
  }
}

