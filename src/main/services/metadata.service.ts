import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { getDatabase, getSetting, setSetting } from '../database/db';

export interface GameMetadataResult {
  id: string | number;
  name: string;
  cover_image: string | null;
  released: string | null;
  description: string;
  rating: number;
  suggestedPlatformId?: string;
  source: 'rawg' | 'wiki' | 'igdb';
}

export class MetadataService {
  private coversDir: string;
  private apiKey: string = '';

  // Credenciales IGDB (Twitch) - configurar desde Ajustes
  private igdbClientId: string = '';
  private igdbClientSecret: string = '';
  private igdbToken: string | null = null;
  private igdbTokenExpiry: number = 0;

  constructor() {
    this.coversDir = path.join(app.getPath('userData'), 'media', 'covers');
    if (!fs.existsSync(this.coversDir)) {
      fs.mkdirSync(this.coversDir, { recursive: true });
    }

    const savedClientId = getSetting('igdb_client_id');
    const savedClientSecret = getSetting('igdb_client_secret');
    if (savedClientId) this.igdbClientId = savedClientId;
    if (savedClientSecret) this.igdbClientSecret = savedClientSecret;
  }

  public setApiKey(key: string): void {
    if (key.trim()) {
      this.apiKey = key.trim();
    }
  }

  public setIgdbCredentials(clientId: string, clientSecret: string): void {
    if (clientId.trim()) {
      this.igdbClientId = clientId.trim();
      setSetting('igdb_client_id', this.igdbClientId);
    }
    if (clientSecret.trim()) {
      this.igdbClientSecret = clientSecret.trim();
      setSetting('igdb_client_secret', this.igdbClientSecret);
    }
    // Reset token so it gets refreshed
    this.igdbToken = null;
    this.igdbTokenExpiry = 0;
  }

  public getIgdbCredentials(): { clientId: string; clientSecret: string } {
    return {
      clientId: this.igdbClientId,
      clientSecret: this.igdbClientSecret
    };
  }

  private async getIgdbToken(): Promise<string> {
    const now = Date.now();
    if (this.igdbToken && now < this.igdbTokenExpiry) {
      return this.igdbToken;
    }
    const params = new URLSearchParams();
    params.append('client_id', this.igdbClientId);
    params.append('client_secret', this.igdbClientSecret);
    params.append('grant_type', 'client_credentials');

    const res = await axios.post('https://id.twitch.tv/oauth2/token', params, { timeout: 8000 });
    this.igdbToken = res.data.access_token;
    // tokens last ~60 days, refresh a bit before expiry
    this.igdbTokenExpiry = now + (res.data.expires_in - 300) * 1000;
    return this.igdbToken!;
  }

  private async translateToSpanish(text: string): Promise<string> {
    try {
      const res = await axios.get('https://api.mymemory.translated.net/get', {
        params: { q: text.substring(0, 500), langpair: 'en|es' },
        timeout: 5000
      });
      const translated = res.data?.responseData?.translatedText;
      // MyMemory returns original if quota exceeded or error
      if (translated && translated !== text && !translated.toLowerCase().startsWith('mymemory')) {
        return translated;
      }
      return text;
    } catch {
      return text;
    }
  }

  private async searchIgdbGames(query: string): Promise<GameMetadataResult[]> {
    try {
      const token = await this.getIgdbToken();
      const igdbQuery = `fields name,summary,cover.url,first_release_date,genres.name,platforms.name; search "${query.replace(/"/g, '')}"; where version_parent = null; limit 6;`;

      const res = await axios.post('https://api.igdb.com/v4/games', igdbQuery, {
        headers: {
          'Client-ID': this.igdbClientId,
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'text/plain'
        },
        timeout: 8000
      });

      const games = res.data as any[];
      if (!games || games.length === 0) return [];

      const results = await Promise.all(
        games.map(async (game): Promise<GameMetadataResult | null> => {
          try {
            if (!game.name) return null;

            // Build cover URL in high resolution (cover_big = 264×374)
            const coverImage = game.cover?.url
              ? 'https:' + game.cover.url.replace('t_thumb', 't_cover_big')
              : null;

            const year = game.first_release_date
              ? String(new Date(game.first_release_date * 1000).getFullYear())
              : null;

            // Translate summary from English to Spanish
            let description = '';
            if (game.summary) {
              description = await this.translateToSpanish(game.summary);
            }

            // Infer platform from IGDB platform data
            const platformNames = (game.platforms || []).map((p: any) => p.name?.toLowerCase()).join(' ');
            const suggestedPlatformId = this.inferPlatform(platformNames);

            return {
              id: game.id,
              name: this.cleanTitle(game.name),
              cover_image: coverImage,
              released: year,
              description,
              rating: 4.5,
              suggestedPlatformId,
              source: 'igdb' as const
            };
          } catch {
            return null;
          }
        })
      );

      return results.filter((item): item is GameMetadataResult => item !== null);
    } catch (err: any) {
      console.error('[IGDB] Error en búsqueda:', err.message);
      return [];
    }
  }

  private inferPlatform(text: string): string | undefined {
    const l = text.toLowerCase();
    if (l.includes('nintendo switch') || l.includes('switch')) return 'switch';
    if (l.includes('nintendo 3ds') || l.includes('3ds')) return '3ds';
    if (l.includes('wii u') || l.includes('wiiu')) return 'wiiu';
    if (l.includes('playstation 3') || l.includes('ps3')) return 'ps3';
    if (l.includes('playstation 2') || l.includes('ps2')) return 'ps2';
    if (l.includes('playstation portable') || l.includes('psp')) return 'psp';
    if (l.includes('playstation') || l.includes('ps1') || l.includes('psx')) return 'ps1';
    if (l.includes('gamecube') || l.includes('wii')) return 'gamecube_wii';
    if (l.includes('nintendo 64') || l.includes('n64')) return 'n64';
    if (l.includes('game boy advance') || l.includes('gba')) return 'gba';
    if (l.includes('nintendo ds') || l.includes('nds')) return 'nds';
    if (l.includes('super nintendo') || l.includes('snes') || l.includes('super famicom')) return 'snes';
    if (l.includes('windows') || l.includes('pc') || l.includes('steam')) return 'pc';
    return undefined;
  }

  private cleanTitle(title: string): string {
    return title
      .replace(/[™®]/g, '')
      .replace(/\s*\(videojuego(\s+de\s+\d{4})?\)/i, '')
      .replace(/\s*\(video\s*game\)/i, '')
      .replace(/\s*\(\d{4}\s*video\s*game\)/i, '')
      .replace(/\s*\(.*?videojuego.*?\)/i, '')
      .replace(/\s*\(.*?video\s*game.*?\)/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Búsqueda híbrida en Wikipedia & Wikidata Video Games REST API
   * Prioriza sinopsis y textos en español (es.wikipedia.org), asegurando carátula oficial
   * de alta calidad mediante enrutamiento a en.wikipedia.org si no está disponible por copyright.
   */
  private async searchWikipediaGames(query: string): Promise<GameMetadataResult[]> {
    try {
      const candidateTitles = new Set<string>();
      let lang = 'es';

      // 1. Intentar búsqueda en Wikipedia en Español
      const [openSearchRes, catSearchRes] = await Promise.allSettled([
        axios.get('https://es.wikipedia.org/w/api.php', {
          params: { action: 'opensearch', search: query, limit: 6, namespace: 0, format: 'json' },
          headers: { 'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)' },
          timeout: 3000
        }),
        axios.get('https://es.wikipedia.org/w/api.php', {
          params: { action: 'query', generator: 'search', gsrsearch: `${query} videojuego`, gsrlimit: 6, format: 'json' },
          headers: { 'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)' },
          timeout: 3000
        })
      ]);

      if (openSearchRes.status === 'fulfilled' && openSearchRes.value.data?.[1]) {
        openSearchRes.value.data[1].forEach((t: string) => candidateTitles.add(t));
      }

      if (catSearchRes.status === 'fulfilled') {
        const pages = Object.values(catSearchRes.value.data?.query?.pages || {});
        pages.forEach((p: any) => {
          if (p.title) candidateTitles.add(p.title);
        });
      }

      // 2. Si no hubo candidatos en español, fallback a búsqueda en inglés
      if (candidateTitles.size === 0) {
        lang = 'en';
        const [enOpen, enCat] = await Promise.allSettled([
          axios.get('https://en.wikipedia.org/w/api.php', {
            params: { action: 'opensearch', search: query, limit: 6, namespace: 0, format: 'json' },
            headers: { 'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)' },
            timeout: 3000
          }),
          axios.get('https://en.wikipedia.org/w/api.php', {
            params: { action: 'query', generator: 'search', gsrsearch: `${query} video game`, gsrlimit: 6, format: 'json' },
            headers: { 'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)' },
            timeout: 3000
          })
        ]);

        if (enOpen.status === 'fulfilled' && enOpen.value.data?.[1]) {
          enOpen.value.data[1].forEach((t: string) => candidateTitles.add(t));
        }

        if (enCat.status === 'fulfilled') {
          const pages = Object.values(enCat.value.data?.query?.pages || {});
          pages.forEach((p: any) => {
            if (p.title) candidateTitles.add(p.title);
          });
        }
      }

      if (candidateTitles.size === 0) return [];

      const titlesArray = Array.from(candidateTitles).slice(0, 6);

      const summaries = await Promise.all(
        titlesArray.map(async (title): Promise<GameMetadataResult | null> => {
          try {
            const lowerTitle = title.toLowerCase();
            if (
              lowerTitle.includes('soundtrack') ||
              lowerTitle.includes('banda sonora') ||
              lowerTitle.includes('list of') ||
              lowerTitle.includes('lista de') ||
              lowerTitle.includes('anexo:') ||
              lowerTitle.includes('characters of') ||
              lowerTitle.includes('personajes de') ||
              lowerTitle.includes('película') ||
              lowerTitle.includes('film')
            ) {
              return null;
            }

            const sumRes = await axios.get(
              `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
              {
                headers: { 'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)' },
                timeout: 3000
              }
            );

            const data = sumRes.data;
            const desc = (data.description || '').toLowerCase();
            const extract = (data.extract || '').toLowerCase();
            const fullText = `${desc} ${extract}`;

            const isVideoGame =
              desc.includes('videojuego') ||
              desc.includes('video game') ||
              desc.includes('juego') ||
              desc.includes('game') ||
              extract.includes('videojuego') ||
              extract.includes('video game') ||
              extract.includes('acción-aventura') ||
              extract.includes('action-adventure') ||
              extract.includes('metroidvania') ||
              extract.includes('rol') ||
              extract.includes('role-playing') ||
              extract.includes('desarrollado por') ||
              extract.includes('desarrollada por') ||
              extract.includes('developed by') ||
              extract.includes('publicado por') ||
              extract.includes('published by') ||
              extract.includes('nintendo') ||
              extract.includes('playstation') ||
              extract.includes('sega') ||
              extract.includes('xbox') ||
              extract.includes('konami') ||
              extract.includes('capcom') ||
              extract.includes('square enix');

            if (!isVideoGame) return null;

            let coverImage = data.thumbnail?.source || data.originalimage?.source || null;

            // Si la consulta fue en español y no tiene carátula (por políticas de copyright de Wikipedia ES),
            // buscamos la carátula en la versión equivalente de Wikipedia en inglés
            if (lang === 'es' && !coverImage) {
              try {
                const llRes = await axios.get('https://es.wikipedia.org/w/api.php', {
                  params: { action: 'query', prop: 'langlinks', lllang: 'en', titles: title, format: 'json' },
                  headers: { 'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)' },
                  timeout: 2500
                });
                const pages = Object.values(llRes.data?.query?.pages || {});
                const enTitle = (pages[0] as any)?.langlinks?.[0]?.['*'] || title;
                if (enTitle) {
                  const enSum = await axios.get(
                    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(enTitle)}`,
                    {
                      headers: { 'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)' },
                      timeout: 2500
                    }
                  );
                  coverImage = enSum.data?.thumbnail?.source || enSum.data?.originalimage?.source || null;
                }
              } catch {}
            }

            const yearMatch = desc.match(/\b(19\d{2}|20\d{2})\b/) || extract.match(/\b(19\d{2}|20\d{2})\b/);
            const year = yearMatch ? yearMatch[0] : null;

            return {
              id: data.pageid || title,
              name: this.cleanTitle(data.title),
              cover_image: coverImage,
              released: year,
              description: data.extract || '',
              rating: 4.5,
              suggestedPlatformId: this.inferPlatform(fullText),
              source: 'wiki' as const
            };
          } catch {
            return null;
          }
        })
      );

      return summaries.filter((item): item is GameMetadataResult => item !== null);
    } catch {
      return [];
    }
  }

  public async searchGame(query: string): Promise<GameMetadataResult[]> {
    if (!query || query.trim().length === 0) return [];

    // Primary: IGDB (better coverage, HD covers, auto-translated to Spanish)
    try {
      const igdbResults = await this.searchIgdbGames(query.trim());
      if (igdbResults.length > 0) return igdbResults;
    } catch (err: any) {
      console.warn('[MetadataService] IGDB falló, usando Wikipedia como fallback:', err.message);
    }

    // Fallback: Wikipedia híbrida ES/EN
    return await this.searchWikipediaGames(query.trim());
  }

  public async downloadCover(gameId: string, imageUrl: string): Promise<string | null> {
    try {
      let ext = '.png';
      try {
        const parsed = new URL(imageUrl);
        const urlExt = path.extname(parsed.pathname);
        if (urlExt && ['.png', '.jpg', '.jpeg', '.webp'].includes(urlExt.toLowerCase())) {
          ext = urlExt.toLowerCase();
        }
      } catch {}

      const fileName = `${gameId}_cover${ext}`;
      const localFilePath = path.join(this.coversDir, fileName);

      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'NexusLauncher/1.0 (contact@nexus.app)',
          'Referer': ''
        },
        timeout: 10000
      });

      fs.writeFileSync(localFilePath, Buffer.from(response.data));

      const db = getDatabase();
      const tx = db.transaction(() => {
        db.prepare("DELETE FROM game_media WHERE game_id = ? AND media_type = 'cover'").run(gameId);
        db.prepare(`
          INSERT INTO game_media (game_id, media_type, local_path, remote_url)
          VALUES (?, 'cover', ?, ?)
        `).run(gameId, localFilePath, imageUrl);
      });
      tx();

      return localFilePath;
    } catch (err: any) {
      console.error('Error descargando carátula:', err.message);
      return null;
    }
  }

  public async syncGameDetails(gameId: string, igdbGameId: number): Promise<boolean> {
    try {
      const token = await this.getIgdbToken();
      const igdbQuery = `fields name,summary,cover.url,first_release_date,rating; where id = ${igdbGameId};`;

      const res = await axios.post('https://api.igdb.com/v4/games', igdbQuery, {
        headers: {
          'Client-ID': this.igdbClientId,
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'text/plain'
        },
        timeout: 8000
      });

      const game = res.data?.[0];
      if (!game) return false;

      let description = '';
      if (game.summary) {
        description = await this.translateToSpanish(game.summary);
      }

      const year = game.first_release_date
        ? String(new Date(game.first_release_date * 1000).getFullYear())
        : null;

      const db = getDatabase();
      db.prepare(`
        UPDATE games 
        SET description = ?, release_date = ?, rating = ?
        WHERE id = ?
      `).run(description, year, game.rating ? Math.round(game.rating / 20) : 0, gameId);

      if (game.cover?.url) {
        const coverUrl = 'https:' + game.cover.url.replace('t_thumb', 't_cover_big');
        await this.downloadCover(gameId, coverUrl);
      }

      return true;
    } catch (err: any) {
      console.error('Error sincronizando con IGDB:', err.message);
      return false;
    }
  }
}
