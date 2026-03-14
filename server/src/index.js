import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectDB } from './db.js';
import eventsRouter from './routes/events.js';
import frictionRouter from './routes/friction.js';
import suggestionsRouter from './routes/suggestions.js';
import websitesRouter from './routes/websites.js';
import autofixRouter from './routes/autofix.js';

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
// Serve tracker script for embedding (e.g. script src="http://localhost:3001/tracker/tracker.js")
app.use('/tracker', express.static(path.join(__dirname, '../../tracker')));
// Demo site (open http://localhost:3001/demo/)
app.use('/demo', express.static(path.join(__dirname, '../../demo-site')));

// API routes
app.use('/api/events', eventsRouter);
app.use('/api/friction', frictionRouter);
app.use('/api/suggestions', suggestionsRouter);
app.use('/api/websites', websitesRouter);
app.use('/api/autofix', autofixRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}).catch((err) => {
  console.error('Failed to connect to MongoDB:', err);
  process.exit(1);
});
