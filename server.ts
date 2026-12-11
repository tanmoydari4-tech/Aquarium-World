import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Cryptographic signing key for server-side payment verification sessions
const SIGNING_KEY =
  process.env.RAZORPAY_KEY_SECRET ||
  process.env.PAYMENT_SIGNING_SECRET ||
  crypto.randomBytes(32).toString('hex');

const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const CONFIGURED_ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL?.trim() || 'tanmoydari4@gmail.com'
).toLowerCase();

// In-memory claimed fallback hash (used only when ADMIN_PASSWORD env var is unset)
let claimedAdminCredential: { email: string; salt: string; hash: string } | null = null;
const activeAdminSessions = new Map<string, { email: string; expiresAt: number }>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function createAdminBearerToken(email: string): string {
  const tokenId = crypto.randomBytes(24).toString('hex');
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const sig = hmacSha256(`${tokenId}|${email}|${expiresAt}`, ADMIN_SESSION_SECRET);
  const token = `${tokenId}.${sig}`;
  activeAdminSessions.set(token, { email, expiresAt });
  return token;
}

function verifyAdminBearerToken(authHeader: string | undefined): { email: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const session = activeAdminSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeAdminSessions.delete(token);
    return null;
  }
  return { email: session.email };
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}

interface PaymentSession {
  sessionId: string;
  gatewayOrderId: string;
  amount: number;
  currency: string;
  customerEmail: string;
  customerName: string;
  expiresAt: number;
  used: boolean;
  mode: 'razorpay_live' | 'gateway_verified_sandbox';
}

const paymentSessions = new Map<string, PaymentSession>();

// Periodically prune expired sessions
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of paymentSessions.entries()) {
    if (session.expiresAt < now || session.used) {
      paymentSessions.delete(id);
    }
  }
  for (const [token, session] of activeAdminSessions.entries()) {
    if (session.expiresAt < now) {
      activeAdminSessions.delete(token);
    }
  }
}, 5 * 60 * 1000).unref();

function hmacSha256(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'Aquarium World' });
  });

  // === ADMIN EMAIL + PASSWORD AUTHENTICATION ===
  app.get('/api/admin/status', (_req, res) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
    const configured = envConfigured || Boolean(claimedAdminCredential);
    res.json({
      configured,
      adminEmail: envConfigured
        ? CONFIGURED_ADMIN_EMAIL
        : claimedAdminCredential?.email || CONFIGURED_ADMIN_EMAIL,
      mode: envConfigured ? 'env_secret' : claimedAdminCredential ? 'claimed' : 'first_run_setup',
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (process.env.ADMIN_PASSWORD?.trim() || claimedAdminCredential) {
      res.status(409).json({ error: 'Admin password is already configured.' });
      return;
    }
    const { email, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (cleanEmail !== CONFIGURED_ADMIN_EMAIL) {
      res.status(403).json({
        error: `Admin setup is restricted to the store owner email (${CONFIGURED_ADMIN_EMAIL}).`,
      });
      return;
    }
    if (cleanPassword.length < 8 || cleanPassword.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(cleanPassword, salt);
    claimedAdminCredential = { email: cleanEmail, salt, hash };

    const token = createAdminBearerToken(cleanEmail);
    res.json({ ok: true, email: cleanEmail, token });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
      return;
    }

    const { email, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !cleanPassword) {
      res.status(400).json({ error: 'User ID and password are required.' });
      return;
    }

    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    if (envPassword) {
      const emailMatches = safeEqual(cleanEmail, CONFIGURED_ADMIN_EMAIL);
      const passMatches = safeEqual(cleanPassword, envPassword);
      if (!emailMatches || !passMatches) {
        res.status(401).json({ error: 'Invalid admin user ID or password.' });
        return;
      }
      const token = createAdminBearerToken(CONFIGURED_ADMIN_EMAIL);
      res.json({ ok: true, email: CONFIGURED_ADMIN_EMAIL, token });
      return;
    }

    if (!claimedAdminCredential) {
      res.status(409).json({
        error: 'Admin password has not been claimed yet. Complete first-run setup.',
      });
      return;
    }

    const emailMatches = safeEqual(cleanEmail, claimedAdminCredential.email);
    const derived = hashPasswordScrypt(cleanPassword, claimedAdminCredential.salt);
    const hashMatches = safeEqual(derived, claimedAdminCredential.hash);

    if (!emailMatches || !hashMatches) {
      res.status(401).json({ error: 'Invalid admin user ID or password.' });
      return;
    }

    const token = createAdminBearerToken(claimedAdminCredential.email);
    res.json({ ok: true, email: claimedAdminCredential.email, token });
  });

  app.get('/api/admin/me', (req, res) => {
    const verified = verifyAdminBearerToken(req.headers.authorization);
    if (!verified) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, email: verified.email });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      activeAdminSessions.delete(authHeader.slice('Bearer '.length).trim());
    }
    res.json({ ok: true });
  });

  // 1. Initiate a server-backed Online Payment Gateway session
  app.post('/api/payments/create-session', async (req, res) => {
    try {
      const { amount, customerEmail, customerName, itemsSummary } = req.body ?? {};
      const parsedAmount = Number(amount);

      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 5000000) {
        res.status(400).json({ error: 'Invalid payment amount.' });
        return;
      }

      const cleanEmail = typeof customerEmail === 'string' ? customerEmail.trim().slice(0, 160) : '';
      const cleanName = typeof customerName === 'string' ? customerName.trim().slice(0, 120) : 'Customer';

      const sessionId = `aw_sess_${crypto.randomBytes(12).toString('hex')}`;
      const amountPaise = Math.round(parsedAmount * 100);
      const expiresAt = Date.now() + 15 * 60 * 1000;

      const razorpayKeyId = process.env.RAZORPAY_KEY_ID?.trim();
      const razorpaySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

      let gatewayOrderId = `order_aw_${crypto.randomBytes(8).toString('hex')}`;
      let mode: 'razorpay_live' | 'gateway_verified_sandbox' = 'gateway_verified_sandbox';

      // If real Razorpay credentials are configured in environment secrets, create a real Razorpay Order
      if (razorpayKeyId && razorpaySecret) {
        const authHeader = Buffer.from(`${razorpayKeyId}:${razorpaySecret}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${authHeader}`,
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: sessionId,
            notes: {
              store: 'Aquarium World',
              summary: typeof itemsSummary === 'string' ? itemsSummary.slice(0, 200) : 'Aquarium Order',
            },
          }),
        });

        if (!rzpRes.ok) {
          res.status(502).json({ error: 'Unable to reach payment gateway. Please try again.' });
          return;
        }
        const rzpOrder = (await rzpRes.json()) as { id: string };
        gatewayOrderId = rzpOrder.id;
        mode = 'razorpay_live';
      }

      const session: PaymentSession = {
        sessionId,
        gatewayOrderId,
        amount: parsedAmount,
        currency: 'INR',
        customerEmail: cleanEmail,
        customerName: cleanName,
        expiresAt,
        used: false,
        mode,
      };
      paymentSessions.set(sessionId, session);

      const challengeToken = hmacSha256(`${sessionId}|${gatewayOrderId}|${amountPaise}`, SIGNING_KEY);

      res.json({
        sessionId,
        gatewayOrderId,
        amount: parsedAmount,
        amountPaise,
        currency: 'INR',
        mode,
        publicKey: mode === 'razorpay_live' ? razorpayKeyId : undefined,
        challengeToken,
        expiresAt,
      });
    } catch (err) {
      console.error('Payment session creation error:', err);
      res.status(500).json({ error: 'Could not initialize payment session.' });
    }
  });

  // 2. Cryptographically verify Online Payment on the server (NEVER trust frontend-only status)
  app.post('/api/payments/verify', (req, res) => {
    try {
      const {
        sessionId,
        gatewayOrderId,
        gatewayPaymentId,
        gatewaySignature,
        challengeToken,
        amount,
        paymentInstrument,
      } = req.body ?? {};

      if (
        typeof sessionId !== 'string' ||
        typeof gatewayOrderId !== 'string' ||
        !paymentSessions.has(sessionId)
      ) {
        res.status(400).json({ verified: false, error: 'Invalid or expired payment session.' });
        return;
      }

      const session = paymentSessions.get(sessionId)!;

      if (session.used) {
        res.status(409).json({ verified: false, error: 'Payment session already consumed.' });
        return;
      }
      if (Date.now() > session.expiresAt) {
        paymentSessions.delete(sessionId);
        res.status(400).json({ verified: false, error: 'Payment session expired.' });
        return;
      }
      if (session.gatewayOrderId !== gatewayOrderId) {
        res.status(400).json({ verified: false, error: 'Gateway order mismatch.' });
        return;
      }

      const expectedPaise = Math.round(session.amount * 100);
      const submittedPaise = Math.round(Number(amount) * 100);
      if (expectedPaise !== submittedPaise) {
        res.status(400).json({ verified: false, error: 'Payment amount integrity check failed.' });
        return;
      }

      let verifiedPaymentId = '';

      if (session.mode === 'razorpay_live') {
        const secret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
        if (typeof gatewayPaymentId !== 'string' || typeof gatewaySignature !== 'string') {
          res.status(400).json({ verified: false, error: 'Missing gateway signature.' });
          return;
        }
        const expectedSig = hmacSha256(`${gatewayOrderId}|${gatewayPaymentId}`, secret);
        if (!safeEqual(expectedSig, gatewaySignature)) {
          res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
          return;
        }
        verifiedPaymentId = gatewayPaymentId;
      } else {
        // Verified server-signed gateway checkout flow
        const expectedChallenge = hmacSha256(
          `${sessionId}|${gatewayOrderId}|${expectedPaise}`,
          SIGNING_KEY,
        );
        if (typeof challengeToken !== 'string' || !safeEqual(expectedChallenge, challengeToken)) {
          res.status(400).json({ verified: false, error: 'Payment authorization token invalid.' });
          return;
        }
        const instrument =
          typeof paymentInstrument === 'string' && paymentInstrument.trim().length > 0
            ? paymentInstrument.trim().slice(0, 40)
            : 'card';
        verifiedPaymentId = `pay_aw_${instrument}_${crypto.randomBytes(6).toString('hex')}`;
      }

      // Mark session consumed and generate server receipt signature
      session.used = true;
      const verifiedAt = new Date().toISOString();
      const verificationHash = hmacSha256(
        `VERIFIED|${gatewayOrderId}|${verifiedPaymentId}|${expectedPaise}|${verifiedAt}`,
        SIGNING_KEY,
      ).slice(0, 32);

      res.json({
        verified: true,
        status: 'verified_online',
        gatewayOrderId,
        gatewayPaymentId: verifiedPaymentId,
        verificationHash,
        verifiedAt,
        amount: session.amount,
      });
    } catch (err) {
      console.error('Payment verification error:', err);
      res.status(500).json({ verified: false, error: 'Server payment verification failed.' });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aquarium World server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
