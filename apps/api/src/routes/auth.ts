import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { requireAuth } from '../middleware/requireAuth';
import { mergeGuestCart } from './cart';

const router = Router();
const prisma = new PrismaClient();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePassword(password: string): boolean {
  if (typeof password !== 'string' || password.length < 8) return false;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  return hasUpper && hasLower && hasNumber;
}

// POST /api/v1/auth/signup
router.post('/signup', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name } = req.body;

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }

    if (!password || !validatePassword(password)) {
      res.status(400).json({
        error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check duplicate email
    const existingCustomer = await prisma.customer.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingCustomer) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    // Hash password with bcrypt cost 12
    const password_hash = await bcrypt.hash(password, 12);

    // Create customer
    const customer = await prisma.customer.create({
      data: {
        email: normalizedEmail,
        password_hash,
        name: typeof name === 'string' && name.trim().length > 0 ? name.trim() : null,
      },
    });

    // Capture guest session ID before session regeneration
    const guestSessionId = req.sessionID;

    // Regenerate session upon signup for consistency and defense against session fixation
    req.session.regenerate(async (err) => {
      if (err) {
        console.error('Session regenerate error on signup:', err);
        res.status(500).json({ error: 'Failed to establish session' });
        return;
      }

      req.session.customerId = customer.id;

      // Merge guest cart if items existed
      if (guestSessionId) {
        try {
          await mergeGuestCart(guestSessionId, customer.id);
        } catch (mergeErr) {
          console.error('[Cart Merge] Error merging guest cart on signup:', mergeErr);
        }
      }

      req.session.save((saveErr) => {
        if (saveErr) {
          console.error('Session save error on signup:', saveErr);
          res.status(500).json({ error: 'Failed to establish session' });
          return;
        }
        res.status(201).json({
          id: customer.id,
          email: customer.email,
          name: customer.name,
          created_at: customer.created_at.toISOString(),
        });
      });
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/v1/auth/login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }

    if (!password || typeof password !== 'string') {
      res.status(400).json({ error: 'Password is required' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const customer = await prisma.customer.findUnique({
      where: { email: normalizedEmail },
    });

    // Prevent user enumeration: non-existent email and wrong password return identical message and status
    if (!customer) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const isMatch = await bcrypt.compare(password, customer.password_hash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    // Capture guest session ID before session regeneration
    const guestSessionId = req.sessionID;

    // Regenerate session upon login to avoid session fixation
    req.session.regenerate(async (err) => {
      if (err) {
        console.error('Session regenerate error on login:', err);
        res.status(500).json({ error: 'Failed to establish session' });
        return;
      }

      req.session.customerId = customer.id;

      // Merge guest cart into customer account
      if (guestSessionId) {
        try {
          await mergeGuestCart(guestSessionId, customer.id);
        } catch (mergeErr) {
          console.error('[Cart Merge] Error merging guest cart on login:', mergeErr);
        }
      }

      req.session.save((saveErr) => {
        if (saveErr) {
          console.error('Session save error on login:', saveErr);
          res.status(500).json({ error: 'Failed to establish session' });
          return;
        }

        res.status(200).json({
          id: customer.id,
          email: customer.email,
          name: customer.name,
          created_at: customer.created_at.toISOString(),
        });
      });
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/v1/auth/me
router.get('/me', requireAuth, (req: Request, res: Response): void => {
  const customer = req.customer!;
  res.status(200).json({
    id: customer.id,
    email: customer.email,
    name: customer.name,
    created_at: customer.created_at.toISOString(),
  });
});

// POST /api/v1/auth/logout
router.post('/logout', (req: Request, res: Response): void => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Session destroy error on logout:', err);
      res.status(500).json({ error: 'Failed to log out' });
      return;
    }
    res.clearCookie('pxp_session', { path: '/' });
    res.status(200).json({ message: 'Logged out successfully' });
  });
});

// Stubs for future scope (Build Later)
router.post('/password-reset', (req: Request, res: Response): void => {
  res.status(501).json({ message: 'Password reset is not yet implemented' });
});

router.post('/verify-email', (req: Request, res: Response): void => {
  res.status(501).json({ message: 'Email verification is not yet implemented' });
});

router.get('/oauth/:provider', (req: Request, res: Response): void => {
  res.status(501).json({ message: 'Social login is not yet implemented' });
});

export default router;
