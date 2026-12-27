export interface EmulatorProfile {
  platformId: string;
  name: string;
  extensions: string[];
  defaultExecutableName: {
    win32: string;
    linux: string;
    darwin: string;
  };
  launchArgsTemplate: string;
}

export const SUPPORTED_EMULATORS: EmulatorProfile[] = [
  {
    platformId: 'nds',
    name: 'melonDS / DeSmuME',
    extensions: ['.nds', '.dsi', '.zip', '.7z'],
    defaultExecutableName: {
      win32: 'melonDS.exe',
      linux: 'melonDS',
      darwin: 'melonDS.app'
    },
    launchArgsTemplate: '"{rom}"'
  },
  {
    platformId: 'gba',
    name: 'mGBA',
    extensions: ['.gba', '.gb', '.gbc', '.zip', '.7z'],
    defaultExecutableName: {
      win32: 'mGBA.exe',
      linux: 'mgba',
      darwin: 'mGBA.app'
    },
    launchArgsTemplate: '-f "{rom}"'
  },
  {
    platformId: 'n64',
    name: 'Simple64 / Project64',
    extensions: ['.n64', '.z64', '.v64', '.zip', '.7z'],
    defaultExecutableName: {
      win32: 'simple64-gui.exe',
      linux: 'simple64-gui',
      darwin: 'simple64.app'
    },
    launchArgsTemplate: '"{rom}"'
  },
  {
    platformId: 'ps1',
    name: 'DuckStation',
    extensions: ['.cue', '.chd', '.iso', '.pbp', '.bin'],
    defaultExecutableName: {
      win32: 'duckstation-qt-x64-ReleaseLTCG.exe',
      linux: 'duckstation-qt-x64.AppImage',
      darwin: 'DuckStation.app'
    },
    launchArgsTemplate: '-batch -fullscreen "{rom}"'
  },
  {
    platformId: 'psp',
    name: 'PPSSPP',
    extensions: ['.iso', '.cso', '.chd', '.pbp'],
    defaultExecutableName: {
      win32: 'PPSSPPWindows64.exe',
      linux: 'PPSSPPSDL',
      darwin: 'PPSSPPSDL.app'
    },
    launchArgsTemplate: '"{rom}"'
  },
  {
    platformId: 'ps2',
    name: 'PCSX2',
    extensions: ['.iso', '.chd', '.bin', '.cso'],
    defaultExecutableName: {
      win32: 'pcsx2-qtx64.exe',
      linux: 'pcsx2-Qt.AppImage',
      darwin: 'PCSX2.app'
    },
    launchArgsTemplate: '-batch -nogui -fullscreen "{rom}"'
  },
  {
    platformId: 'snes',
    name: 'RetroArch (Snes9x)',
    extensions: ['.sfc', '.smc', '.zip', '.7z'],
    defaultExecutableName: {
      win32: 'retroarch.exe',
      linux: 'retroarch',
      darwin: 'RetroArch.app'
    },
    launchArgsTemplate: '-L cores/snes9x_libretro.dll -f "{rom}"'
  },
  {
    platformId: 'gamecube_wii',
    name: 'Dolphin',
    extensions: ['.iso', '.gcm', '.rvz', '.wbfs', '.ciso'],
    defaultExecutableName: {
      win32: 'Dolphin.exe',
      linux: 'dolphin-emu',
      darwin: 'Dolphin.app'
    },
    launchArgsTemplate: '-b -e "{rom}"'
  },
  {
    platformId: 'ps3',
    name: 'RPCS3',
    extensions: ['.iso', '.eboot.bin'],
    defaultExecutableName: {
      win32: 'rpcs3.exe',
      linux: 'rpcs3.AppImage',
      darwin: 'rpcs3.app'
    },
    launchArgsTemplate: '--no-gui "{rom}"'
  },
  {
    platformId: 'switch',
    name: 'Ryujinx',
    extensions: ['.nsp', '.xci'],
    defaultExecutableName: {
      win32: 'Ryujinx.exe',
      linux: 'Ryujinx',
      darwin: 'Ryujinx.app'
    },
    launchArgsTemplate: '--fullscreen "{rom}"'
  }
];

