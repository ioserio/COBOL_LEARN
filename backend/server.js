require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initializeDatabase } = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Inicializar DB al arrancar
initializeDatabase();

// Middlewares
app.use(cors());
app.use(express.json());

// Servir frontend estático
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Rutas API
app.use('/api/auth', require('./routes/auth'));
app.use('/api/levels', require('./routes/lessons'));
app.use('/api/lessons', require('./routes/lessons'));
app.use('/api/exercises', require('./routes/exercises'));
app.use('/api/progress', require('./routes/progress'));

// Ruta raíz → redirige a frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🟢 Servidor COBOL Learning corriendo en http://localhost:${PORT}`);
  console.log(`   Abre Chrome en: http://localhost:${PORT}\n`);
});
