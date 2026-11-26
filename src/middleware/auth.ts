import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res
      .status(401)
      .json({ error: 'No autorizado: falta el token de autenticación.' });
  }

  const token = authHeader.split('Bearer ')[1];
  if (!token) {
    return res
      .status(401)
      .json({ error: 'No autorizado: token de autenticación inválido.' });
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;

    const dbUser = await getOrCreateUser(
      decodedToken.uid,
      decodedToken.email || `${decodedToken.uid}@unknown.local`,
      typeof decodedToken.name === 'string' ? decodedToken.name : null,
      typeof decodedToken.picture === 'string' ? decodedToken.picture : null
    );

    if (!dbUser) {
      return res
        .status(500)
        .json({ error: 'No se pudo cargar el perfil de usuario.' });
    }

    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Auth verification or user sync error:', error);
    return res
      .status(401)
      .json({ error: 'Sesión inválida o expirada. Inicia sesión nuevamente.' });
  }
};
