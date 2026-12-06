import type { Maskapai } from './types'

/**
 * Tarif awal rute Bangkok (BKK/DMK) -> Jakarta (CGK).
 * PERKIRAAN, harga berubah tergantung tanggal & cara beli.
 * Selalu cek ulang di aplikasi/website maskapai dan perbarui di menu Pengaturan.
 */
export const MASKAPAI_DEFAULT: Maskapai[] = [
  {
    id: 'transnusa',
    nama: 'TransNusa',
    gratis_kg: 0,
    paket: [
      { kg: 4, harga: 259000 },
      { kg: 10, harga: 359000 },
      { kg: 16, harga: 559000 },
    ],
    per_kg: 80000,
    catatan: 'Paket prepaid rute CGK–BKK; kelebihan di bandara ±Rp400rb/5kg (rute internasional).',
  },
  {
    id: 'airasia',
    nama: 'AirAsia',
    gratis_kg: 0,
    paket: [
      { kg: 15, harga: 380000 },
      { kg: 20, harga: 450000 },
      { kg: 25, harga: 560000 },
      { kg: 30, harga: 680000 },
      { kg: 40, harga: 950000 },
    ],
    per_kg: 150000,
    catatan: 'Perkiraan. Beli bagasi saat booking / di app AirAsia (MOVE) jauh lebih murah daripada di bandara.',
  },
  {
    id: 'batik',
    nama: 'Batik Air',
    gratis_kg: 0,
    paket: [
      { kg: 5, harga: 300000 },
      { kg: 10, harga: 550000 },
      { kg: 15, harga: 800000 },
    ],
    per_kg: 120000,
    catatan: 'Perkiraan. Tiket ekonomi biasanya sudah termasuk bagasi; isi Bagasi gratis jika jatahnya dipakai untuk barang.',
  },
  {
    id: 'citilink',
    nama: 'Citilink',
    gratis_kg: 0,
    paket: [
      { kg: 5, harga: 275000 },
      { kg: 10, harga: 500000 },
    ],
    per_kg: 110000,
    catatan: 'Perkiraan. Jatah bagasi gratis tergantung jenis tiket; isi Bagasi gratis jika dipakai untuk barang.',
  },
  {
    id: 'kargo',
    nama: 'Jasa Kargo Udara',
    gratis_kg: 0,
    paket: [],
    per_kg: 120000,
    catatan: 'Untuk kirim via forwarder/cargo (bukan bagasi). Isi tarif per kg dari forwarder.',
  },
]

export interface HasilBagasi {
  biaya: number
  rincian: string
  perKg: number
}

/** Hitung biaya termurah untuk membawa `kg` barang dengan maskapai tertentu. */
export function hitungBagasi(m: Maskapai, kg: number): HasilBagasi {
  const total = Math.max(0, kg)
  if (total === 0) return { biaya: 0, rincian: '–', perKg: 0 }
  const butuh = Math.max(0, Math.ceil(total - (m.gratis_kg || 0)))
  if (butuh === 0) {
    return { biaya: 0, rincian: `Masuk jatah gratis ${m.gratis_kg}kg`, perKg: 0 }
  }
  const opsi: { biaya: number; rincian: string }[] = []
  if (m.per_kg > 0) opsi.push({ biaya: butuh * m.per_kg, rincian: `${butuh}kg × tarif per kg` })
  for (const p of m.paket) {
    if (p.kg >= butuh) opsi.push({ biaya: p.harga, rincian: `Paket ${p.kg}kg` })
    else if (m.per_kg > 0)
      opsi.push({ biaya: p.harga + (butuh - p.kg) * m.per_kg, rincian: `Paket ${p.kg}kg + ${butuh - p.kg}kg tambahan` })
  }
  // kombinasi 2 paket (misal 16kg + 10kg)
  for (const a of m.paket)
    for (const b of m.paket)
      if (a.kg + b.kg >= butuh) opsi.push({ biaya: a.harga + b.harga, rincian: `Paket ${a.kg}kg + ${b.kg}kg` })
  if (!opsi.length) return { biaya: 0, rincian: 'Tarif belum diisi', perKg: 0 }
  const best = opsi.reduce((x, y) => (y.biaya < x.biaya ? y : x))
  const free = m.gratis_kg ? ` (gratis ${m.gratis_kg}kg)` : ''
  return { biaya: best.biaya, rincian: best.rincian + free, perKg: best.biaya / total }
}
