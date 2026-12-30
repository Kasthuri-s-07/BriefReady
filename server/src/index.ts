import 'dotenv/config';
import {createApp} from './app.ts';
import {connectStorage} from './infrastructure/repository.ts';
import mongoose from 'mongoose';
const port=Number(process.env.PORT||5000);
const server=createApp().listen(port,'0.0.0.0',()=>console.log('BriefReady API listening on '+port));
void connectStorage(process.env.MONGODB_URI);
const shutdown=()=>{server.close(async()=>{await mongoose.disconnect();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();};
process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
