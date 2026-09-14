import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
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
