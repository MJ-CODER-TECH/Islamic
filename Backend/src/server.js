"use strict";

const http = require("http");
const path = require("path");
const fs = require("fs");
const net = require("net");
const { spawn } = require("child_process");

const config = require("./config/env");
const { logger } = require("./config/logger");
const { connectDatabase, disconnectDatabase } = require("./config/database");
const { startJobs, stopJobs } = require("./jobs");

const SHUTDOWN_TIMEOUT_MS = 10000;

/*
|--------------------------------------------------------------------------
| Quran AI configuration
|--------------------------------------------------------------------------
|
| Local development:
|
| Node Backend
|      ↓
| Python AI :8765
|      ↓
| WhisperX
|
| Python process automatically starts with Node.
|
*/

const QURAN_AI_ENABLED =
  String(process.env.QURAN_AI_AUTOSTART ?? "true").toLowerCase() !== "false";

const QURAN_AI_HOST = process.env.QURAN_AI_HOST || "127.0.0.1";

const QURAN_AI_PORT = Number(process.env.QURAN_AI_PORT || 8765);

const QURAN_AI_DIR =
  process.env.QURAN_AI_DIR ||
  path.resolve(process.cwd(), "quran-ai-auto-timing");

const QURAN_AI_SCRIPT =
  process.env.QURAN_AI_SCRIPT ||
  path.join(QURAN_AI_DIR, "quran_word_aligner.py");

const getPythonExecutable = () => {
  if (process.platform === "win32") {
    return (
      process.env.QURAN_AI_PYTHON ||
      path.join(QURAN_AI_DIR, ".venv", "Scripts", "python.exe")
    );
  }

  return (
    process.env.QURAN_AI_PYTHON ||
    path.join(QURAN_AI_DIR, ".venv", "bin", "python")
  );
};

let server;
let shuttingDown = false;
let quranAiProcess = null;

/*
|--------------------------------------------------------------------------
| Check whether a TCP port is already listening
|--------------------------------------------------------------------------
*/

const isPortOpen = (host, port) =>
  new Promise((resolve) => {
    const socket = new net.Socket();

    const finish = (result) => {
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(1000);

    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));

    socket.connect(port, host);
  });

/*
|--------------------------------------------------------------------------
| Wait for Python AI service
|--------------------------------------------------------------------------
*/

const waitForQuranAi = async ({ host, port, timeoutMs = 30000 }) => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (await isPortOpen(host, port)) {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  return false;
};

/*
|--------------------------------------------------------------------------
| Start Quran AI service
|--------------------------------------------------------------------------
*/

const startQuranAi = async () => {
  if (!QURAN_AI_ENABLED) {
    logger.info("Quran AI autostart disabled");

    return;
  }

  /*
   * If Python AI is already running, don't create
   * another instance.
   */
  if (await isPortOpen(QURAN_AI_HOST, QURAN_AI_PORT)) {
    logger.info(
      `Quran AI already running on ${QURAN_AI_HOST}:${QURAN_AI_PORT}`,
    );

    return;
  }

  /*
   * Validate AI directory.
   */
  if (!fs.existsSync(QURAN_AI_DIR)) {
    throw new Error(`Quran AI directory not found: ${QURAN_AI_DIR}`);
  }

  /*
   * Validate Python script.
   */
  if (!fs.existsSync(QURAN_AI_SCRIPT)) {
    throw new Error(`Quran AI script not found: ${QURAN_AI_SCRIPT}`);
  }

  const pythonExecutable = getPythonExecutable();

  if (!fs.existsSync(pythonExecutable)) {
    throw new Error(
      `Quran AI Python executable not found: ${pythonExecutable}`,
    );
  }

  logger.info("Starting Quran AI service...");

  logger.info(`Quran AI directory: ${QURAN_AI_DIR}`);

  logger.info(`Quran AI script: ${QURAN_AI_SCRIPT}`);

  logger.info(`Quran AI Python: ${pythonExecutable}`);

  logger.info(`Quran AI endpoint: http://${QURAN_AI_HOST}:${QURAN_AI_PORT}`);

  /*
   * Start Python.
   */
  quranAiProcess = spawn(pythonExecutable, [QURAN_AI_SCRIPT], {
    cwd: QURAN_AI_DIR,

    env: {
      ...process.env,

      QURAN_AI_HOST,
      QURAN_AI_PORT: String(QURAN_AI_PORT),
    },

    /*
     * Windows needs this disabled so the Python
     * process can receive signals from Node cleanly.
     */
    windowsHide: true,

    stdio: ["ignore", "pipe", "pipe"],
  });

  /*
   * Python stdout → Node logger
   */
  quranAiProcess.stdout.on("data", (chunk) => {
    const message = chunk.toString().trim();

    if (message) {
      logger.info(`[QURAN-AI] ${message}`);
    }
  });

  /*
   * Python stderr → Node logger
   */
  quranAiProcess.stderr.on("data", (chunk) => {
    const message = chunk.toString().trim();

    if (message) {
      logger.warn(`[QURAN-AI] ${message}`);
    }
  });

  quranAiProcess.on("error", (error) => {
    logger.error("Quran AI process failed to start", {
      message: error.message,
    });
  });

  quranAiProcess.on("exit", (code, signal) => {
    logger.warn("Quran AI process stopped", {
      code,
      signal,
    });

    quranAiProcess = null;
  });

  /*
   * Wait until Python actually starts listening.
   */
  logger.info("Waiting for Quran AI service...");

  const ready = await waitForQuranAi({
    host: QURAN_AI_HOST,
    port: QURAN_AI_PORT,
    timeoutMs: 60000,
  });

  if (!ready) {
    throw new Error(
      `Quran AI did not become ready on ${QURAN_AI_HOST}:${QURAN_AI_PORT} within 60 seconds.`,
    );
  }

  logger.info(`Quran AI service is READY on ${QURAN_AI_HOST}:${QURAN_AI_PORT}`);
};

/*
|--------------------------------------------------------------------------
| Stop Quran AI service
|--------------------------------------------------------------------------
*/

const stopQuranAi = async () => {
  if (!quranAiProcess) {
    return;
  }

  const child = quranAiProcess;

  quranAiProcess = null;

  logger.info("Stopping Quran AI service...");

  return new Promise((resolve) => {
    let resolved = false;

    const finish = () => {
      if (resolved) return;

      resolved = true;

      resolve();
    };

    child.once("exit", finish);

    /*
     * Windows
     */
    if (process.platform === "win32") {
      try {
        spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
          windowsHide: true,
        }).once("exit", finish);
      } catch {
        try {
          child.kill();
        } catch {
          // Ignore.
        }
      }
    } else {
      try {
        child.kill("SIGTERM");
      } catch {
        // Ignore.
      }
    }

    setTimeout(() => {
      try {
        child.kill();
      } catch {
        // Ignore.
      }

      finish();
    }, 5000).unref();
  });
};

/*
|--------------------------------------------------------------------------
| Graceful shutdown
|--------------------------------------------------------------------------
*/

const shutdown = async (signal, exitCode = 0) => {
  if (shuttingDown) return;

  shuttingDown = true;

  logger.info(`${signal} received: shutting down gracefully`);

  const forceExit = setTimeout(() => {
    logger.error("Forced shutdown after timeout");

    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  forceExit.unref();

  try {
    /*
     * Stop scheduled jobs.
     */
    stopJobs();

    /*
     * Stop Quran AI first.
     */
    await stopQuranAi();

    /*
     * Close HTTP server.
     */
    if (server) {
      await new Promise((resolve) => {
        server.close(resolve);
      });

      logger.info("HTTP server closed");
    }

    /*
     * Close MongoDB.
     */
    await disconnectDatabase();

    process.exit(exitCode);
  } catch (err) {
    logger.error("Error during shutdown", {
      message: err.message,
    });

    process.exit(1);
  }
};

/*
|--------------------------------------------------------------------------
| Start backend
|--------------------------------------------------------------------------
*/

const start = async () => {
  try {
    /*
     * Never accept traffic before MongoDB is ready.
     */
    await connectDatabase();

    /*
     * Start Quran AI before accepting backend traffic.
     *
     * This means:
     *
     * npm run dev
     *      ↓
     * MongoDB
     *      ↓
     * Python AI
     *      ↓
     * Express
     */
    await startQuranAi();

    const app = require("./app");

    server = http.createServer(app);

    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;

    server.listen(config.port, () => {
      logger.info(`Sunni Dawate Islami API listening on port ${config.port}`, {
        env: config.env,
        docs: config.docs.enabled ? `${config.apiPrefix}/docs` : "disabled",

        quranAi: QURAN_AI_ENABLED
          ? `http://${QURAN_AI_HOST}:${QURAN_AI_PORT}`
          : "disabled",
      });
    });

    startJobs();
  } catch (err) {
    logger.error("Failed to start server", {
      message: err.message,
      stack: err.stack,
    });

    await stopQuranAi();

    await disconnectDatabase();

    process.exit(1);
  }
};

/*
|--------------------------------------------------------------------------
| Process signals
|--------------------------------------------------------------------------
*/

process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", {
    message: reason && reason.message ? reason.message : String(reason),

    stack: reason && reason.stack ? reason.stack : undefined,
  });

  shutdown("unhandledRejection", 1);
});

process.on("uncaughtException", (err) => {
  logger.error("Uncaught exception", {
    message: err.message,
    stack: err.stack,
  });

  shutdown("uncaughtException", 1);
});

/*
|--------------------------------------------------------------------------
| Boot
|--------------------------------------------------------------------------
*/

start();
