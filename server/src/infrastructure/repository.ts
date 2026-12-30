import mongoose from 'mongoose';
import {createHash,randomBytes} from 'node:crypto';
import type {Result} from '../domain/types.ts';

export type Account={id:string;name:string;email:string;passwordHash:string};
export type PublicAccount=Omit<Account,'passwordHash'>;
export type Snapshot=Result&{customBrief?:string|null};
export type BriefSummary={id:string;domain:string;title:string;updatedAt:string;revision:number};
export interface Repository {
 ready():boolean;
 createUser(name:string,email:string,passwordHash:string):Promise<Account>;
 findUser(email:string):Promise<Account|null>;
 createSession(userId:string,tokenHash:string,expiresAt:Date):Promise<void>;
 sessionUser(tokenHash:string):Promise<Account|null>;
 deleteSession(tokenHash:string):Promise<void>;
 listBriefs(ownerId:string):Promise<BriefSummary[]>;
 createBrief(ownerId:string,brief:Snapshot):Promise<string>;
 loadBrief(ownerId:string,id:string):Promise<Snapshot|null>;
 updateBrief(ownerId:string,id:string,brief:Snapshot):Promise<boolean>;
 deleteBrief(ownerId:string,id:string):Promise<boolean>;
}
const userSchema=new mongoose.Schema({name:{type:String,required:true},email:{type:String,required:true,unique:true,index:true},passwordHash:{type:String,required:true}},{timestamps:true});
const sessionSchema=new mongoose.Schema({ownerId:{type:mongoose.Schema.Types.ObjectId,required:true,index:true,ref:'User'},tokenHash:{type:String,required:true,unique:true,index:true},expiresAt:{type:Date,required:true,expires:0}},{timestamps:true});
const briefSchema=new mongoose.Schema({ownerId:{type:mongoose.Schema.Types.ObjectId,required:true,index:true,ref:'User'},brief:{type:mongoose.Schema.Types.Mixed,required:true},domain:{type:String,required:true},title:{type:String,required:true},revision:{type:Number,required:true}},{timestamps:true,minimize:false});
briefSchema.index({ownerId:1,updatedAt:-1});
const User=mongoose.model('User',userSchema);
const Session=mongoose.model('Session',sessionSchema);
// Separate collection: legacy bearer-token saves are not silently reassigned to accounts.
const AccountBrief=mongoose.model('AccountBrief',briefSchema);
const account=(u:any):Account=>({id:String(u._id),name:u.name,email:u.email,passwordHash:u.passwordHash});
const summaryFields=(b:Snapshot)=>({domain:b.domain,title:b.source.text.trim().replace(/\s+/g,' ').slice(0,100),revision:b.revision});
export const hashToken=(token:string)=>createHash('sha256').update(token).digest('hex');
export const newToken=()=>randomBytes(32).toString('hex');
export const storageReady=()=>mongoose.connection.readyState===1;
let initialized=false;
export async function connectStorage(uri?:string){
 if(!uri)return;
 try{
  await mongoose.connect(uri,{serverSelectionTimeoutMS:6000,maxPoolSize:10});
  await Promise.all([User.init(),Session.init(),AccountBrief.init()]);
  initialized=true;console.log('MongoDB account storage ready');
 }catch{initialized=false;console.warn('MongoDB unavailable; guest analysis remains available.');await mongoose.disconnect().catch(()=>{});}
}
const valid=(id:string)=>/^[a-f0-9]{24}$/i.test(id);
export const mongoRepository:Repository={
 ready:()=>storageReady()&&initialized,
 async createUser(name,email,passwordHash){return account(await User.create({name,email,passwordHash}));},
 async findUser(email){const u=await User.findOne({email}).lean();return u?account(u):null;},
 async createSession(ownerId,tokenHash,expiresAt){await Session.create({ownerId,tokenHash,expiresAt});},
 async sessionUser(tokenHash){const s=await Session.findOne({tokenHash,expiresAt:{$gt:new Date()}}).lean();if(!s)return null;const u=await User.findById(s.ownerId).lean();return u?account(u):null;},
 async deleteSession(tokenHash){await Session.deleteOne({tokenHash});},
 async listBriefs(ownerId){const items=await AccountBrief.find({ownerId}).sort({updatedAt:-1}).limit(100).select('domain title revision updatedAt').lean();return items.map(x=>({id:String(x._id),domain:x.domain,title:x.title,revision:x.revision,updatedAt:x.updatedAt.toISOString()}));},
 async createBrief(ownerId,brief){return String((await AccountBrief.create({ownerId,brief,...summaryFields(brief)}))._id);},
 async loadBrief(ownerId,id){if(!valid(id))return null;return (await AccountBrief.findOne({_id:id,ownerId}).lean())?.brief??null;},
 async updateBrief(ownerId,id,brief){if(!valid(id))return false;return !!(await AccountBrief.findOneAndUpdate({_id:id,ownerId},{brief,...summaryFields(brief)}));},
 async deleteBrief(ownerId,id){if(!valid(id))return false;return (await AccountBrief.deleteOne({_id:id,ownerId})).deletedCount>0;}
};
