import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    console.log('[Auth Middleware] Request:', req.method, req.path);
    console.log('[Auth Middleware] Auth header:', authHeader ? 'Present' : 'Missing');
    
    if (!authHeader) {
      console.log('[Auth Middleware] No authorization header');
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      console.log('[Auth Middleware] No token in header');
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    console.log('[Auth Middleware] Token decoded, userId:', decoded.userId);
    
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      console.log('[Auth Middleware] User not found');
      return res.status(401).json({ error: 'User not found' });
    }

    console.log('[Auth Middleware] User authenticated:', user.username);
    req.user = user;
    next();
  } catch (error) {
    console.error('[Auth Middleware] Error:', error.message);
    res.status(401).json({ error: 'Invalid token' });
  }
};

