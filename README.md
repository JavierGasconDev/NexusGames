# Nexus Games

Nexus es una biblioteca y lanzador de videojuegos de escritorio. Reúne juegos de PC y colecciones de emulación en una interfaz inspirada en las bibliotecas de consola. La aplicación conserva los datos de la colección en SQLite para poder consultar y gestionar la biblioteca sin conexión.

## Funcionalidades

- Biblioteca con vistas de cuadrícula, carátulas y lista, filtros y favoritos.
- Detección de juegos instalados de Steam, Epic Games y GOG.
- Escaneo de carpetas de ROMs y lanzamiento mediante perfiles de emuladores.
- Fichas de juego con metadatos, carátulas, tráileres y tiempos de juego.
- Integraciones de metadatos y medios con RAWG, SteamGridDB y HowLongToBeat.
- Música temática por juego, colecciones y listas de clasificación.
- Navegación con mando mediante Gamepad API.

Las integraciones en línea requieren conexión y, cuando el proveedor lo solicite, sus credenciales correspondientes. La biblioteca local puede utilizarse sin conexión.

## Tecnologías

Electron, React, TypeScript, Vite, Tailwind CSS, Zustand y SQLite mediante better-sqlite3.

## Requisitos

- Node.js LTS reciente y npm.
- Para lanzar juegos emulados, los emuladores correspondientes instalados y configurados.

## Desarrollo local

Clona el repositorio e instala las dependencias desde su raíz.

~~~powershell
git clone https://github.com/JavierGasconDev/NexusGames.git
cd NexusGames
npm ci
npm run dev
~~~

El comando de desarrollo inicia Electron con recarga de la interfaz.

## Compilación y distribución

~~~powershell
npm run build
npm run preview
~~~

Para generar paquetes de distribución:

~~~powershell
npm run package
npm run package:win
npm run package:dir
~~~

Los paquetes se generan en `dist/`. `package:win` genera el instalador de Windows y `package:dir` crea un directorio desempaquetado.

## Estructura

~~~text
src/
  main/       Proceso principal, base de datos y servicios de la biblioteca
  preload/    Puente entre Electron y la interfaz
  renderer/   Interfaz React, componentes, estado y navegación
scripts/      Scripts de desarrollo
icons/        Iconos de la aplicación
~~~

El proceso principal gestiona la persistencia, la detección de bibliotecas y el lanzamiento de juegos. La interfaz se comunica con él a través del puente preload.

## Autor

Javier Gascón Pinedo
