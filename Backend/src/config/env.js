'use strict';

const path = require('path');
const dotenv = require('dotenv');

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';
const isDevelopment = !isProduction && !isTest;

// Load .env
// Never overrides variables already present in process environment.
dotenv.config({
  path: path.resolve(
    __dirname,
    '../../',
    isTest ? '.env.test' : '.env'
  ),
});

const missing = [];

const get = (
  name,
  {
    required = false,
    fallback,
  } = {}
) => {
  const raw = process.env[name];

  if (
    raw === undefined ||
    raw === ''
  ) {
    if (
      required &&
      isProduction
    ) {
      missing.push(name);
    }

    return fallback;
  }

  return raw;
};

const toInt = (
  value,
  fallback
) => {
  const n = parseInt(
    value,
    10
  );

  return Number.isFinite(n)
    ? n
    : fallback;
};

const toBool = (
  value,
  fallback = false
) => {
  if (
    value === undefined ||
    value === null ||
    value === ''
  ) {
    return fallback;
  }

  return [
    '1',
    'true',
    'yes',
    'on',
  ].includes(
    String(value).toLowerCase()
  );
};

const toList = (
  value
) =>
  value
    ? String(value)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

const parseTrustProxy = (
  value
) => {
  if (
    value === undefined
  ) {
    return isProduction
      ? 1
      : false;
  }

  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  const n = parseInt(
    value,
    10
  );

  return Number.isFinite(n)
    ? n
    : value;
};

// Insecure defaults are ONLY ever used outside production.
const devSecret = (
  name
) =>
  isTest
    ? `test-only-${name}-secret-value-0123456789`
    : `insecure-dev-${name}-secret-change-me-0123456789`;

const port = toInt(
  get('PORT'),
  5000
);

const rootDir =
  path.resolve(
    __dirname,
    '../../'
  );

const config = {
  env: NODE_ENV,

  isProduction,

  isTest,

  isDevelopment,

  port,

  rootDir,

  apiPrefix: '/api/v1',

  trustProxy:
    parseTrustProxy(
      get('TRUST_PROXY')
    ),

  // ========================================================
  // MongoDB
  // ========================================================

  mongo: {
    uri: get(
      'MONGODB_URI',
      {
        required: true,
        fallback:
          'mongodb://127.0.0.1:27017/sunni_dawate_islami',
      }
    ),

    maxRetries: toInt(
      get(
        'MONGODB_MAX_RETRIES'
      ),
      5
    ),

    retryDelayMs: toInt(
      get(
        'MONGODB_RETRY_DELAY_MS'
      ),
      3000
    ),
  },

  // ========================================================
  // JWT
  // ========================================================

  jwt: {
    accessSecret: get(
      'JWT_ACCESS_SECRET',
      {
        required: true,
        fallback:
          devSecret('access'),
      }
    ),

    refreshSecret: get(
      'JWT_REFRESH_SECRET',
      {
        required: true,
        fallback:
          devSecret('refresh'),
      }
    ),

    accessExpiresIn: get(
      'JWT_ACCESS_EXPIRES_IN',
      {
        fallback: '15m',
      }
    ),

    refreshExpiresIn: get(
      'JWT_REFRESH_EXPIRES_IN',
      {
        fallback: '7d',
      }
    ),

    issuer: get(
      'JWT_ISSUER',
      {
        fallback:
          'sunni-dawate-islami-api',
      }
    ),

    audience: get(
      'JWT_AUDIENCE',
      {
        fallback:
          'sunni-dawate-islami-clients',
      }
    ),
  },

  // ========================================================
  // Cookie
  // ========================================================

  cookie: {
    secret: get(
      'COOKIE_SECRET',
      {
        required: true,
        fallback:
          devSecret('cookie'),
      }
    ),

    refreshTokenName:
      'sdi_refresh_token',

    domain:
      get('COOKIE_DOMAIN'),

    secure:
      isProduction,

    sameSite: get(
      'COOKIE_SAME_SITE',
      {
        fallback: 'lax',
      }
    ),
  },

  // ========================================================
  // CORS
  // ========================================================

  cors: {
    origins: [
      ...new Set(
        [
          ...toList(
            get('CORS_ORIGINS')
          ),

          get(
            'ADMIN_PANEL_URL'
          ),

          get('WEBSITE_URL'),

          get(
            'FRONTEND_URL'
          ),
        ]
          .filter(Boolean)
          .map((o) =>
            o.replace(
              /\/+$/,
              ''
            )
          )
      ),
    ],
  },

  // ========================================================
  // URLs
  // ========================================================

  urls: {
    frontend: get(
      'FRONTEND_URL',
      {
        fallback:
          'http://localhost:3000',
      }
    ),

    adminPanel: get(
      'ADMIN_PANEL_URL',
      {
        fallback:
          'http://localhost:5173',
      }
    ),

    website: get(
      'WEBSITE_URL',
      {
        fallback:
          'http://localhost:3000',
      }
    ),

    publicBase: (
      get(
        'PUBLIC_BASE_URL',
        {
          fallback:
            `http://localhost:${port}`,
        }
      ) || ''
    ).replace(
      /\/+$/,
      ''
    ),
  },

  // ========================================================
  // Mobile
  // ========================================================

  mobile: {
    appIdentifier:
      get(
        'MOBILE_APP_IDENTIFIER'
      ),

    requireIdentifier:
      toBool(
        get(
          'REQUIRE_APP_IDENTIFIER'
        ),
        false
      ),
  },

  // ========================================================
  // SMTP
  // ========================================================

  smtp: {
    host:
      get('SMTP_HOST'),

    port: toInt(
      get('SMTP_PORT'),
      587
    ),

    secure:
      toBool(
        get('SMTP_SECURE'),
        false
      ),

    user:
      get('SMTP_USER'),

    password:
      get('SMTP_PASSWORD'),

    from: get(
      'EMAIL_FROM',
      {
        fallback:
          'Sunni Dawate Islami <no-reply@example.org>',
      }
    ),
  },

  // ========================================================
  // Security
  // ========================================================

  security: {
    bcryptRounds:
      toInt(
        get(
          'BCRYPT_SALT_ROUNDS'
        ),
        isTest ? 4 : 12
      ),

    maxLoginAttempts:
      toInt(
        get(
          'MAX_LOGIN_ATTEMPTS'
        ),
        5
      ),

    lockoutMinutes:
      toInt(
        get(
          'ACCOUNT_LOCKOUT_MINUTES'
        ),
        15
      ),

    passwordResetExpiresMinutes:
      toInt(
        get(
          'PASSWORD_RESET_EXPIRES_MINUTES'
        ),
        30
      ),

    jsonBodyLimit:
      get(
        'JSON_BODY_LIMIT',
        {
          fallback: '1mb',
        }
      ),

    urlencodedLimit:
      get(
        'URLENCODED_BODY_LIMIT',
        {
          fallback: '1mb',
        }
      ),
  },

  // ========================================================
  // Rate limits
  // ========================================================

  rateLimit: {
    global: {
      windowMs:
        15 * 60 * 1000,

      max: toInt(
        get(
          'RATE_LIMIT_GLOBAL_MAX'
        ),
        1000
      ),
    },

    login: {
      windowMs:
        15 * 60 * 1000,

      max: toInt(
        get(
          'RATE_LIMIT_LOGIN_MAX'
        ),
        10
      ),
    },

    passwordReset: {
      windowMs:
        60 * 60 * 1000,

      max: toInt(
        get(
          'RATE_LIMIT_PASSWORD_RESET_MAX'
        ),
        5
      ),
    },

    public: {
      windowMs:
        60 * 1000,

      max: toInt(
        get(
          'RATE_LIMIT_PUBLIC_MAX'
        ),
        120
      ),
    },

    admin: {
      windowMs:
        15 * 60 * 1000,

      max: toInt(
        get(
          'RATE_LIMIT_ADMIN_MAX'
        ),
        600
      ),
    },

    upload: {
      windowMs:
        60 * 60 * 1000,

      max: toInt(
        get(
          'RATE_LIMIT_UPLOAD_MAX'
        ),
        60
      ),
    },
  },

  // ========================================================
  // Storage
  // ========================================================

  storage: {
    provider: get(
      'STORAGE_PROVIDER',
      {
        fallback: 'local',
      }
    ),

    uploadDir:
      path.resolve(
        rootDir,
        get(
          'UPLOAD_DIR',
          {
            fallback:
              './uploads',
          }
        )
      ),

    tmpDir:
      path.resolve(
        rootDir,
        get(
          'UPLOAD_DIR',
          {
            fallback:
              './uploads',
          }
        ),
        '.tmp'
      ),

    maxFileSizeMb: {
      image: toInt(
        get(
          'MAX_UPLOAD_MB_IMAGE'
        ),
        5
      ),

      pdf: toInt(
        get(
          'MAX_UPLOAD_MB_PDF'
        ),
        50
      ),

      audio: toInt(
        get(
          'MAX_UPLOAD_MB_AUDIO'
        ),
        100
      ),

      video: toInt(
        get(
          'MAX_UPLOAD_MB_VIDEO'
        ),
        300
      ),
    },

    // ------------------------------------------------------
    // Cloudinary
    // ------------------------------------------------------

    cloudinary: {
      cloudName: get(
        'CLOUDINARY_CLOUD_NAME'
      ),

      apiKey: get(
        'CLOUDINARY_API_KEY'
      ),

      apiSecret: get(
        'CLOUDINARY_API_SECRET'
      ),
    },

    // ------------------------------------------------------
    // Cloudflare R2
    // ------------------------------------------------------

    r2: {
      accountId: get(
        'R2_ACCOUNT_ID'
      ),

      accessKeyId: get(
        'R2_ACCESS_KEY_ID'
      ),

      secretAccessKey: get(
        'R2_SECRET_ACCESS_KEY'
      ),

      bucket: get(
        'R2_BUCKET'
      ),

      publicUrl: (
        get(
          'R2_PUBLIC_URL'
        ) || ''
      ).replace(
        /\/+$/,
        ''
      ),
    },
  },

  // ========================================================
  // Notifications
  // ========================================================

  notifications: {
    provider: get(
      'NOTIFICATION_PROVIDER',
      {
        fallback: 'noop',
      }
    ),

    fcm: {
      projectId:
        get('FCM_PROJECT_ID'),

      serviceAccountPath:
        get(
          'FCM_SERVICE_ACCOUNT_PATH'
        ),
    },
  },

  // ========================================================
  // Logging
  // ========================================================

  logging: {
    level: get(
      'LOG_LEVEL',
      {
        fallback:
          isProduction
            ? 'info'
            : 'debug',
      }
    ),

    dir: path.resolve(
      rootDir,
      get(
        'LOG_DIR',
        {
          fallback:
            './src/logs',
        }
      )
    ),

    toFile: toBool(
      get('LOG_TO_FILE'),
      !isTest
    ),
  },

  // ========================================================
  // Docs
  // ========================================================

  docs: {
    enabled: toBool(
      get('ENABLE_API_DOCS'),
      !isProduction
    ),

    user:
      get('DOCS_USER'),

    password:
      get('DOCS_PASSWORD'),
  },

  // ========================================================
  // Jobs
  // ========================================================

  jobs: {
    enabled: toBool(
      get(
        'ENABLE_BACKGROUND_JOBS'
      ),
      !isTest
    ),

    notificationIntervalMs:
      toInt(
        get(
          'NOTIFICATION_JOB_INTERVAL_MS'
        ),
        60 * 1000
      ),

    tokenCleanupIntervalMs:
      24 * 60 * 60 * 1000,
  },

  // ========================================================
  // Seed
  // ========================================================

  seed: {
    adminEmail: get(
      'SEED_ADMIN_EMAIL',
      {
        fallback:
          'admin@sunnidawateislami.local',
      }
    ),

    adminPassword: get(
      'SEED_ADMIN_PASSWORD',
      {
        fallback:
          'DevAdmin@12345',
      }
    ),
  },
};

// ==========================================================
// Required environment variables
// ==========================================================

if (missing.length) {
  throw new Error(
    `Missing required environment variables: ${missing.join(', ')}`
  );
}

// ==========================================================
// Production validation
// ==========================================================

if (isProduction) {
  const weak = [
    'accessSecret',
    'refreshSecret',
  ].filter(
    (k) =>
      String(
        config.jwt[k]
      ).length < 32
  );

  if (weak.length) {
    throw new Error(
      'JWT secrets must be at least 32 characters long in production'
    );
  }

  if (
    config.jwt.accessSecret ===
    config.jwt.refreshSecret
  ) {
    throw new Error(
      'JWT access and refresh secrets must differ'
    );
  }

  if (
    String(
      config.cookie.secret
    ).length < 32
  ) {
    throw new Error(
      'COOKIE_SECRET must be at least 32 characters long in production'
    );
  }

  if (
    !config.cors.origins.length
  ) {
    throw new Error(
      'At least one CORS origin must be configured in production'
    );
  }
}

module.exports =
  Object.freeze(config);
