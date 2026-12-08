import { useCallback, useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ArrowUpRight, BedDouble, Heart, MapPin, Search, Sparkles, Wifi, X } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const CAMPUS = [-2.0786, 106.1013];
const DEFAULT_PHOTO = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85';
const money = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0);
const fallbackKos = [
  { id: 'demo-1', name: 'Kost Pagi Ceria', address: 'Balunijuk, Merawang, dekat Universitas Bangka Belitung', price: 800000, lat: -2.0754, lng: 106.0992, image_url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'Kamar mandi dalam', 'Parkir motor', 'Laundry'], distance_m: 420, rating: 4.9 },
  { id: 'demo-2', name: 'Pondok Melati', address: 'Jl. Kampus Terpadu, Balunijuk, Merawang', price: 850000, lat: -2.0781, lng: 106.1015, image_url: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'AC', 'Dapur bersama', 'Parkir motor'], distance_m: 350, rating: 4.8 },
  { id: 'demo-3', name: 'Rumah Bunga', address: 'Desa Balunijuk, Merawang, Bangka', price: 1100000, lat: -2.0812, lng: 106.1051, image_url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'AC', 'Kamar mandi dalam', 'Laundry'], distance_m: 680, rating: 4.9 },
  { id: 'demo-4', name: 'Paviliun Awan', address: 'Balunijuk, dekat Universitas Bangka Belitung', price: 950000, lat: -2.0734, lng: 106.1064, image_url: 'https://images.unsplash.com/photo-1493809842364-78817add4?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'Parkir motor', 'Dapur bersama', 'CCTV'], distance_m: 760, rating: 4.7 },
  { id: 'demo-5', name: 'Kost Senja UBB', address: 'Jl. Balun Ijuk, Merawang, Bangka', price: 750000, lat: -2.0828, lng: 106.0978, image_url: 'https://images.unsplash.com/photo-1631679706909-1844bbd07221?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'Dapur bersama', 'Parkir motor', 'Laundry'], distance_m: 850, rating: 4.8 },
  { id: 'demo-6', name: 'Asrama Sakura', address: 'Kawasan Kampus UBB, Balunijuk, Merawang', price: 650000, lat: -2.0708, lng: 106.1028, image_url: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=85', facilities: ['WiFi', 'Kamar mandi bersama', 'Parkir motor', 'Dapur bersama'], distance_m: 920, rating: 4.6 },
];
const heartPin = L.divIcon({ className: '', html: '<div class="heart-marker"><span>♥</span></div>', iconSize: [37, 43], iconAnchor: [18, 39] });

function MapResize({ value }) {
  const map = useMap();
  useEffect(() => { const timer = setTimeout(() => map.invalidateSize(), 120); return () => clearTimeout(timer); }, [map, value]);
  return null;
}

export default function App() {
  const [kos, setKos] = useState(fallbackKos);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [message, setMessage] = useState('');
  const [token, setToken] = useState(() => localStorage.getItem('km_token') || '');

  const loadKos = useCallback(async () => {
    try {
      const response = await fetch(`${API}/kos?lat=${CAMPUS[0]}&lng=${CAMPUS[1]}`);
      if (!response.ok) throw new Error('API kos belum tersedia');
      const data = await response.json();
      setKos(Array.isArray(data) && data.length ? data.map((item, index) => ({ ...item, id: item.id ?? `kos-${index}`, image_url: item.image_url || DEFAULT_PHOTO, lat: Number(item.lat) || CAMPUS[0], lng: Number(item.lng) || CAMPUS[1], facilities: Array.isArray(item.facilities) ? item.facilities : [] })) : fallbackKos);
    } catch {
      setKos(fallbackKos);
    }
  }, []);
  useEffect(() => { loadKos(); }, [loadKos]);

  const visibleKos = useMemo(() => kos.filter((item) => `${item.name} ${item.address}`.toLowerCase().includes(search.toLowerCase())), [kos, search]);
  const openBooking = async (item) => {
    setSelected(item);
    setLoadingRooms(true);
    try {
      const response = await fetch(`${API}/kos/${item.id}/kamar`);
      const data = response.ok ? await response.json() : [];
      setRooms(Array.isArray(data) ? data : []);
    } catch { setRooms([]); }
    finally { setLoadingRooms(false); }
  };
  const bookRoom = async (roomId) => {
    if (!token) { setMessage('Masuk sebagai mahasiswa untuk menyelesaikan booking.'); return; }
    try {
      const response = await fetch(`${API}/riwayat/booking`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ kosId: selected.id, kamarId: roomId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Booking belum berhasil.');
      setMessage(result.message || 'Booking berhasil! Riwayat sewa tersimpan.');
      setSelected(null);
      loadKos();
    } catch (error) { setMessage(error.message); }
  };

  return <div className="min-h-screen bg-[#fff9fb] text-[#493740]">
    <header className="sticky top-0 z-[1000] border-b border-rose-100 bg-white/90 backdrop-blur-xl"><div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8">
      <a href="#home" className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#ff8fab] text-white"><Heart fill="currentColor" size={22} /></span><span><b className="block text-xl font-black">KosMap</b><small className="text-[10px] font-bold uppercase tracking-[.18em] text-[#bd9aab]">your cozy campus map</small></span></a>
      <a href="#kos" className="rounded-full bg-[#fff0f4] px-5 py-2.5 text-sm font-bold text-[#df6791]">Jelajahi kos <ArrowUpRight className="ml-1 inline" size={16} /></a>
    </div></header>

    <main id="home" className="mx-auto max-w-[1440px] px-5 pb-14 pt-7 sm:px-8">
      <section className="hero-panel relative mb-9 grid min-h-[410px] overflow-hidden rounded-[34px] bg-[#ff8fab] text-white shadow-xl md:grid-cols-[1.05fr_.95fr]">
        <div className="relative z-10 flex flex-col justify-center p-8 sm:p-12"><div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-bold"><Sparkles size={16} /> Temukan tempat pulangmu</div><h1 className="max-w-xl text-4xl font-black leading-tight sm:text-5xl">Kos nyaman dekat kampus, <span className="text-[#fff3ad]">semudah itu.</span></h1><p className="mt-4 max-w-lg text-base leading-7 text-white/90">Cari hunian favorit di sekitar Universitas Bangka Belitung. Lihat foto, fasilitas, harga, dan lokasi sebelum booking.</p><a href="#kos" className="mt-7 w-fit rounded-full bg-white px-6 py-3 font-extrabold text-[#e96b95] shadow-lg">Cari kos sekarang <ArrowUpRight className="ml-2 inline" size={17} /></a></div>
        <div className="hero-photo relative min-h-[280px] md:min-h-full" role="img" aria-label="Foto kamar kos nyaman"><div className="absolute inset-0 bg-gradient-to-r from-[#ff8fab] via-[#ff8fab]/30 to-transparent md:bg-gradient-to-l md:from-transparent md:via-transparent md:to-[#ff8fab]/40"/><div className="absolute bottom-6 left-6 rounded-2xl border border-white/60 bg-white/95 px-5 py-3 text-[#513b45] shadow-xl md:bottom-9 md:left-auto md:right-8"><small className="block text-xs font-bold text-[#a18c96]">Mulai dari</small><b className="text-xl font-black text-[#e76591]">Rp 800k</b><span className="text-sm font-bold"> / bulan</span></div><div className="absolute right-6 top-6 rounded-full bg-white/95 px-4 py-2 text-sm font-extrabold text-[#e76591] shadow-lg">♡ 4 kos pilihan</div></div>
      </section>

      <section id="kos" className="scroll-mt-24"><div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-[#e77aa0]"><MapPin size={15} /> Pangkalpinang · Balunijuk</div><h2 className="mt-2 text-3xl font-black">Kos dekat kampus <span>🌷</span></h2><p className="mt-1 text-sm text-[#987f8b]">{visibleKos.length} tempat cozy menanti kamu · sekitar UBB</p></div><label className="flex w-full max-w-sm items-center gap-3 rounded-2xl border border-rose-100 bg-white px-4 py-3 shadow-sm"><Search size={18} className="text-[#ff7ea5]"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama kos atau area..." className="w-full bg-transparent text-sm outline-none"/></label></div>
        <div className="grid gap-5 lg:grid-cols-[1.02fr_.98fr]"><div className="grid content-start gap-4 sm:grid-cols-2">{visibleKos.map((item) => <article key={item.id} className="overflow-hidden rounded-[24px] border border-rose-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="relative h-[190px] overflow-hidden bg-rose-50"><img src={item.image_url || DEFAULT_PHOTO} onError={(event) => { event.currentTarget.src = DEFAULT_PHOTO; }} alt={`Foto kamar ${item.name}`} className="h-full w-full object-cover"/><span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#e76591]">{money(item.price)}<span className="font-semibold text-[#987f8b]"> / bln</span></span></div><div className="p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-extrabold">{item.name}</h3><p className="mt-1 flex items-center gap-1 text-xs text-[#9b8490]"><MapPin size={13} className="text-[#ff8fab]"/>{item.address}</p></div><span className="rounded-lg bg-[#fff7df] px-2 py-1 text-xs font-bold text-[#d49c41]">★ {Number(item.rating || 4.8).toFixed(1)}</span></div><div className="mt-3 flex flex-wrap gap-1.5">{(item.facilities || []).slice(0, 3).map((facility) => <span key={facility} className="rounded-full bg-[#f0f8fd] px-2.5 py-1 text-[10px] font-bold text-[#6d9fc6]">{facility}</span>)}</div><div className="mt-4 flex items-center justify-between border-t border-rose-50 pt-3"><span className="flex items-center gap-1 text-xs font-semibold text-[#927d87]"><MapPin size={14} className="text-[#ff8fab]"/>{(Number(item.distance_m || 0) / 1000).toFixed(1)} km ke kampus</span><button onClick={() => openBooking(item)} className="rounded-full bg-[#ff6fae] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#e85b98]">Pilih kamar</button></div></div></article>)}{!visibleKos.length && <div className="rounded-3xl bg-white p-8 text-center text-[#987f8b]">Kos tidak ditemukan. Coba kata pencarian lain.</div>}</div>
          <section className="overflow-hidden rounded-[25px] border border-rose-100 bg-white p-2 shadow-sm"><div className="flex items-center justify-between px-3 py-3"><div><b className="text-sm font-extrabold">Peta kos sekitar UBB</b><p className="mt-1 text-xs text-[#9b8490]">Pilih pin hati untuk melihat kos</p></div><span className="rounded-full bg-[#eef8ff] px-3 py-1 text-[10px] font-bold text-[#679cc4]">UBB · Balunijuk</span></div><MapContainer center={CAMPUS} zoom={14} scrollWheelZoom className="h-[420px] rounded-[19px]"><MapResize value={visibleKos.length}/><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"/><Marker position={CAMPUS}><Popup><b>Universitas Bangka Belitung</b><br/>Kampus Terpadu Balunijuk 🎓</Popup></Marker>{visibleKos.map((item) => <Marker key={item.id} position={[Number(item.lat) || CAMPUS[0], Number(item.lng) || CAMPUS[1]]} icon={heartPin}><Popup><div className="w-[180px]"><img src={item.image_url || DEFAULT_PHOTO} alt={item.name} className="mb-2 h-20 w-full rounded-lg object-cover"/><b>{item.name}</b><p className="my-1 text-xs">{money(item.price)} / bulan</p><button onClick={() => openBooking(item)} className="rounded-full bg-[#ff6fae] px-3 py-1.5 text-xs font-bold text-white">Pilih kamar</button></div></Popup></Marker>)}</MapContainer></section>
        </div>
      </section>
    </main>

    {selected && <div className="fixed inset-0 z-[1200] flex items-center justify-center overflow-y-auto bg-[#493740]/40 p-4" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}><section className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl"><button onClick={() => setSelected(null)} className="float-right rounded-full bg-rose-50 p-2 text-[#df6791]" aria-label="Tutup"><X size={18}/></button><div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#fff0f4] text-[#ff6fae]"><BedDouble/></div><h2 className="text-2xl font-black">Pilih kamar</h2><p className="mt-1 text-sm text-[#927d87]">Kamar tersedia di <b>{selected.name}</b></p><div className="mt-5 space-y-2">{loadingRooms ? <p className="rounded-xl bg-rose-50 p-4 text-sm">Memuat kamar...</p> : rooms.length ? rooms.map((room) => <button key={room.id} onClick={() => bookRoom(room.id)} className="flex w-full items-center justify-between rounded-2xl border border-rose-100 p-4 text-left hover:border-[#ff8fab]"><span><b>Kamar {room.room_number}</b><small className="mt-1 block text-[#9b8490]">{money(room.price)} / bulan</small></span><span className="rounded-full bg-[#eaf8ef] px-3 py-1 text-xs font-bold text-green-700">Booking</span></button>) : <div className="rounded-2xl bg-rose-50 p-4 text-sm text-[#927d87]">Kamar tersedia ditampilkan setelah database terisi. Jalankan <code>npm run seed</code> di folder backend.</div>}</div><p className="mt-4 text-center text-xs text-[#a28d97]">Booking berhasil akan otomatis membuat riwayat sewa.</p></section></div>}
    {message && <button onClick={() => setMessage('')} className="fixed bottom-5 left-1/2 z-[1300] -translate-x-1/2 rounded-full bg-[#493740] px-5 py-3 text-sm font-semibold text-white shadow-xl">{message} <span className="ml-2">×</span></button>}
  </div>;
}
