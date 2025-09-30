const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const cors = require('cors');
const { sequelize } = require('./models');
const authRoutes = require('./routes/auth');
const fileRoutes = require('./routes/file');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads')));

app.use('/', authRoutes);
app.use('/file', fileRoutes);

app.get('/', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3000;

async function start(){
  try{
    await sequelize.authenticate();
    await sequelize.sync();
    console.log('Database connected and synced');
    app.listen(PORT, ()=> console.log(`Server listening on ${PORT}`));
  }catch(err){
    console.error('Failed to start', err);
    process.exit(1);
  }
}

start();
