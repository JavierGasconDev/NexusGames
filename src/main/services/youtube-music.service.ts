import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { Ytdl, Quality, chooseFormat } from '@distube/ytdl-core';

export interface YouTubeMusicCandidate {
  id: string;
  title: string;
  thumbnail: string;
  channel?: string;
}

export class YouTubeMusicService {
  private ytdl: Ytdl;

  constructor() {
    this.ytdl = new Ytdl();
  }

  /**
   * Busca temas musicales / OST en YouTube
   */
  public async searchMusic(gameTitle: string, customQuery?: string, platformName?: string): Promise<YouTubeMusicCandidate[]> {
    try {
      const cleanTitle = gameTitle
        .replace(/[™®]/g, '')
        .replace(/\s*\([^)]*\)/g, '')
        .trim();

      const query = customQuery && customQuery.trim().length > 0
        ? customQuery.trim()
        : `${cleanTitle} ${platformName || ''} OST main theme soundtrack`.trim();

      const res = await axios.get(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept-Language': 'es-ES,es;q=0.9,en-US;q=0.8,en;q=0.7'
        },
        timeout: 7000
      });

      const html = res.data;
      const candidates: YouTubeMusicCandidate[] = [];
      const seenIds = new Set<string>();

      const videoRegex = /"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})".*?"title":\{"runs":\[\{"text":"([^"]+)"\}\]/g;
      let match: RegExpExecArray | null;

      while ((match = videoRegex.exec(html)) !== null && candidates.length < 8) {
        const id = match[1];
        const title = match[2];
        if (!seenIds.has(id)) {
          seenIds.add(id);
          candidates.push({
            id,
            title,
            thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
          });
        }
      }

      // Fallback si la estructura cambia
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
                title: `${cleanTitle} OST`,
                thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
              });
              if (candidates.length >= 8) break;
            }
          }
        }
      }

      return candidates;
    } catch (err: any) {
      console.warn('[YouTubeMusicService] Error buscando canciones:', err.message);
      return [];
    }
  }

  /**
   * Descarga el audio de un vídeo de YouTube y lo guarda en la carpeta de medios de Nexus
   */
  public async downloadAudio(gameId: string, videoId: string): Promise<{ success: boolean; filePath?: string; title?: string; error?: string }> {
    try {
      const userDataPath = app.getPath('userData');
      const musicDir = path.join(userDataPath, 'media', 'music');
      if (!fs.existsSync(musicDir)) {
        fs.mkdirSync(musicDir, { recursive: true });
      }

      const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
      const info = await this.ytdl.getInfo(videoUrl);

      const chosen = chooseFormat(info.formats, {
        quality: Quality.HighestAudio,
        filter: { hasAudio: true, hasVideo: false }
      });

      const ext = chosen.container === 'mp4' ? '.m4a' : (chosen.container ? `.${chosen.container}` : '.m4a');
      const targetFilename = `${gameId}_theme${ext}`;
      const targetPath = path.join(musicDir, targetFilename);

      // Si existía un archivo de música previo con otra extensión, borrarlo
      ['.mp3', '.ogg', '.wav', '.flac', '.m4a', '.webm'].forEach((e) => {
        const oldFile = path.join(musicDir, `${gameId}_theme${e}`);
        if (oldFile !== targetPath && fs.existsSync(oldFile)) {
          try {
            fs.unlinkSync(oldFile);
          } catch {}
        }
      });

      // Descargar el stream de audio y escribirlo en disco
      const stream = this.ytdl.download(info, {
        quality: Quality.HighestAudio,
        filter: { hasAudio: true, hasVideo: false }
      });

      const writeStream = fs.createWriteStream(targetPath);
      stream.pipe(writeStream);

      await new Promise<void>((resolve, reject) => {
        writeStream.on('finish', () => resolve());
        writeStream.on('error', (err) => reject(err));
        stream.on('error', (err) => reject(err));
      });

      return {
        success: true,
        filePath: targetPath,
        title: info.videoDetails.title
      };
    } catch (err: any) {
      console.error('[YouTubeMusicService] Error descargando audio:', err);
      return {
        success: false,
        error: err.message || 'Error al descargar audio de YouTube'
      };
    }
  }
}
