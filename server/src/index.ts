import 'dotenv/config';
import cors from 'cors';
import express from 'express';

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json());
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'shark-gift-cards-api' }));
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));

const port = Number(process.env.PORT ?? 4000);
if (process.env.NODE_ENV !== 'test') app.listen(port, () => console.log(`API listening on port ${port}`));
export default app;
