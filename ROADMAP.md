# 🚀 Nexus Games — Roadmap & Funcionalidades Pendientes

Documento centralizado para registrar, priorizar y dar seguimiento a las características, mejoras y optimizaciones pendientes para **Nexus Games Launcher**.

---

## 📌 En Cola de Prioridad

### 🎵 1. Música de Fondo Ambiental / Por Juego (Estilo Consola)
- [x] **Música temática por juego (Estilo PS5 / Steam Deck):**
  - Reproducir el tema principal o banda sonora (OST) al abrir la ficha de detalles o detener el cursor sobre un juego.
  - Soporte para adjuntar archivo local (`.mp3`, `.ogg`, `.wav`, `.flac`, `.m4a`) o enlace directo de audio.
  - Almacenar el archivo de audio en el directorio de medios de Nexus mediante `game-media://` (registrado en `game_media` con `media_type = 'theme_music'`).
- [ ] **Música ambiental por Plataforma / Consola (Estilo Wii U / PS2 / GameCube):**
  - Pistas ambientales sutiles y nostálgicas que suenen al filtrar por una consola específica.
  - Búsqueda y descarga automática con 1 clic desde YouTube con presets icónicos para cada consola (PS2 Browser, Wii U WaraWara, GameCube Menu, etc.) o archivos locales.
  - Transición y crossfading inteligente: la música ambiental se atenúa o desvanece suavemente cuando se pasa el cursor sobre un juego o se entra en su ficha.
- [x] **Control de Reproducción y UX:**
  - **Debounce:** Retardo de 1.5 segundos antes de iniciar para evitar ruido al hacer scroll rápido.
  - **Fade-In / Fade-Out:** Transición de volumen suave al cambiar o salir de un juego.
  - **Silenciado automático:** Pausar la música inmediatamente al pulsar "Jugar" o detectar una sesión activa (`activeSession`).
  - **Ajustes:** Control deslizante de volumen de música ambiental (15-25% por defecto) y botón de Mute rápido en la cabecera.

---

## 🎮 Interfaz & Experiencia de Usuario (UI / UX)

### 🕹️ 2. Soporte Completo para Mandos & Modo Big Picture
- [ ] Integración con la Web Gamepad API para mandos de Xbox, PlayStation (DualShock / DualSense) y Switch Pro.
- [ ] Navegación por la biblioteca mediante D-Pad / Stick, selección con botón A/Cruz, volver con B/Círculo.
- [ ] Vista dedicada a pantalla completa (Modo Consola / TV) con selector rápido de filtros.

### 🏆 3. Notificación de Fin de Sesión & Hitos Personales
- [ ] Al cerrar un juego, mostrar un toast con resumen: *"Has jugado X minutos a [Título]. Total acumulado: Y horas"*.
- [ ] Distintivos y efectos de sonido al superar hitos de tiempo (ej. 10h, 50h, 100h) o marcar un juego como completado/masterizado.

### 📝 4. Galería de Capturas & Notas Personales por Juego
- [ ] Pestaña en los detalles para subir/ver capturas de pantalla tomadas durante las partidas.
- [ ] Bloc de notas integrado por juego (guías, códigos, misiones pendientes, impresiones personales).

---

## 💾 Partidas & Guardado (Calidad de Vida)

### 🔄 5. Backup & Sincronización de Partidas Guardadas (Cloud / Local)
- [ ] Detección o configuración de rutas de guardado (Save states y memoria de emuladores / rutas de guardado en PC).
- [ ] Copia de seguridad automática comprimida (ZIP) antes de iniciar y tras cerrar cada partida.
- [ ] Sincronización opcional con carpetas de Google Drive / Dropbox / OneDrive.

---

## 🌐 Integraciones & Datos

### 🏅 6. RetroAchievements
- [ ] Conexión con la API de RetroAchievements para juegos retro.
- [ ] Visualización de lista de logros desbloqueados y porcentaje de avance dentro de la ficha de cada juego.

### ⚡ 7. Scraper / Descargador Masivo de Metadatos
- [ ] Asistente para escanear y descargar automáticamente carátulas, fondos, logos y descripciones desde RAWG, IGDB y SteamGridDB para múltiples juegos a la vez.

---

## ⚡ Rendimiento & Optimizaciones Técnicas

- [x] Separación de tarjetas con `React.memo` (`GameGridCard`, `GameBoxartCard`).
- [x] Indicador persistente en el Sidebar con juego activo y contador de tiempo en vivo.
- [ ] Virtualización del Grid y Boxart con `@tanstack/react-virtual` para colecciones de más de 500 juegos.
- [ ] Lazy loading avanzado y cacheado de imágenes en memoria con baja resolución previa (blur-up).
