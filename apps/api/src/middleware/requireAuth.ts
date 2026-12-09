import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();
const SECRET = process.env.SESSION_SECRET || 'pixeltopieces-secure-auth-secret';

export interface AuthenticatedCustomer {
  id: string;
  email: string;
  name: string | null;
  role: string;
  created_at: Date;
}

declare global {
  namespace Express {
    interface Request {
      customer?: AuthenticatedCustomer;
    }
  }
}

export function createToken(payload: { customerId: string; email: string }): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return `${data}.${signature}`;
}

export function verifyToken(token: string): { customerId: string; email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, signature] = parts;
  if (!data || !signature) return null;
  const expectedSig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  if (signature !== expectedSig) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  // 1. Check Bearer token in Authorization header
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    const verified = verifyToken(token);
    if (verified?.customerId) {
      try {
        const customer = await prisma.customer.findUnique({
          where: { id: verified.customerId },
          select: { id: true, email: true, name: true, role: true, created_at: true },
        });
        if (customer) {
          req.customer = customer;
          return next();
        }
      } catch (err) {
        console.error('requireAuth token db lookup error:', err);
      }
    }
  }

  // 2. Check session cookie
  const customerId = req.session?.customerId;

  if (!customerId) {
    res.status(401).json({ error: 'Unauthorized: Please log in' });
    return;
  }

  try {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        created_at: true,
      },
    });

    if (!customer) {
      req.session.destroy(() => {});
      res.status(401).json({ error: 'Unauthorized: Please log in' });
      return;
    }

    req.customer = customer;
    next();
  } catch (error) {
    console.error('requireAuth error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
