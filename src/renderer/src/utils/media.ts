/**
 * Utilidad para resolver y normalizar URLs de carátulas y capturas.
 * Soporta tanto archivos descargados en el disco local mediante el protocolo game-media://
 * como URLs remotas (HTTP / HTTPS).
 */
export function getCoverUrl(coverPath?: string | null): string {
  if (!coverPath) return '';
  
  // Si ya es una URL remota de internet
  if (coverPath.startsWith('http://') || coverPath.startsWith('https://')) {
    return coverPath;
  }

  // Si es una ruta local de disco de Windows o Unix, la codificamos dentro del query param del esquema
  return `game-media://nexus/media?path=${encodeURIComponent(coverPath)}`;
}

