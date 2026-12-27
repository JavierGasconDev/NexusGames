/**
 * Servicio de integración con HowLongToBeat (HLTB).
 * Usa el nuevo endpoint oficial interno de HLTB:
 * 1. GET /api/search/site/init?t=... para obtener el x-auth-token dinámico.
 * 2. POST /api/search/site con cabecera x-auth-token.
 */

import https from 'https';
import http from 'http';
import { URL } from 'url';

export interface HltbResult {
  id: number;
  title: string;
  imageUrl: string;
  mainStory: number | null;    // en horas, null si no disponible
  mainExtra: number | null;    // en horas
  completionist: number | null; // en horas
  url: string;
}

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/**
 * Realiza una petición HTTP/HTTPS y devuelve el body como string.
 */
function fetchHttp(url: string, options: http.RequestOptions, body?: string): Promise<{ status: number; data: string }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const isHttps = parsed.protocol === 'https:';
    const lib = isHttps ? https : http;

    const reqOptions: http.RequestOptions = {
      hostname: parsed.hostname,
      port: parsed.port || (isHttps ? 443 : 80),
      path: parsed.pathname + (parsed.search || ''),
      method: options.method || 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        'Referer': 'https://howlongtobeat.com/',
        'Origin': 'https://howlongtobeat.com',
        ...(options.headers || {})
      }
    };

    const req = lib.request(reqOptions, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode || 200, data }));
    });

    req.on('error', reject);
    req.setTimeout(12000, () => { req.destroy(); reject(new Error('HLTB timeout')); });

    if (body) req.write(body);
    req.end();
  });
}

/**
 * Convierte los segundos de HLTB a horas (redondeado a 1 decimal).
 */
function secToHours(seconds: number | null | undefined): number | null {
  if (!seconds || seconds <= 0) return null;
  return Math.round((seconds / 3600) * 10) / 10;
}

export class HltbService {
  private cachedToken: string | null = null;
  private tokenFetchedAt: number = 0;
  private readonly TOKEN_TTL_MS = 10 * 60 * 1000; // 10 minutos

  /**
   * Obtiene el token de seguridad dinámico de HLTB desde su endpoint oficial /api/search/site/init
   */
  private async getToken(forceRefresh = false): Promise<string> {
    const now = Date.now();
    if (!forceRefresh && this.cachedToken && now - this.tokenFetchedAt < this.TOKEN_TTL_MS) {
      return this.cachedToken;
    }

    try {
      const res = await fetchHttp(`https://howlongtobeat.com/api/search/site/init?t=${now}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      if (res.status === 200) {
        const json = JSON.parse(res.data);
        if (json.token && typeof json.token === 'string') {
          this.cachedToken = json.token;
          this.tokenFetchedAt = now;
          return json.token;
        }
      }
    } catch (err) {
      console.warn('Error obteniendo token inicial de HLTB:', err);
    }

    return this.cachedToken || '';
  }

  async search(title: string): Promise<HltbResult[]> {
    if (!title || !title.trim()) return [];

    let token = await this.getToken();

    const payload = JSON.stringify({
      searchType: 'games',
      searchTerms: title.trim().split(/\s+/),
      searchPage: 1,
      size: 15,
      searchOptions: {
        games: {
          userId: 0,
          platform: '',
          sortCategory: 'popular',
          rangeCategory: 'main',
          rangeTime: { min: null, max: null },
          gameplay: { perspective: '', flow: '', genre: '', subGenre: '' },
          rangeYear: { min: '', max: '' },
          modifier: ''
        },
        users: { sortCategory: 'postcount' },
        lists: { sortCategory: 'follows' },
        filter: '',
        sort: 0,
        randomizer: 0
      },
      useCache: true
    });

    let res = await fetchHttp('https://howlongtobeat.com/api/search/site', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload).toString(),
        'x-auth-token': token,
        'Accept': 'application/json'
      }
    }, payload);

    // Si el token expiró (403), refrescamos token y reintentamos una vez
    if (res.status === 403) {
      token = await this.getToken(true);
      res = await fetchHttp('https://howlongtobeat.com/api/search/site', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload).toString(),
          'x-auth-token': token,
          'Accept': 'application/json'
        }
      }, payload);
    }

    if (res.status !== 200) {
      console.warn('HLTB search returned status:', res.status, res.data);
      return [];
    }

    const json = JSON.parse(res.data);
    const data: any[] = json?.data || [];

    return data.map((item: any) => ({
      id: item.game_id,
      title: item.game_name,
      imageUrl: item.game_image
        ? `https://howlongtobeat.com/games/${item.game_image}`
        : '',
      mainStory: secToHours(item.comp_main),
      mainExtra: secToHours(item.comp_plus),
      completionist: secToHours(item.comp_100),
      url: `https://howlongtobeat.com/game/${item.game_id}`
    }));
  }
}
