# Nexus Games

Biblioteca y lanzador de videojuegos de escritorio con una interfaz centrada en la colección personal.

## Funcionalidades del proyecto

- Biblioteca local de videojuegos con vistas de cuadrícula y lista.
- Lanzamiento de juegos de PC y títulos gestionados mediante emuladores.
- Detección de bibliotecas instaladas de Steam y organización de ROMs.
- Metadatos y carátulas para las fichas de juego.
- Seguimiento de sesiones y navegación con mando.

## Tecnologías

Electron, React, TypeScript, SQLite, Tailwind CSS y Vite.

## Arquitectura

La aplicación separa el proceso principal de Electron, la capa preload y la interfaz React. SQLite conserva la información local de la biblioteca.

## Desarrollo local

El proyecto utiliza Node.js y npm. Cuando el código esté disponible, desde la raíz se podrán instalar las dependencias e iniciar el entorno de desarrollo

~~~powershell
npm ci
npm run dev
~~~

Para generar la compilación

~~~powershell
npm run build
~~~

Para empaquetar la aplicación

~~~powershell
npm run package
~~~

También puedes generar el instalador específico para Windows o solo el directorio desempaquetado (la salida se guarda en `dist/`):

~~~powershell
npm run package:win
npm run package:dir
~~~

## Estado del repositorio

Este repositorio contiene únicamente la documentación inicial. El código fuente todavía no se ha publicado.

## Autor

Javier Gascón Pinedo
