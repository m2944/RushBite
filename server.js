import express from 'express';
const app = express();
// import db from './db.js';
import dotenv from 'dotenv';
dotenv.config(); 
import bodyParser from 'body-parser'; 
app.use(bodyParser.json()); 
const PORT = process.env.PORT || 3000;


import userRoutes from './routes/userRoutes.js';
import foodRoutes from './routes/foodRoutes.js';

app.use('/user', userRoutes);
app.use('/', foodRoutes);

app.listen(PORT, '0.0.0.0', () => {
  console.log('SERVER IS LIVE ON', PORT);
});