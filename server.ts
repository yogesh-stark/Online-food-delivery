import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { INITIAL_MENU_ITEMS } from './src/data/menuData';
import {
  computeCheckoutBreakdown,
  DEFAULT_SHOP_CONFIG,
} from './src/utils/checkoutLogic';
import { calculateDeliveryFee } from './src/utils/menuLogic';

const PORT = Number(process.env.PORT || 3000);
const TIRUVOTTIYUR_ORIGIN = { lat: 13.1643, lng: 80.3001 };

// Initialize Firebase Admin purely for verifyIdToken(token) — requires no IAM.
let adminProjectId = '';
try {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
      projectId?: string;
    };
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      adminProjectId = raw.projectId;
    }
  }
} catch {
  // Handled below if missing
}

const adminApp = adminProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: adminProjectId })
  : null;

async function requireFirebaseUser(
  req: express.Request,
  res: express.Response
): Promise<{ uid: string; email?: string; phone?: string } | null> {
  if (!adminApp) {
    res.status(503).json({
      error: 'Authentication verifier is not configured on the server.',
    });
    return null;
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return null;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Empty authentication token.' });
    return null;
  }

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email,
      phone: decoded.phone_number,
    };
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase session token.' });
    return null;
  }
}

const KNOWN_ITEM_PRICE_MAP = new Map(
  INITIAL_MENU_ITEMS.map((item) => [item.id, item.priceInr])
);

const DeliveryDistanceSchema = z.object({
  destinationLat: z.number().min(-90).max(90),
  destinationLng: z.number().min(-180).max(180),
  subtotalInr: z.number().min(0).max(200000),
  freeDeliveryThresholdInr: z.number().min(100).max(20000).optional(),
});

const ReverseGeocodeSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const ValidateCheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        englishName: z.string().min(1).max(120),
        priceInr: z.number().int().min(1).max(5000),
        quantity: z.number().int().min(1).max(30),
      })
    )
    .min(1)
    .max(30),
  distanceKm: z.number().min(0).max(5),
  upiTransactionId: z
    .string()
    .trim()
    .min(6)
    .max(40)
    .regex(/^[a-zA-Z0-9_-]+$/),
  flatDiscountActive: z.boolean().optional(),
  flatDiscountAmountInr: z.number().min(0).max(1000).optional(),
  flatDiscountThresholdInr: z.number().min(100).max(10000).optional(),
  freeDeliveryThresholdInr: z.number().min(100).max(10000).optional(),
  minOrderInr: z.number().min(1).max(5000).optional(),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 90,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use(express.json({ limit: '256kb' }));
  app.use('/api', apiLimiter);

  // 1. Non-sensitive capability status endpoint
  app.get('/api/health', (_req, res) => {
    const mapsServerConfigured = Boolean(
      process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim() ||
        process.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
    );
    res.json({
      ok: true,
      paymentMethod: 'upi_qr',
      mapsServerConfigured,
    });
  });

  // 2. Server-side Google Maps Routes API proxy
  app.post('/api/routes/delivery-distance', async (req, res) => {
    const parsed = DeliveryDistanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid delivery coordinates.' });
    }

    const mapsKey =
      process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim() ||
      process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
      '';
    if (!mapsKey) {
      return res.status(503).json({
        error: 'MAPS_NOT_CONFIGURED',
        message: 'Google Maps API key is not configured on the server.',
      });
    }

    const { destinationLat, destinationLng, subtotalInr, freeDeliveryThresholdInr } =
      parsed.data;

    try {
      const response = await fetch(
        'https://routes.googleapis.com/directions/v2:computeRoutes',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': mapsKey,
            'X-Goog-FieldMask':
              'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline',
            'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          },
          body: JSON.stringify({
            origin: {
              location: {
                latLng: {
                  latitude: TIRUVOTTIYUR_ORIGIN.lat,
                  longitude: TIRUVOTTIYUR_ORIGIN.lng,
                },
              },
            },
            destination: {
              location: {
                latLng: {
                  latitude: destinationLat,
                  longitude: destinationLng,
                },
              },
            },
            travelMode: 'DRIVE',
            routingPreference: 'TRAFFIC_AWARE',
            languageCode: 'en-IN',
            units: 'METRIC',
          }),
        }
      );

      if (response.status === 429) {
        return res.status(429).json({
          error: 'RESOURCE_EXHAUSTED',
          message: 'Google Maps Platform quota reached.',
        });
      }

      const data = (await response.json()) as {
        routes?: Array<{
          distanceMeters?: number;
          duration?: string;
          polyline?: { encodedPolyline?: string };
        }>;
        error?: { status?: string; message?: string };
      };

      if (!response.ok || !data.routes?.length) {
        if (data.error?.status === 'RESOURCE_EXHAUSTED') {
          return res.status(429).json({
            error: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps Platform quota reached.',
          });
        }
        return res.status(502).json({
          error: 'ROUTES_REST_UNAVAILABLE',
          message:
            data.error?.message ||
            'Routes REST lookup could not complete with this key restriction; use browser SDK fallback.',
        });
      }

      const primary = data.routes[0];
      const distanceMeters = primary.distanceMeters ?? 0;
      const distanceKm = Number((distanceMeters / 1000).toFixed(2));
      const seconds = Number(String(primary.duration || '0s').replace('s', '')) || 0;
      const durationMinutes = Math.max(1, Math.round(seconds / 60));

      const effectiveFreeThreshold =
        freeDeliveryThresholdInr ?? DEFAULT_SHOP_CONFIG.freeDeliveryThresholdInr;
      const slab = calculateDeliveryFee(
        distanceKm,
        subtotalInr >= effectiveFreeThreshold ? subtotalInr : Math.min(subtotalInr, 499)
      );

      return res.json({
        distanceMeters,
        distanceKm,
        durationMinutes,
        encodedPolyline: primary.polyline?.encodedPolyline || null,
        deliverable: slab.deliverable,
        feeInr: subtotalInr >= effectiveFreeThreshold && slab.deliverable ? 0 : slab.feeInr,
        roundedKm: slab.roundedKm,
        reason: slab.reason,
      });
    } catch {
      return res.status(502).json({
        error: 'ROUTES_PROXY_ERROR',
        message: 'Unable to reach Google Maps Routes API.',
      });
    }
  });

  // 3. Server-side Reverse Geocoding REST proxy
  app.post('/api/geocode/reverse', async (req, res) => {
    const parsed = ReverseGeocodeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid coordinates.' });
    }

    const mapsKey =
      process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim() ||
      process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
      '';
    if (!mapsKey) {
      return res.status(503).json({ error: 'MAPS_NOT_CONFIGURED' });
    }

    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(
        `${parsed.data.lat},${parsed.data.lng}`
      )}&key=${encodeURIComponent(mapsKey)}`;
      const response = await fetch(url);
      if (response.status === 429) {
        return res.status(429).json({ error: 'RESOURCE_EXHAUSTED' });
      }
      const data = (await response.json()) as {
        status?: string;
        results?: Array<{ formatted_address?: string; place_id?: string }>;
      };
      if (data.status === 'OVER_QUERY_LIMIT') {
        return res.status(429).json({ error: 'RESOURCE_EXHAUSTED' });
      }
      const first = data.results?.[0];
      if (!first?.formatted_address) {
        return res.status(404).json({ error: 'NO_GEOCODE_RESULT' });
      }
      return res.json({
        formattedAddress: first.formatted_address,
        placeId: first.place_id || null,
      });
    } catch {
      return res.status(502).json({ error: 'GEOCODE_ERROR' });
    }
  });

  // 4. Authoritative Checkout Totals & UPI Reference Validation
  app.post('/api/checkout/validate', async (req, res) => {
    const user = await requireFirebaseUser(req, res);
    if (!user) return;

    const parsed = ValidateCheckoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error:
          'Please enter a valid 6–40 character UPI Transaction ID / UTR reference (letters, numbers, - or _).',
      });
    }

    const cartEntries = parsed.data.items.map((item) => {
      const authoritativePrice = KNOWN_ITEM_PRICE_MAP.get(item.id) ?? item.priceInr;
      return {
        item: {
          id: item.id,
          tamilName: item.englishName,
          englishName: item.englishName,
          priceInr: authoritativePrice,
          category: 'Atho' as const,
          dietary: 'veg' as const,
          description: item.englishName,
          imageUrl: '',
          isAvailable: true,
        },
        quantity: item.quantity,
      };
    });

    const shopCfg = {
      ...DEFAULT_SHOP_CONFIG,
      minOrderInr: parsed.data.minOrderInr ?? DEFAULT_SHOP_CONFIG.minOrderInr,
      freeDeliveryThresholdInr:
        parsed.data.freeDeliveryThresholdInr ??
        DEFAULT_SHOP_CONFIG.freeDeliveryThresholdInr,
      flatDiscountThresholdInr:
        parsed.data.flatDiscountThresholdInr ??
        DEFAULT_SHOP_CONFIG.flatDiscountThresholdInr,
      flatDiscountAmountInr:
        parsed.data.flatDiscountAmountInr ??
        DEFAULT_SHOP_CONFIG.flatDiscountAmountInr,
      flatDiscountActive:
        parsed.data.flatDiscountActive ?? DEFAULT_SHOP_CONFIG.flatDiscountActive,
    };

    const breakdown = computeCheckoutBreakdown(
      cartEntries,
      parsed.data.distanceKm,
      shopCfg
    );

    if (!breakdown.meetsMinimumOrder) {
      return res.status(400).json({
        error: `Minimum order value is ₹${shopCfg.minOrderInr}.`,
      });
    }
    if (!breakdown.deliverable) {
      return res.status(400).json({
        error:
          breakdown.rejectionReason ||
          'Sorry! We currently deliver only within 5 km of Nanban Atho Kadai.',
      });
    }

    return res.json({
      valid: true,
      customerUid: user.uid,
      upiTransactionId: parsed.data.upiTransactionId,
      breakdown,
    });
  });

  // Mount Vite middleware in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nanban Atho Kadai server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
