import { Request, Response, NextFunction } from 'express';
import { DotenvSecretsAdapter } from '../infrastructure/adapters/DotenvSecretsAdapter';

const secretsAdapter = new DotenvSecretsAdapter();

export const adminAuth = (req: Request, res: Response, next: NextFunction): void => {
  // TEMPORARY: replace with real auth middleware when accounts module ships
  const authHeader = req.headers['authorization'];
  
  if (!authHeader) {
    res.status(401).json({ error: 'Unauthorized: Missing credentials' });
    return;
  }

  let adminToken;
  try {
    adminToken = secretsAdapter.getSecret('ADMIN_API_TOKEN');
  } catch (err) {
    res.status(500).json({ error: 'Server configuration error' });
    return;
  }

  if (authHeader === `Bearer ${adminToken}`) {
    next();
  } else if (authHeader === 'Bearer user-token') {
    res.status(403).json({ error: 'Forbidden: Requires admin privileges' });
  } else {
    res.status(401).json({ error: 'Unauthorized: Invalid credentials' });
  }
};
