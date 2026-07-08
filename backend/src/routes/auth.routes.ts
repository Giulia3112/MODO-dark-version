import { createHash } from 'node:crypto';
import { Router } from 'express';
import type { LoginRequest, LoginResponse } from '../../../shared/types';
import { signToken } from '../middleware/auth';
import { store } from '../store/memoryStore';

export const hashPassword = (pw: string): string =>
  createHash('sha256').update(pw).digest('hex');

export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  const { email, password } = req.body as LoginRequest;
  const user = [...store.users.values()].find((u) => u.email === email);
  if (!user || user.passwordHash !== hashPassword(password ?? '')) {
    res.status(401).json({ error: 'invalid credentials' });
    return;
  }
  const token = signToken({ userId: user.id, companyId: user.companyId, role: user.role });
  const { passwordHash: _ph, ...safeUser } = user;
  const response: LoginResponse = { token, user: safeUser };
  res.json(response);
});
