import { spawn, exec } from "child_process";
import fs from "fs";
import http from "http";
import net from "net";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isWin = os.platform() === "win32";
const args = new Set(process.argv.slice(2));
const noBrowser = args.has("--no-open");

const XAMPP_DIR = process.env.XAMPP_DIR || "C:\\xampp";
const APACHE_PORT = Number(process.env.APACHE_PORT || 80);
const DB_PORT = Number(process.env.DB_PORT || 3307);
const BACKEND_PORT = Number(process.env.PORT || 5000);
const FRONTEND_PORT = Number(process.env.FRONTEND_PORT || 8080);

const URLS = [
  { label: "Frontend Application", url: `http://localhost:${FRONTEND_PORT}` },
  { label: "Backend API Health", url: `http://localhost:${BACKEND_PORT}/api/health` },
  {
    label: "XAMPP phpMyAdmin (mandir_xr_db)",
    url: `http://localhost${APACHE_PORT === 80 ? "" : `:${APACHE_PORT}`}/phpmyadmin/index.php?route=/database/structure&db=mandir_xr_db`,
  },
];

const colors = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  magenta: "\x1b[35m",
  dim: "\x1b[2m",
};

function banner() {
  console.log(`
${colors.yellow}${colors.bold}==================================================================
           MANDIR XR — COMPLETE STACK LAUNCHER
==================================================================${colors.reset}`);
}

function checkPort(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1200);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => resolve(false));
    socket.connect(port, host);
  });
}

async function waitForPort(port, maxAttempts = 40, intervalMs = 500) {
  for (let i = 0; i < maxAttempts; i++) {
    if (await checkPort(port)) return true;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  return false;
}

function checkHttpOk(url) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 2500 }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
  });
}

function openBrowserTab(url) {
  return new Promise((resolve) => {
    const cmd = isWin
      ? `cmd /c start "" "${url}"`
      : process.platform === "darwin"
      ? `open "${url}"`
      : `xdg-open "${url}"`;

    exec(cmd, (err) => {
      if (err) {
        console.log(`${colors.dim}  Note: Open manually -> ${url}${colors.reset}`);
      }
      resolve();
    });
  });
}

function killProcess(proc) {
  if (!proc || !proc.pid) return;
  if (isWin) {
    exec(`taskkill /pid ${proc.pid} /T /F`, () => {});
  } else {
    try {
      process.kill(-proc.pid, "SIGTERM");
    } catch {
      try {
        proc.kill("SIGTERM");
      } catch {}
    }
  }
}

async function ensureXamppApache() {
  process.stdout.write(`${colors.cyan}[1/4] Checking XAMPP Apache / phpMyAdmin (Port ${APACHE_PORT})...${colors.reset} `);
  if (await checkPort(APACHE_PORT)) {
    console.log(`${colors.green}Running${colors.reset}`);
    return true;
  }

  const httpdExe = path.join(XAMPP_DIR, "apache", "bin", "httpd.exe");
  if (!isWin || !fs.existsSync(httpdExe)) {
    console.log(`${colors.yellow}Not found at ${httpdExe}. Start Apache in XAMPP Control Panel.${colors.reset}`);
    return false;
  }

  console.log(`${colors.yellow}Stopped -> Starting XAMPP Apache...${colors.reset}`);
  const apache = spawn(httpdExe, [], {
    cwd: XAMPP_DIR,
    detached: true,
    stdio: "ignore",
  });
  apache.unref();

  const ready = await waitForPort(APACHE_PORT, 30, 500);
  if (ready) {
    console.log(`      ${colors.green}XAMPP Apache started on port ${APACHE_PORT}${colors.reset}`);
    return true;
  }
  console.log(`      ${colors.red}Timed out waiting for Apache on port ${APACHE_PORT}${colors.reset}`);
  return false;
}

async function ensureXamppMySQL() {
  process.stdout.write(`${colors.cyan}[2/4] Checking XAMPP MySQL (Port ${DB_PORT})...${colors.reset} `);
  if (await checkPort(DB_PORT)) {
    console.log(`${colors.green}Running${colors.reset}`);
    return true;
  }

  const mysqldExe = path.join(XAMPP_DIR, "mysql", "bin", "mysqld.exe");
  const myIni = path.join(XAMPP_DIR, "mysql", "bin", "my.ini");
  if (!isWin || !fs.existsSync(mysqldExe)) {
    console.log(`${colors.yellow}Not found at ${mysqldExe}. Start MySQL in XAMPP Control Panel.${colors.reset}`);
    return false;
  }

  console.log(`${colors.yellow}Stopped -> Starting XAMPP MySQL...${colors.reset}`);
  const mysqlArgs = fs.existsSync(myIni) ? [`--defaults-file=${myIni}`, "--standalone"] : ["--standalone"];
  const mysqld = spawn(mysqldExe, mysqlArgs, {
    cwd: XAMPP_DIR,
    detached: true,
    stdio: "ignore",
  });
  mysqld.unref();

  const ready = await waitForPort(DB_PORT, 30, 500);
  if (ready) {
    console.log(`      ${colors.green}XAMPP MySQL started on port ${DB_PORT}${colors.reset}`);
    return true;
  }
  console.log(`      ${colors.red}Timed out waiting for MySQL on port ${DB_PORT}${colors.reset}`);
  return false;
}

async function main() {
  banner();

  const spawnedChildren = [];

  // 1 & 2. Ensure XAMPP Apache (phpMyAdmin) and MySQL are running
  await ensureXamppApache();
  await ensureXamppMySQL();

  // 3. Ensure Express Backend (Port 5000)
  process.stdout.write(`${colors.cyan}[3/4] Checking Express Backend Server (Port ${BACKEND_PORT})...${colors.reset} `);
  const backendUp = await checkPort(BACKEND_PORT);
  if (backendUp) {
    const healthy = await checkHttpOk(`http://127.0.0.1:${BACKEND_PORT}/api/health`);
    console.log(
      healthy
        ? `${colors.green}Already running & healthy${colors.reset}`
        : `${colors.yellow}Port ${BACKEND_PORT} busy${colors.reset}`
    );
  } else {
    console.log(`${colors.yellow}Starting server.js...${colors.reset}`);
    const backend = spawn(process.execPath, ["server.js"], {
      cwd: __dirname,
      stdio: ["ignore", "pipe", "pipe"],
    });
    spawnedChildren.push(backend);

    backend.stdout.on("data", (data) => {
      const text = data.toString().trim();
      if (text) console.log(`${colors.cyan}[Backend]${colors.reset} ${text}`);
    });
    backend.stderr.on("data", (data) => {
      const text = data.toString().trim();
      if (text) console.error(`${colors.red}[Backend Error]${colors.reset} ${text}`);
    });

    const backendReady = await waitForPort(BACKEND_PORT, 40, 500);
    if (backendReady) {
      console.log(`      ${colors.green}Express Backend listening on port ${BACKEND_PORT}${colors.reset}`);
    } else {
      console.log(`      ${colors.red}Express Backend did not respond on port ${BACKEND_PORT}${colors.reset}`);
    }
  }

  // 4. Ensure Vite Frontend (Port 8080)
  process.stdout.write(`${colors.cyan}[4/4] Checking Vite Frontend Server (Port ${FRONTEND_PORT})...${colors.reset} `);
  const frontendUp = await checkPort(FRONTEND_PORT);
  if (frontendUp) {
    console.log(`${colors.green}Already running on port ${FRONTEND_PORT}${colors.reset}`);
  } else {
    console.log(`${colors.yellow}Starting Vite dev server...${colors.reset}`);
    const frontend = isWin
      ? spawn("cmd.exe", ["/c", "npm", "run", "dev"], { cwd: __dirname, stdio: ["ignore", "pipe", "pipe"] })
      : spawn("npm", ["run", "dev"], { cwd: __dirname, stdio: ["ignore", "pipe", "pipe"] });
    spawnedChildren.push(frontend);

    frontend.stdout.on("data", (data) => {
      const text = data.toString().trim();
      if (text) console.log(`${colors.magenta}[Frontend]${colors.reset} ${text}`);
    });
    frontend.stderr.on("data", (data) => {
      const text = data.toString().trim();
      if (text) console.error(`${colors.red}[Frontend Error]${colors.reset} ${text}`);
    });

    const frontendReady = await waitForPort(FRONTEND_PORT, 50, 500);
    if (frontendReady) {
      console.log(`      ${colors.green}Vite Frontend listening on port ${FRONTEND_PORT}${colors.reset}`);
    } else {
      console.log(`      ${colors.red}Vite Frontend did not respond on port ${FRONTEND_PORT}${colors.reset}`);
    }
  }

  // Clean shutdown of Node servers spawned by this launcher
  let exiting = false;
  const cleanup = () => {
    if (exiting) return;
    exiting = true;
    if (spawnedChildren.length > 0) {
      console.log(`\n${colors.yellow}Stopping Mandir XR app servers...${colors.reset}`);
      for (const proc of spawnedChildren) killProcess(proc);
    }
    setTimeout(() => process.exit(0), 400);
  };

  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);

  console.log(`
${colors.green}${colors.bold}==================================================================
  MANDIR XR COMPLETE STACK IS ONLINE!
==================================================================${colors.reset}
  ${colors.bold}1. Frontend Application :${colors.reset} ${colors.cyan}${URLS[0].url}${colors.reset}
  ${colors.bold}2. Backend API Health   :${colors.reset} ${colors.cyan}${URLS[1].url}${colors.reset}
  ${colors.bold}3. phpMyAdmin Database  :${colors.reset} ${colors.cyan}${URLS[2].url}${colors.reset}

  ${colors.bold}Pre-configured Test Accounts:${colors.reset}
     • Devotee / Volunteer : demo@mandirxr.com        / password123
     • Temple Administrator: admin@mandirxr.com       / admin123
     • Registered Devotee  : kavita.test@mandirxr.com / password123
==================================================================`);

  if (!noBrowser) {
    console.log(`${colors.dim}Opening Frontend, Backend Health, and phpMyAdmin in separate browser tabs...${colors.reset}\n`);
    for (const item of URLS) {
      await openBrowserTab(item.url);
      await new Promise((r) => setTimeout(r, 450));
    }
  }

  if (spawnedChildren.length > 0) {
    console.log(`${colors.yellow}Launcher active (streaming server logs). Press Ctrl+C to stop started servers.${colors.reset}\n`);
  } else {
    console.log(`${colors.green}All services are already active in the background and ready for use.${colors.reset}\n`);
  }
}

main().catch((err) => {
  console.error("Launcher error:", err);
  process.exit(1);
});
