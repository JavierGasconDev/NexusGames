import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { app } from 'electron';

export const CONSOLE_HARDWARE_IMAGES: Record<string, string> = {
  ps1: 'https://upload.wikimedia.org/wikipedia/en/9/9e/PlayStation-SCPH-1000-with-Controller.png',
  ps2: 'https://upload.wikimedia.org/wikipedia/commons/d/dc/Sony_PlayStation_2.png',
  ps3: 'https://upload.wikimedia.org/wikipedia/commons/1/1e/PS3_consoles_montage_HQ.png',
  psp: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/PSP-1000.png',
  gamecube_wii: 'https://upload.wikimedia.org/wikipedia/commons/2/2b/GameCube-Console-Set.png',
  switch: 'https://upload.wikimedia.org/wikipedia/commons/b/bc/Nintendo-Switch-wJoyCons-BlRd-Standing-FL.png',
  n64: 'https://upload.wikimedia.org/wikipedia/commons/0/02/N64-Console-Set.png',
  snes: 'https://upload.wikimedia.org/wikipedia/commons/3/36/SNES-Mod1-Console-Set.png',
  gba: 'https://upload.wikimedia.org/wikipedia/commons/0/0b/Nintendo-Game-Boy-Advance-Purple-FL.png',
  nds: 'https://upload.wikimedia.org/wikipedia/commons/a/a3/Nintendo-DS-Fat-Blue.png',
  '3ds': 'https://upload.wikimedia.org/wikipedia/commons/0/0a/Nintendo-3DS-AquaOpen.png',
  n3ds: 'https://upload.wikimedia.org/wikipedia/commons/0/0a/Nintendo-3DS-AquaOpen.png',
  wiiu: 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Wii_U_Console_and_Gamepad.png',
  pc: 'https://upload.wikimedia.org/wikipedia/commons/0/04/MSI-Gaming-PC_2024-09-30.png',
  pc_steam: 'https://upload.wikimedia.org/wikipedia/commons/5/5d/Steam_Deck_%28front%29.png'
};

export class ConsoleMediaService {
  private consolesDir: string;

  constructor() {
    this.consolesDir = path.join(app.getPath('userData'), 'media', 'consoles');
    if (!fs.existsSync(this.consolesDir)) {
      fs.mkdirSync(this.consolesDir, { recursive: true });
    }
  }

  public getConsoleImagePath(platformId: string): string | null {
    const filePath = path.join(this.consolesDir, `${platformId}.png`);
    if (fs.existsSync(filePath)) {
      return filePath;
    }
    this.ensureConsoleImage(platformId);
    return null;
  }

  public async ensureConsoleImage(platformId: string): Promise<string | null> {
    const url = CONSOLE_HARDWARE_IMAGES[platformId];
    if (!url) return null;

    const dest = path.join(this.consolesDir, `${platformId}.png`);
    if (fs.existsSync(dest)) return dest;

    try {
      const res = await axios.get(url, {
        responseType: 'arraybuffer',
        headers: { 'User-Agent': 'NexusGamesLauncherBot/1.0 (https://github.com/JavierGasconDev/NexusGames)' },
        timeout: 10000
      });
      fs.writeFileSync(dest, Buffer.from(res.data));
      return dest;
    } catch {
      return null;
    }
  }
}

