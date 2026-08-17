const { app, BrowserWindow, session, shell } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const WEB_PORT = 4173;
const API_PORT = 8765;
const WEB_ORIGIN = `http://127.0.0.1:${WEB_PORT}`;
const API_HEALTH_URL = `http://127.0.0.1:${API_PORT}/api/v1/health`;
const DEFAULT_OLLAMA_BASE_URL = 'http://127.0.0.1:11434';

let backendProcess = null;
let ollamaProcess = null;
let staticServer = null;
let mainWindow = null;

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

function getWebRoot() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'web')
    : path.resolve(__dirname, '../frontend/dist');
}

function getBackendCommand() {
  if (app.isPackaged) {
    return {
      command: path.join(process.resourcesPath, 'backend', 'lingua-local-api'),
      args: [],
      cwd: app.getPath('userData'),
    };
  }

  return {
    command: path.resolve(__dirname, '../.venv/bin/python'),
    args: [path.resolve(__dirname, '../backend/run_desktop.py')],
    cwd: path.resolve(__dirname, '../backend'),
  };
}

function getOllamaBaseUrl() {
  return (process.env.OLLAMA_BASE_URL ?? DEFAULT_OLLAMA_BASE_URL).replace(/\/+$/, '');
}

function getOllamaCommand() {
  const candidates =
    process.platform === 'darwin'
      ? ['/opt/homebrew/bin/ollama', '/usr/local/bin/ollama']
      : ['/usr/local/bin/ollama'];
  return candidates.find((candidate) => fs.existsSync(candidate)) ?? 'ollama';
}

function usesLocalOllama() {
  try {
    const hostname = new URL(getOllamaBaseUrl()).hostname;
    return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]';
  } catch {
    return false;
  }
}

async function ollamaIsRunning() {
  try {
    const response = await fetch(`${getOllamaBaseUrl()}/api/tags`, {
      signal: AbortSignal.timeout(900),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForOllama(timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await ollamaIsRunning()) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

async function ensureOllama() {
  if (await ollamaIsRunning()) return true;
  if (!usesLocalOllama()) return false;

  const logPath = path.join(app.getPath('userData'), 'ollama.log');
  const logFd = fs.openSync(logPath, 'a');
  const child = spawn(getOllamaCommand(), ['serve'], {
    cwd: app.getPath('userData'),
    env: process.env,
    stdio: ['ignore', logFd, logFd],
  });
  ollamaProcess = child;

  let logClosed = false;
  const closeLog = () => {
    if (!logClosed) {
      fs.closeSync(logFd);
      logClosed = true;
    }
  };
  const clearOwnedProcess = () => {
    if (ollamaProcess === child) ollamaProcess = null;
    closeLog();
  };
  child.once('exit', clearOwnedProcess);
  child.once('error', (error) => {
    console.error(`Unable to start Ollama: ${error.message}`);
    clearOwnedProcess();
  });

  const started = await new Promise((resolve) => {
    child.once('spawn', () => resolve(true));
    child.once('error', () => resolve(false));
  });
  return started ? waitForOllama() : false;
}

async function apiIsRunning() {
  try {
    const response = await fetch(API_HEALTH_URL, { signal: AbortSignal.timeout(900) });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForApi(timeoutMs = 25000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await apiIsRunning()) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

async function ensureBackend() {
  if (await apiIsRunning()) return true;

  const dataDir = path.join(app.getPath('userData'), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const logPath = path.join(app.getPath('userData'), 'backend.log');
  const logFd = fs.openSync(logPath, 'a');
  const backend = getBackendCommand();

  backendProcess = spawn(backend.command, backend.args, {
    cwd: backend.cwd,
    env: {
      ...process.env,
      CORS_ORIGINS: WEB_ORIGIN,
      LINGUA_API_PORT: String(API_PORT),
      LINGUA_DATA_DIR: dataDir,
      OLLAMA_BASE_URL: getOllamaBaseUrl(),
      OLLAMA_MODEL: process.env.OLLAMA_MODEL ?? 'qwen3.5:9b-mlx',
    },
    stdio: ['ignore', logFd, logFd],
  });
  backendProcess.once('exit', () => {
    backendProcess = null;
    fs.closeSync(logFd);
  });

  return waitForApi();
}

function startStaticServer() {
  const webRoot = path.resolve(getWebRoot());
  const indexPath = path.join(webRoot, 'index.html');

  if (!fs.existsSync(indexPath)) {
    throw new Error(`Desktop web bundle is missing: ${indexPath}`);
  }

  staticServer = http.createServer((request, response) => {
    const requestUrl = new URL(request.url ?? '/', WEB_ORIGIN);
    const pathname = decodeURIComponent(requestUrl.pathname);
    const requestedPath = pathname === '/' ? indexPath : path.resolve(webRoot, `.${pathname}`);
    const safePath = requestedPath.startsWith(`${webRoot}${path.sep}`) ? requestedPath : indexPath;
    const filePath = fs.existsSync(safePath) && fs.statSync(safePath).isFile() ? safePath : indexPath;
    const extension = path.extname(filePath).toLowerCase();

    response.setHeader('Content-Type', mimeTypes[extension] ?? 'application/octet-stream');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; ` +
        `img-src 'self' data: blob:; connect-src 'self' http://127.0.0.1:${API_PORT}`
    );
    response.setHeader(
      'Cache-Control',
      extension === '.html' ? 'no-store' : 'public, max-age=31536000, immutable'
    );
    fs.createReadStream(filePath)
      .on('error', () => {
        if (!response.headersSent) response.writeHead(500);
        response.end('Unable to load the desktop application.');
      })
      .pipe(response);
  });

  return new Promise((resolve, reject) => {
    staticServer.once('error', reject);
    staticServer.listen(WEB_PORT, '127.0.0.1', resolve);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 900,
    minWidth: 960,
    minHeight: 680,
    backgroundColor: '#F4F1E8',
    show: false,
    title: 'Lingua Local',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(WEB_ORIGIN)) event.preventDefault();
  });
  mainWindow.webContents.on('did-fail-load', (_event, code, description) => {
    console.error(`Desktop renderer failed to load (${code}): ${description}`);
  });
  mainWindow.once('ready-to-show', async () => {
    mainWindow.show();
    const screenshotPath = process.env.LINGUA_SCREENSHOT_PATH;
    if (screenshotPath) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const image = await mainWindow.webContents.capturePage();
      fs.writeFileSync(screenshotPath, image.toPNG());
    }
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  void mainWindow.loadURL(WEB_ORIGIN);
}

function stopOwnedProcesses() {
  if (backendProcess && !backendProcess.killed) backendProcess.kill('SIGTERM');
  if (ollamaProcess && !ollamaProcess.killed) ollamaProcess.kill('SIGTERM');
  if (staticServer) staticServer.close();
}

const singleInstance = app.requestSingleInstanceLock();
if (!singleInstance) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
      callback(false);
    });
    await startStaticServer();
    await ensureOllama();
    await ensureBackend();
    createWindow();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
  app.on('before-quit', stopOwnedProcesses);
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
