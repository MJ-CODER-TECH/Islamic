"use strict";

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const cookieParser = require("cookie-parser");

const config = require("./config/env");
const { mountDocs } = require("./config/swagger");
const routes = require("./routes");
const ApiError = require("./utils/ApiError");
const { globalLimiter } = require("./middlewares/rateLimit.middleware");

const {
  requestId,
  requestLogger,
  sanitizeRequest,
  preventParameterPollution,
} = require("./middlewares/request.middleware");

const {
  notFoundHandler,
  createErrorHandler,
} = require("./middlewares/error.middleware");

const { health } = require("./controllers/platform.controllers");

const app = express();

app.disable("x-powered-by");

app.set("trust proxy", config.trustProxy);

app.set("etag", "weak");

/* ============================================================
   Security headers
   ============================================================ */

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },

    /*
     * Swagger needs its own CSP handling.
     * Uploaded PDFs/images get their own headers below.
     */
    contentSecurityPolicy: config.docs.enabled ? false : undefined,
  }),
);

/* ============================================================
   CORS
   ============================================================ */

const allowedOrigins = new Set(config.cors.origins);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(ApiError.forbidden("Origin not allowed by CORS"));
    },

    credentials: true,

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "X-App-Identifier",
      "X-App-Version",
      "X-Platform",
    ],

    exposedHeaders: [
      "X-Request-Id",
      "RateLimit-Limit",
      "RateLimit-Remaining",
      "RateLimit-Reset",
    ],

    maxAge: 600,
  }),
);

/* ============================================================
   Parsing
   ============================================================ */

app.use(compression());

app.use(
  express.json({
    limit: config.security.jsonBodyLimit,
  }),
);

app.use(
  express.urlencoded({
    extended: true,
    limit: config.security.urlencodedLimit,
    parameterLimit: 100,
  }),
);

app.use(cookieParser(config.cookie.secret));

/* ============================================================
   Request hygiene
   ============================================================ */

app.use(requestId);

app.use(sanitizeRequest);

app.use(preventParameterPollution);

app.use(requestLogger);

/* ============================================================
   Health
   ============================================================ */

app.get("/health", health);

app.use(globalLimiter);

/* ============================================================
   Local uploads
   ============================================================ */

if (config.storage.provider === "local") {
  app.use(
    "/uploads",
    express.static(config.storage.uploadDir, {
      dotfiles: "deny",
      index: false,

      /*
       * Browser/PDF viewer cache.
       */
      maxAge: "1d",

      /*
       * Important:
       *
       * The public website runs on localhost:5173
       * while the API runs on localhost:5000.
       *
       * The PDF must therefore be explicitly allowed
       * to be embedded by another origin.
       */
      setHeaders: (res, filePath) => {
        /* ------------------------------------------------------
           Cross-origin resource policy
        ------------------------------------------------------- */

        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");

        /* ------------------------------------------------------
           Allow iframe / embed
        ------------------------------------------------------- */

        res.removeHeader("X-Frame-Options");

        res.removeHeader("Content-Security-Policy");

        /*
         * Some Helmet versions/proxies can leave these headers
         * around. Explicitly remove them from uploaded files.
         */
        res.removeHeader("Frame-Options");

        /* ------------------------------------------------------
           PDF should be displayed inline
        ------------------------------------------------------- */

        if (filePath.toLowerCase().endsWith(".pdf")) {
          res.setHeader("Content-Disposition", "inline");

          res.setHeader("Content-Type", "application/pdf");

          /*
           * Useful for browser PDF viewer and page navigation.
           */
          res.setHeader("Accept-Ranges", "bytes");
        }

        /* ------------------------------------------------------
           Images can also be embedded cross-origin
        ------------------------------------------------------- */

        if (
          filePath.toLowerCase().endsWith(".jpg") ||
          filePath.toLowerCase().endsWith(".jpeg") ||
          filePath.toLowerCase().endsWith(".png") ||
          filePath.toLowerCase().endsWith(".webp") ||
          filePath.toLowerCase().endsWith(".gif")
        ) {
          res.removeHeader("Content-Disposition");
        }
      },
    }),
  );
}

/* ============================================================
   Versioned API
   ============================================================ */

app.use(config.apiPrefix, routes);

/* ============================================================
   Swagger
   ============================================================ */

mountDocs(app);

/* ============================================================
   404
   ============================================================ */

app.use(notFoundHandler);

/* ============================================================
   Central error handler
   ============================================================ */

app.use(
  createErrorHandler({
    exposeDetails: !config.isProduction,
  }),
);

module.exports = app;
