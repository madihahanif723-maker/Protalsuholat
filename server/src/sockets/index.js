import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export function attachSocket(server, allowedOrigins) {
  const io = new Server(server, { cors: { origin: allowedOrigins, credentials: true } });
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) throw new Error('Unauthorized');
      const claims = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(claims.id).select('isActive tokenVersion');
      if (!user || !user.isActive || (claims.tokenVersion || 0) !== (user.tokenVersion || 0)) {
        throw new Error('Unauthorized');
      }
      socket.user = { id: String(claims.id) };
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });
  io.on('connection', (socket) => socket.join(`user:${socket.user.id}`));
  return io;
}
