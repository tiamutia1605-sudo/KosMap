const bcrypt = require('bcryptjs');
const db = require('./db');
(async () => {
  const conn = await db.getConnection();
  try {
    const hash = await bcrypt.hash('kosmap123', 10);
    const users = [
      ['Naya Mahasiswa','mahasiswa@kosmap.test','tenant'],
      ['Pemilik KosMap','pemilik@kosmap.test','owner'],
      ['Admin KosMap','admin@kosmap.test','admin']
    ];
    for (const [name,email,role] of users) await conn.execute('INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash),role=VALUES(role)',[name,email,hash,role]);
    const [[owner]] = await conn.execute("SELECT id FROM users WHERE email='pemilik@kosmap.test'");
    const places = [
      {name:'Pondok Melati',address:'Balunijuk, Merawang, Bangka',price:850000,lat:-2.0781,lng:106.1015,image:'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=80',fac:['WiFi','Kamar mandi dalam','Parkir motor']},
      {name:'Kost Pagi Ceria',address:'Dekat Universitas Bangka Belitung, Balunijuk',price:700000,lat:-2.0754,lng:106.0992,image:'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',fac:['WiFi','Dapur bersama','Laundry']},
      {name:'Rumah Bunga',address:'Jl. Kampus Terpadu, Balunijuk',price:1100000,lat:-2.0812,lng:106.1051,image:'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',fac:['AC','WiFi','Kamar mandi dalam','Keamanan 24 jam']},
      {name:'Paviliun Awan',address:'Merawang, Pangkalpinang',price:950000,lat:-2.0734,lng:106.1064,image:'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=900&q=80',fac:['WiFi','Parkir motor','Dapur bersama']}
    ];
    for (const p of places) {
      let [found] = await conn.execute('SELECT id FROM kos WHERE name=?',[p.name]);
      let kosId;
      if(found[0]) { kosId=found[0].id; await conn.execute('UPDATE kos SET owner_id=?,address=?,price=?,facilities=?,image_url=?,location=ST_SRID(POINT(?,?),4326) WHERE id=?',[owner.id,p.address,p.price,JSON.stringify(p.fac),p.image,p.lng,p.lat,kosId]); }
      else { const [r]=await conn.execute('INSERT INTO kos(owner_id,name,address,description,price,facilities,image_url,location) VALUES(?,?,?,?,?,?,?,ST_SRID(POINT(?,?),4326))',[owner.id,p.name,p.address,'Hunian nyaman dengan suasana hangat dan akses mudah ke kampus.',p.price,JSON.stringify(p.fac),p.image,p.lng,p.lat]); kosId=r.insertId; }
      for(let i=1;i<=3;i++) await conn.execute('INSERT IGNORE INTO kamar(kos_id,room_number,price,available) VALUES(?,?,?,1)',[kosId,`A-${String(i).padStart(2,'0')}`,p.price]);
    }
    console.log('Seed berhasil. Akun demo: mahasiswa/pemilik/admin@kosmap.test — kata sandi kosmap123');
  } finally { conn.release(); await db.end(); }
})().catch(err=>{console.error(err);process.exit(1);});
