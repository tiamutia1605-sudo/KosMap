const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
require('dotenv').config();
const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const auth = (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: 'Sesi tidak valid. Silakan masuk kembali.' }); }
};
const roles = (...allowed) => (req, res, next) => allowed.includes(req.user.role) ? next() : res.status(403).json({ error: 'Akses tidak diizinkan.' });
const json = (value) => { try { return typeof value === 'string' ? JSON.parse(value) : value; } catch { return []; } };
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'KosMap API' }));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await db.execute('SELECT id,name,email,password_hash,role FROM users WHERE email = ?', [email]);
  if (!rows[0] || !(await bcrypt.compare(password || '', rows[0].password_hash))) return res.status(401).json({ error: 'Email atau kata sandi tidak cocok.' });
  const user = { id: rows[0].id, name: rows[0].name, email: rows[0].email, role: rows[0].role };
  const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user });
}));
app.get('/api/auth/me', auth, (req, res) => res.json({ user: req.user }));

app.get('/api/kos', asyncRoute(async (req, res) => {
  const { q = '', minPrice, maxPrice, facility, lat = -2.0786, lng = 106.1013 } = req.query;
  const params = [Number(lng), Number(lat), Number(lng), Number(lat)];
  let sql = `SELECT k.id,k.owner_id,k.name,k.address,k.description,k.price,k.facilities,k.image_url, ST_X(k.location) AS lng,ST_Y(k.location) AS lat, ROUND(ST_Distance_Sphere(k.location, ST_SRID(POINT(?, ?),4326))) AS distance_m, COALESCE(AVG(rv.rating),0) AS rating,COUNT(DISTINCT rv.id) AS review_count FROM kos k LEFT JOIN reviews rv ON rv.kos_id=k.id WHERE 1=1`;
  if (q) { sql += ' AND (k.name LIKE ? OR k.address LIKE ?)'; params.push(`%${q}%`,`%${q}%`); }
  if (minPrice) { sql += ' AND k.price >= ?'; params.push(Number(minPrice)); }
  if (maxPrice) { sql += ' AND k.price <= ?'; params.push(Number(maxPrice)); }
  if (facility) { sql += ' AND JSON_SEARCH(k.facilities, \'one\', ?) IS NOT NULL'; params.push(`%${facility}%`); }
  sql += ' GROUP BY k.id ORDER BY distance_m ASC';
  const [rows] = await db.execute(sql, params);
  res.json(rows.map(r => ({ ...r, facilities: json(r.facilities), price: Number(r.price), rating: Number(r.rating), distance_m: Number(r.distance_m) })));
}));
app.get('/api/kos/:id', asyncRoute(async (req, res) => {
  const [rows] = await db.execute('SELECT k.*,ST_X(k.location) lng,ST_Y(k.location) lat,ROUND(ST_Distance_Sphere(k.location,ST_SRID(POINT(106.1013,-2.0786),4326))) distance_m FROM kos k WHERE k.id=?',[req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Kos tidak ditemukan.' });
  const [rooms] = await db.execute('SELECT id,room_number,price,available FROM kamar WHERE kos_id=? ORDER BY room_number',[req.params.id]);
  res.json({ ...rows[0], facilities: json(rows[0].facilities), rooms });
}));
app.get('/api/kos/:id/kamar', asyncRoute(async (req,res) => { const [rows]=await db.execute('SELECT id,room_number,price FROM kamar WHERE kos_id=? AND available=1 ORDER BY room_number',[req.params.id]); res.json(rows); }));
app.get('/api/favorites', auth, roles('tenant'), asyncRoute(async (req,res)=>{ const [rows]=await db.execute('SELECT kos_id FROM favorites WHERE tenant_id=?',[req.user.id]); res.json(rows.map(r=>Number(r.kos_id))); }));
app.post('/api/favorites/:kosId', auth, roles('tenant'), asyncRoute(async(req,res)=>{ await db.execute('INSERT IGNORE INTO favorites(tenant_id,kos_id) VALUES(?,?)',[req.user.id,req.params.kosId]); res.status(201).json({saved:true}); }));
app.delete('/api/favorites/:kosId', auth, roles('tenant'), asyncRoute(async(req,res)=>{ await db.execute('DELETE FROM favorites WHERE tenant_id=? AND kos_id=?',[req.user.id,req.params.kosId]); res.json({saved:false}); }));

const createRental = async (req,res,source) => {
  const { kosId, kamarId } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [room] = await conn.execute('SELECT id,kos_id,available FROM kamar WHERE id=? AND kos_id=? FOR UPDATE',[kamarId,kosId]);
    if (!room[0] || !room[0].available) { await conn.rollback(); return res.status(409).json({error:'Kamar sudah tidak tersedia.'}); }
    const [result] = await conn.execute('INSERT INTO riwayat_sewa(tenant_id,kos_id,kamar_id,start_date,status,source) VALUES(?,?,?,CURDATE(),?,?,?)'.replace('VALUES(?,?,?,CURDATE(),?,?,?)','VALUES(?,?,?,CURDATE(),\'aktif\',?)'),[req.user.id,kosId,kamarId,source]);
    await conn.execute('UPDATE kamar SET available=0 WHERE id=?',[kamarId]);
    await conn.commit();
    res.status(201).json({id:result.insertId,message:source==='qr'?'Check-in QR berhasil. Riwayat sewa tersimpan.':'Booking berhasil. Riwayat sewa tersimpan.'});
  } catch(e) { await conn.rollback(); throw e; } finally { conn.release(); }
};
app.post('/api/riwayat/booking', auth, roles('tenant'), asyncRoute(async(req,res)=>createRental(req,res,'booking')));
app.post('/api/riwayat/scan', auth, roles('tenant'), asyncRoute(async(req,res)=>createRental(req,res,'qr')));
app.get('/api/riwayat', auth, asyncRoute(async(req,res)=>{
  let sql=`SELECT r.id,r.tenant_id,r.kos_id,r.kamar_id,r.start_date,r.end_date,r.status,r.source,r.created_at,k.name kos_name,k.address,rm.room_number,u.name tenant_name FROM riwayat_sewa r JOIN kos k ON k.id=r.kos_id JOIN kamar rm ON rm.id=r.kamar_id JOIN users u ON u.id=r.tenant_id`;
  const args=[];
  if(req.user.role==='tenant'){sql+=' WHERE r.tenant_id=?';args.push(req.user.id);} else if(req.user.role==='owner'){sql+=' WHERE k.owner_id=?';args.push(req.user.id);}
  sql+=' ORDER BY r.created_at DESC'; const [rows]=await db.execute(sql,args); res.json(rows);
}));
app.post('/api/reviews', auth, roles('tenant'), asyncRoute(async(req,res)=>{
  const {rentalId,rating,comment}=req.body; if(!Number.isInteger(Number(rating))||rating<1||rating>5||!comment?.trim()) return res.status(400).json({error:'Rating dan ulasan wajib diisi.'});
  const [rows]=await db.execute("SELECT id,kos_id FROM riwayat_sewa WHERE id=? AND tenant_id=? AND status IN ('aktif','selesai')",[rentalId,req.user.id]);
  if(!rows[0]) return res.status(403).json({error:'Ulasan hanya untuk kos yang pernah disewa.'});
  await db.execute('INSERT INTO reviews(tenant_id,kos_id,rental_id,rating,comment) VALUES(?,?,?,?,?)',[req.user.id,rows[0].kos_id,rentalId,rating,comment.trim()]); res.status(201).json({message:'Ulasan berhasil dikirim.'});
}));
app.get('/api/kos/:id/reviews', asyncRoute(async(req,res)=>{const [rows]=await db.execute('SELECT rv.rating,rv.comment,rv.created_at,u.name tenant_name FROM reviews rv JOIN users u ON u.id=rv.tenant_id WHERE rv.kos_id=? ORDER BY rv.created_at DESC',[req.params.id]);res.json(rows);}));
app.get('/api/messages/:kosId', auth, asyncRoute(async(req,res)=>{const [k]=await db.execute('SELECT owner_id FROM kos WHERE id=?',[req.params.kosId]);if(!k[0])return res.status(404).json({error:'Kos tidak ditemukan.'});const ownerId=k[0].owner_id;const [rows]=await db.execute('SELECT m.*,s.name sender_name FROM messages m JOIN users s ON s.id=m.sender_id WHERE m.kos_id=? AND ((m.sender_id=? AND m.recipient_id=?) OR (m.sender_id=? AND m.recipient_id=?)) ORDER BY m.created_at',[req.params.kosId,req.user.id,ownerId,ownerId,req.user.id]);res.json(rows);}));
app.post('/api/messages/:kosId', auth, roles('tenant'), asyncRoute(async(req,res)=>{const {message}=req.body;if(!message?.trim())return res.status(400).json({error:'Pesan tidak boleh kosong.'});const [k]=await db.execute('SELECT owner_id FROM kos WHERE id=?',[req.params.kosId]);if(!k[0])return res.status(404).json({error:'Kos tidak ditemukan.'});const [r]=await db.execute('INSERT INTO messages(sender_id,recipient_id,kos_id,message) VALUES(?,?,?,?)',[req.user.id,k[0].owner_id,req.params.kosId,message.trim()]);res.status(201).json({id:r.insertId});}));
app.get('/api/dashboard', auth, asyncRoute(async(req,res)=>{
  const args=[];let where='';if(req.user.role==='owner'){where=' WHERE owner_id=?';args.push(req.user.id);}else if(req.user.role==='tenant'){return res.json({kos:0,tenants:0,rentals:0,revenue:0});}
  const [k]=await db.execute(`SELECT COUNT(*) count FROM kos${where}`,args);
  const [r]=await db.execute(`SELECT COUNT(*) count FROM riwayat_sewa rr JOIN kos kk ON kk.id=rr.kos_id${req.user.role==='owner'?' WHERE kk.owner_id=?':''}`,req.user.role==='owner'?[req.user.id]:[]);
  const [t]=await db.execute(`SELECT COUNT(DISTINCT rr.tenant_id) count FROM riwayat_sewa rr JOIN kos kk ON kk.id=rr.kos_id${req.user.role==='owner'?' WHERE kk.owner_id=?':''}`,req.user.role==='owner'?[req.user.id]:[]);
  const [rev]=await db.execute(`SELECT COALESCE(SUM(amount),0) total FROM transaksi${req.user.role==='owner'?' WHERE kos_id IN (SELECT id FROM kos WHERE owner_id=?)':''}`,req.user.role==='owner'?[req.user.id]:[]);
  res.json({kos:Number(k[0].count),rentals:Number(r[0].count),tenants:Number(t[0].count),revenue:Number(rev[0].total)});
}));
app.get('/api/transaksi',auth,roles('owner','admin'),asyncRoute(async(req,res)=>{let sql='SELECT t.*,k.name kos_name,u.name tenant_name FROM transaksi t JOIN kos k ON k.id=t.kos_id LEFT JOIN users u ON u.id=t.tenant_id';let args=[];if(req.user.role==='owner'){sql+=' WHERE k.owner_id=?';args.push(req.user.id);}sql+=' ORDER BY t.created_at DESC';const [rows]=await db.execute(sql,args);res.json(rows);}));
app.post('/api/transaksi',auth,roles('owner','admin'),asyncRoute(async(req,res)=>{const {kosId,description,amount,paymentMethod='cash'}=req.body;if(!description?.trim()||!Number(amount)||Number(amount)<1)return res.status(400).json({error:'Deskripsi dan nominal transaksi wajib diisi.'});if(req.user.role==='owner'){const [k]=await db.execute('SELECT id FROM kos WHERE id=? AND owner_id=?',[kosId,req.user.id]);if(!k[0])return res.status(403).json({error:'Kos bukan milik Anda.'});}const [r]=await db.execute('INSERT INTO transaksi(kos_id,description,amount,payment_method) VALUES(?,?,?,?)',[kosId,description.trim(),amount,paymentMethod]);res.status(201).json({id:r.insertId});}));
app.get('/api/admin/users',auth,roles('admin'),asyncRoute(async(req,res)=>{const [rows]=await db.execute('SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC');res.json(rows);}));
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({error:'Terjadi kesalahan pada server.'});});
const port=process.env.PORT||4000;
app.listen(port,()=>console.log(`KosMap API berjalan di http://localhost:${port}`));
