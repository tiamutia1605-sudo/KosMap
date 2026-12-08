const bcrypt = require('bcryptjs');
const db = require('./db');

const places = [
  { name: 'Kost Pagi Ceria', address: 'Balunijuk, Merawang, dekat Universitas Bangka Belitung', description: 'Kamar nyaman dengan suasana tenang, cocok untuk mahasiswa UBB.', price: 800000, lat: -2.0754, lng: 106.0992, image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'Kamar mandi dalam', 'Parkir motor', 'Laundry'] },
  { name: 'Pondok Melati', address: 'Jl. Kampus Terpadu, Balunijuk, Merawang', description: 'Hunian cerah dan bersih, hanya beberapa menit dari kampus.', price: 850000, lat: -2.0781, lng: 106.1015, image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'AC', 'Dapur bersama', 'Parkir motor'] },
  { name: 'Rumah Bunga', address: 'Desa Balunijuk, Merawang, Bangka', description: 'Kamar luas dengan lingkungan asri dan akses mudah ke kampus.', price: 1100000, lat: -2.0812, lng: 106.1051, image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'AC', 'Kamar mandi dalam', 'Laundry'] },
  { name: 'Paviliun Awan', address: 'Balunijuk, dekat Universitas Bangka Belitung', description: 'Kamar minimalis yang nyaman untuk fokus belajar dan beristirahat.', price: 950000, lat: -2.0734, lng: 106.1064, image: 'https://images.unsplash.com/photo-1493809842364-78817add4?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'Parkir motor', 'Dapur bersama', 'CCTV'] },
  { name: 'Kost Senja UBB', address: 'Jl. Balun Ijuk, Merawang, Bangka', description: 'Kos ramah mahasiswa dengan area bersama yang nyaman.', price: 750000, lat: -2.0828, lng: 106.0978, image: 'https://images.unsplash.com/photo-1631679706909-1844bbd07221?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'Dapur bersama', 'Parkir motor', 'Laundry'] },
  { name: 'Asrama Sakura', address: 'Kawasan Kampus UBB, Balunijuk, Merawang', description: 'Pilihan hemat dan nyaman dengan fasilitas dasar lengkap.', price: 650000, lat: -2.0708, lng: 106.1028, image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'Kamar mandi bersama', 'Parkir motor', 'Dapur bersama'] },
];

(async () => {
  const conn = await db.getConnection();
  try {
    const hash = await bcrypt.hash('kosmap123', 10);
    const users = [
      ['Naya Mahasiswa', 'mahasiswa@kosmap.test', 'tenant'],
      ['Pemilik KosMap', 'pemilik@kosmap.test', 'owner'],
      ['Admin KosMap', 'admin@kosmap.test', 'admin'],
    ];
    for (const [name, email, role] of users) {
      await conn.execute(
        'INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash),role=VALUES(role)',
        [name, email, hash, role],
      );
    }

    const [[owner]] = await conn.execute("SELECT id FROM users WHERE email='pemilik@kosmap.test'");
    for (const place of places) {
      const facilities = JSON.stringify(place.facilities);
      const [existing] = await conn.execute('SELECT id FROM kos WHERE name=?', [place.name]);
      let kosId;
      if (existing[0]) {
        kosId = existing[0].id;
        await conn.execute(
          'UPDATE kos SET owner_id=?,address=?,description=?,price=?,facilities=?,image_url=?,location=ST_SRID(POINT(?,?),4326) WHERE id=?',
          [owner.id, place.address, place.description, place.price, facilities, place.image, place.lng, place.lat, kosId],
        );
      } else {
        const [result] = await conn.execute(
          'INSERT INTO kos(owner_id,name,address,description,price,facilities,image_url,location) VALUES(?,?,?,?,?,?,?,ST_SRID(POINT(?,?),4326))',
          [owner.id, place.name, place.address, place.description, place.price, facilities, place.image, place.lng, place.lat],
        );
        kosId = result.insertId;
      }
      for (let room = 1; room <= 3; room += 1) {
        await conn.execute('INSERT IGNORE INTO kamar(kos_id,room_number,price,available) VALUES(?,?,?,1)', [kosId, `A-${String(room).padStart(2, '0')}`, place.price]);
      }
    }
    console.log(`Seed berhasil: ${places.length} kos Balunijuk beserta kamar dan akun demo.`);
  } finally {
    conn.release();
    await db.end();
  }
})().catch((error) => {
  console.error('Seed gagal:', error);
  process.exit(1);
});
