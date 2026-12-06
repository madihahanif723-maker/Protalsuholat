import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { connectDBWithRetry } from './config/db.js';
import { getAllowedOrigins } from './config/cors.js';
import router from './routes/api.js';
import { attachSocket } from './sockets/index.js';
import { Service } from './models/index.js';

const requiredEnvironment = ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_URL'];
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]);
if (missingEnvironment.length) throw new Error(`Missing required environment variables: ${missingEnvironment.join(', ')}`);

const allowedOrigins = getAllowedOrigins();
const app = express();
const server = http.createServer(app);
const io = attachSocket(server, allowedOrigins);
app.set('trust proxy', 1);
app.set('io', io);
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'Sahulat API' }));
app.use('/api', router);
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});
const seed=[['Home Cleaning','Professional home cleaning service','Home Cleaning',2500],['Plumbing','Tap, pipe and leakage repair','Home Repair',1800],['Electrician','Electrical installation and repair','Home Repair',2000],['AC Service','AC inspection and general service','Appliance Repair',3000],['Nursing Care','Qualified home nursing assistance','Health',3500],['Physiotherapy','At-home physiotherapy session','Health',3000],['Beauty at Home','Personal grooming and beauty service','Personal Care',2200],['Appliance Repair','Home appliance diagnosis and repair','Appliance Repair',2500]];
await connectDBWithRetry();if(await Service.countDocuments()===0)await Service.insertMany(seed.map(([title,description,category,basePrice])=>({title,description,category,basePrice,serviceArea:'Karachi'})));const port=process.env.PORT||5000;server.listen(port,()=>console.log(`Sahulat API running on ${port}`));
