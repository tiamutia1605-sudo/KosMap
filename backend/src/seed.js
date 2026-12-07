const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function main() {
  const connection = await mysql.createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,multipleStatements:true});
  const schema = fs.readFileSync(path.join(__dirname,'../sql/schema.sql'),'utf8');
  await connection.query(schema);
  await connection.changeUser({database:process.env.DB_NAME||'kosmap'});
  const demoPassword = await bcrypt.hash('kosmap123',10);
  for (const [name,email,role,phone] of [['Admin KosMap','admin@kosmap.test','admin','081200000001'],['Pemilik Kos','pemilik@kosmap.test','owner','081200000002'],['Mahasiswa','mahasiswa@kosmap.test','student','081200000003']]) {
    await connection.execute('INSERT INTO users(name,email,password_hash,role,phone) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name)',[name,email,demoPassword,role,phone]);
  }
  const [[owner]] = await connection.execute("SELECT id FROM users WHERE email='pemilik@kosmap.test'");
  const listings = [
    ['Pinky House Depok','Jl. Margonda Raya No. 88, Depok','Kos nyaman dekat kampus dengan suasana hangat dan fasilitas lengkap.',1650000, '["Wi-Fi","AC","Kamar mandi dalam","Dapur bersama"]',-6.3698,106.8312,'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80'],
    ['Bunny Nest Residence','Jl. Karet No. 12, Beji, Depok','Hunian tenang, bersih, dan cocok untuk fokus belajar.',1250000,'["Wi-Fi","Laundry","Parkir motor","Dapur bersama"]',-6.3682,106.8255,'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'],
    ['Cloud Nine Kost','Jl. Pondok Cina No. 5, Depok','Kamar modern dengan akses mudah ke transportasi dan kampus.',1950000,'["Wi-Fi","AC","Kamar mandi dalam","CCTV","Parkir motor"]',-6. is,106.8240,'https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=900&q=80']
  ];
  for (const item of listings) {
    if (!Number.isFinite(item[5])) item[5] = -6.372;
    const [existing] = await connection.execute('SELECT id FROM kos WHERE name=?',[item[0]]);
    let kosId;
    if (!existing.length) {
      const [result] = await connection.execute('INSERT INTO kos(owner_id,name,address,description,price_month,facilities,campus_name,campus_location,location,image_url) VALUES(?,?,?,?,?,CAST(? AS JSON),?,?,?,?)',[owner.id,item[0],item[1],item[2],item[3],item[4],'Universitas Indonesia',mysql.Point( -6.367,106.829),mysql.Point(item[5],item[6]),item[7]]);
      kosId=result.insertId;
    } else kosId=existing[0].id;
    for (const [room,price] of [['Kamar A',item[3]],['Kamar B',item[3]+150000],['Kamar C',item[3]-100000]]) {
      await connection.execute('INSERT IGNORE INTO rooms(kos_id,room_name,price_month,status) VALUES(?,?,?,?)',[kosId,room,price,'available']);
    }
  }
  await connection.end();
  console.log('Database siap. Akun demo: admin@kosmap.test / pemilik@kosmap.test / mahasiswa@kosmap.test (password: kosmap123)');
}
main().catch(e=>{console.error(e);process.exit(1)});
