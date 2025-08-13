import express from 'express';
import engine from 'ejs-mate';
import mongoose from 'mongoose';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import morgan from 'morgan';
import methodOverride from 'method-override';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import authRouter from './routes/auth.js';
import importRipeRouter from './routes/import_ripe.js';
import objectsRouter from './routes/objects.js';
import { startWhoisServer } from './whois.js';

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mini_irr';
await mongoose.connect(MONGO_URI);

app.engine('ejs', engine);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(morgan('dev'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'change-me',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: MONGO_URI }),
    cookie: { maxAge: 1000 * 60 * 60 * 8 }
  })
);

// Exponer usuario logueado en locals
app.use((req, res, next) => {
  res.locals.user = req.session?.user || null;
  next();
});

app.get('/', (req, res) => res.redirect('/objects'));

app.use('/', authRouter);
app.use('/', importRipeRouter);

app.use('/objects', objectsRouter);

// WHOIS TCP (puerto 4343)
startWhoisServer();

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`IRR web escuchando en http://localhost:${PORT}`);
});