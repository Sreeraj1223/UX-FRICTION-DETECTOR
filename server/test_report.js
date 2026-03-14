import { generateFrictionReport } from './src/services/frictionEngine.js';
import { connectDB } from './src/db.js';

connectDB().then(async () => {
  try {
    const report = await generateFrictionReport('demo', 24);
    console.log('Report generated:', report);
  } catch (err) {
    console.error('ERROR GENERATING REPORT:', err);
  }
  process.exit(0);
});