import connectDB from './config/db.js';
import { Service } from './models/index.js';

const requiredEnvironment = ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_URL'];
const initialServices = [
  ['Home Cleaning', 'Professional home cleaning service', 'Home Cleaning', 2500],
  ['Plumbing', 'Tap, pipe and leakage repair', 'Home Repair', 1800],
  ['Electrician', 'Electrical installation and repair', 'Home Repair', 2000],
  ['AC Service', 'AC inspection and general service', 'Appliance Repair', 3000],
  ['Nursing Care', 'Qualified home nursing assistance', 'Health', 3500],
  ['Physiotherapy', 'At-home physiotherapy session', 'Health', 3000],
  ['Beauty at Home', 'Personal grooming and beauty service', 'Personal Care', 2200],
  ['Appliance Repair', 'Home appliance diagnosis and repair', 'Appliance Repair', 2500],
];

let initializationPromise;

export function validateEnvironment() {
  const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]);
  if (missingEnvironment.length) {
    throw new Error(`Missing required environment variables: ${missingEnvironment.join(', ')}`);
  }
}

export async function initializeBackend() {
  validateEnvironment();
  if (!initializationPromise) {
    initializationPromise = (async () => {
      await connectDB();
      await Service.bulkWrite(initialServices.map(([title, description, category, basePrice]) => ({
        updateOne: {
          filter: { title, category },
          update: {
            $setOnInsert: {
              title,
              description,
              category,
              basePrice,
              serviceArea: 'Karachi',
            },
          },
          upsert: true,
        },
      })));
    })().catch((error) => {
      initializationPromise = undefined;
      throw error;
    });
  }
  return initializationPromise;
}
