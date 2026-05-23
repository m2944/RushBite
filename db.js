import mongoose from 'mongoose'; //import mongoose after installing npm i mongoose 
import dotenv from 'dotenv'; //import dotenv
dotenv.config(); //load environment variables

// declaring mongo url. const mongoURL = 'mongodb://127.0.0.1:27017/dataBaseName', we get this by mongosh, on top writing mongosh in cmd. 'mongodb://127.0.0.1:27017/hotels'
const mongoURL = process.env.MONGODB_URL_LOCAL; 
// if want to use local mongo database
// const mongoURL = process.env.MONGODgB_URL; 
//if want to use online mongodb atlas


//establish connection mongo here and the our mongoURl there
mongoose.connect(mongoURL)
//declare connection object, db exported
const db =  mongoose.connection;

//defining event listeners- users get to know about connection. uses db. 
//if connected
db.on('connected', () => {
    console.log('connected to mongodb server');
});

//if error
db.on('error', (err) => {
    console.error('connection error', err);
});

//if disconnected
db.on('disconnected', () => {
    console.log('mongodb server disconnected');
});

//export the database connection, db, which represent the connection
export default db;