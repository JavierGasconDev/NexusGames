import axios from 'axios';

export interface TrailerCandidate {
  id: string;
  title: string;
  thumbnail: string;
  source: 'youtube' | 'direct';
}

export class TrailerService {
  /**
   * Busca tráilers oficiales en YouTube a partir del título del juego y la plataforma.
   */
  public async searchTrailers(gameTitle: string, platformName?: string): Promise<TrailerCandidate[]> {
    try {
      const cleanTitle = gameTitle
        .replace(/[™®]/g, '')
        .replace(/\s*\([^)]*\)/g, '')
        .trim();

      const query = `${cleanTitle} ${platformName || ''} official game trailer`.trim();

      const res = await axios.get(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept-Language': 'es-ES,es;q=0.9,en-US;q=0.8,en;q=0.7'
        },
        timeout: 6000
      });

      const html = res.data;
      const candidates: TrailerCandidate[] = [];
      const seenIds = new Set<string>();

      // Buscar patrones de videoId y título en el JSON embebido de YouTube
      const videoRegex = /"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})".*?"title":\{"runs":\[\{"text":"([^"]+)"\}\]/g;
      let match: RegExpExecArray | null;

      while ((match = videoRegex.exec(html)) !== null && candidates.length < 5) {
        const id = match[1];
        const title = match[2];
        if (!seenIds.has(id)) {
          seenIds.add(id);
          candidates.push({
            id,
            title,
            thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
            source: 'youtube'
          });
        }
      }

      // Fallback a regex simple si la estructura difiere
      if (candidates.length === 0) {
        const simpleMatches = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/g);
        if (simpleMatches) {
          for (const m of simpleMatches) {
            const idMatch = m.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
            if (idMatch && !seenIds.has(idMatch[1])) {
              const id = idMatch[1];
              seenIds.add(id);
              candidates.push({
                id,
                title: `${cleanTitle} Trailer`,
                thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
                source: 'youtube'
              });
              if (candidates.length >= 5) break;
            }
          }
        }
      }

      return candidates;
    } catch (err: any) {
      console.warn('[TrailerService] Error buscando trailers:', err.message);
      return [];
    }
  }
}

