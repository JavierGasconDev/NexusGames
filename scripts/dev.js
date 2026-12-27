delete process.env.ELECTRON_RUN_AS_NODE;
const { spawn } = require('child_process');
const path = require('path');

const electronVitePkg = require.resolve('electron-vite/package.json');
const electronViteBin = path.join(path.dirname(electronVitePkg), 'bin', 'electron-vite.js');

const child = spawn(process.execPath, [electronViteBin, 'dev'], {
  stdio: 'inherit',
  env: process.env
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
