import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { DotenvSecretsAdapter } from '../infrastructure/adapters/DotenvSecretsAdapter';

const secretsAdapter = new DotenvSecretsAdapter();
const prisma = new PrismaClient();

export const adminAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers['authorization'];

  // 1. Check Bearer API Token (Machine-to-Machine / CLI automated tasks)
  if (authHeader) {
    let adminToken: string;
    try {
      adminToken = secretsAdapter.getSecret('ADMIN_API_TOKEN');
    } catch (err) {
      res.status(500).json({ error: 'Server configuration error' });
      return;
    }

    if (authHeader === `Bearer ${adminToken}`) {
      return next();
    } else {
      res.status(403).json({ error: 'Forbidden: Requires admin privileges' });
      return;
    }
  }

  // 2. Check Session Cookie (Web Browser Admin Portal)
  const customerId = req.session?.customerId;
  if (!customerId) {
    res.status(401).json({ error: 'Unauthorized: Admin authentication required' });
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
      res.status(401).json({ error: 'Unauthorized: Invalid session' });
      return;
    }

    if (customer.role === 'ADMIN') {
      req.customer = customer;
      return next();
    }

    // Customer is logged in, but not an admin -> 403 Forbidden
    res.status(403).json({ error: 'Forbidden: Requires admin privileges' });
  } catch (error) {
    console.error('adminAuth error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
