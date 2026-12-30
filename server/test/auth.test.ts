import {test} from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import {randomBytes} from 'node:crypto';
import {createApp} from '../src/app.ts';
import {type Account,type Snapshot,type Repository,type BriefSummary} from '../src/infrastructure/repository.ts';
import {hashPassword,verifyPassword} from '../src/infrastructure/auth.ts';

function fixture(){
 const users=new Map<string,Account>(),sessions=new Map<string,{ownerId:string,expiresAt:Date}>(),briefs=new Map<string,{ownerId:string,brief:Snapshot}>();
 const repo:Repository={
  ready:()=>true,
  async createUser(name,email,passwordHash){if(users.has(email))throw Object.assign(Error('duplicate'),{code:11000});const u={id:randomBytes(12).toString('hex'),name,email,passwordHash};users.set(email,u);return u;},
  async findUser(email){return users.get(email)??null;},
  async createSession(ownerId,tokenHash,expiresAt){sessions.set(tokenHash,{ownerId,expiresAt});},
  async sessionUser(tokenHash){const s=sessions.get(tokenHash);return s&&s.expiresAt>new Date()?[...users.values()].find(u=>u.id===s.ownerId)??null:null;},
  async deleteSession(tokenHash){sessions.delete(tokenHash);},
  async listBriefs(ownerId){return [...briefs].filter(([,b])=>b.ownerId===ownerId).map(([id,b]):BriefSummary=>({id,title:b.brief.source.text,domain:b.brief.domain,revision:b.brief.revision,updatedAt:new Date().toISOString()}));},
  async createBrief(ownerId,brief){const id=randomBytes(12).toString('hex');briefs.set(id,{ownerId,brief});return id;},
  async loadBrief(ownerId,id){const b=briefs.get(id);return b?.ownerId===ownerId?b.brief:null;},
  async updateBrief(ownerId,id,brief){if(briefs.get(id)?.ownerId!==ownerId)return false;briefs.set(id,{ownerId,brief});return true;},
  async deleteBrief(ownerId,id){return briefs.get(id)?.ownerId===ownerId&&briefs.delete(id);}
 };
 return {app:createApp(repo),users,sessions,briefs};
}
const registration=(name='Alice',email='alice@example.com')=>({name,email,password:'a long secure passphrase'});
test('passwords use distinct salts, verification rejects incorrect passwords',async()=>{
 const one=await hashPassword('a long password'),two=await hashPassword('a long password');assert.notEqual(one,two);assert.ok(await verifyPassword('a long password',one));assert.equal(await verifyPassword('another password',one),false);assert.ok(!one.includes('a long password'));
});
test('account lifecycle: validated registration, normalized email, login, session revocation',async()=>{
 const f=fixture(),a=request.agent(f.app);
 assert.equal((await a.post('/api/auth/register').send({...registration(),password:'short'})).status,400);
 const r=await a.post('/api/auth/register').send(registration('Alice','ALICE@example.com'));assert.equal(r.status,201);
 assert.equal(r.body.user.email,'alice@example.com');assert.equal(r.body.user.passwordHash,undefined);
 const cookie=r.headers['set-cookie'][0];assert.match(cookie,/HttpOnly/i);assert.match(cookie,/SameSite=Lax/i);assert.match(cookie,/Path=\/api/i);
 assert.ok(!f.users.get('alice@example.com')!.passwordHash.includes(registration().password));
 assert.equal((await a.get('/api/auth/me')).status,200);
 assert.equal((await request(f.app).post('/api/auth/register').send(registration())).status,409);
 assert.equal((await request(f.app).post('/api/auth/login').send({email:'alice@example.com',password:'incorrect'})).status,401);
 assert.equal((await request(f.app).post('/api/auth/login').send({email:'unknown@example.com',password:'incorrect'})).status,401);
 const firstSession=[...f.sessions.keys()][0];assert.equal(firstSession.length,64);assert.ok(!cookie.includes(firstSession));
 assert.equal((await a.post('/api/auth/logout')).status,200);assert.equal((await a.get('/api/auth/me')).status,401);
 assert.equal((await request(f.app).get('/api/auth/me').set('Cookie',cookie.split(';')[0])).status,401);
 assert.equal((await a.post('/api/auth/login').send({email:'ALICE@example.com',password:registration().password})).status,200);
 assert.equal((await a.get('/api/auth/me')).status,200);
 for(const s of f.sessions.values())s.expiresAt=new Date(0);
 assert.equal((await a.get('/api/auth/me')).status,401);
});
test('briefs are authenticated and owner-scoped across all operations; guest analysis remains available',async()=>{
 const f=fixture(),a=request.agent(f.app),b=request.agent(f.app);
 const guest=await request(f.app).post('/api/analyze').send({text:'Build a modern website with customer login.'});assert.equal(guest.status,200);const brief=guest.body;
 assert.equal((await request(f.app).get('/api/briefs')).status,401);assert.equal((await request(f.app).post('/api/briefs').send(brief)).status,401);
 assert.equal((await a.post('/api/auth/register').send(registration())).status,201);assert.equal((await b.post('/api/auth/register').send(registration('Bob','bob@example.com'))).status,201);
 const saved=await a.post('/api/briefs').send({...brief,customBrief:'Custom draft'});assert.equal(saved.status,201);const id=saved.body.id;
 assert.equal((await a.get('/api/briefs')).body.briefs.length,1);assert.equal((await b.get('/api/briefs')).body.briefs.length,0);
 assert.equal((await b.get('/api/briefs/'+id)).status,404);assert.equal((await b.put('/api/briefs/'+id).send(brief)).status,404);assert.equal((await b.delete('/api/briefs/'+id)).status,404);
 assert.equal((await a.get('/api/briefs/'+id)).body.customBrief,'Custom draft');
 assert.equal((await a.put('/api/briefs/'+id).send({...brief,customBrief:'Changed'})).status,200);
 assert.equal((await a.get('/api/briefs/'+id)).body.customBrief,'Changed');
 assert.equal((await a.delete('/api/briefs/'+id)).status,200);assert.equal((await a.get('/api/briefs/'+id)).status,404);
});
test('cross-origin cookie mutations rejected while configured origin works',async()=>{
 const f=fixture(),a=request.agent(f.app);
 assert.equal((await a.post('/api/auth/register').set('Origin','https://evil.example').send(registration())).status,403);
 assert.equal((await a.post('/api/auth/register').set('Origin','http://localhost:5173').send(registration())).status,201);
 assert.equal((await a.post('/api/auth/logout').set('Origin','https://evil.example')).status,403);assert.equal((await a.get('/api/auth/me')).status,200);
});
