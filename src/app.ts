import express from 'express';
import cors from 'cors';
import { verificarToken } from './middleware/auth';
import authRouter from './routes/auth';
import superadminRouter from './routes/superadmin';
import productsRouter from './routes/products';
import importRouter from './routes/import';
import salesRouter from './routes/sales';
import clientsRouter from './routes/clients';
import stockRouter from './routes/stock';
import configRouter from './routes/config';
import empleadosRouter from './routes/empleados';

const app = express();

const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ mensaje: 'API Kiosco funcionando' });
});

// Ruta pública: solo el login no requiere token
app.use('/auth', authRouter);

// Todas las rutas de aquí en adelante requieren token válido
app.use(verificarToken);

app.use('/superadmin', superadminRouter);
app.use('/products', productsRouter);
app.use('/import', importRouter);
app.use('/sales', salesRouter);
app.use('/clients', clientsRouter);
app.use('/stock', stockRouter);
app.use('/config', configRouter);
app.use('/empleados', empleadosRouter);

export default app;
