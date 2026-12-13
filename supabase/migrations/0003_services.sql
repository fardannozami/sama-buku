-- Tabel layanan jasa
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  details text default '',
  price text default '',
  status text default 'Draft' check (status in ('Published','Draft')),
  created_at timestamptz default now()
);

alter table public.services enable row level security;

-- Public read
create policy "services_public_read" on public.services for select using (true);

-- Authenticated (admin) write
create policy "services_auth_write" on public.services for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Seed data (layanan contoh)
insert into public.services (name,description,details,price,status) values
('Biro Jasa Psikologi','Layanan asesmen dan konsultasi psikologi bersama psikolog berlisensi untuk individu, sekolah, dan perusahaan.',E'Psikotes rekrutmen dan seleksi karyawan\nTes minat dan bakat (penjurusan sekolah/kuliah)\nKonseling individu, pasangan, dan keluarga\nAsesmen psikologi untuk kebutuhan administrasi\nPelatihan dan workshop pengembangan diri','Mulai Rp150.000 / sesi','Published'),
('Jasa Konsultasi Psikologi','Sesi konsultasi pribadi dengan psikolog untuk membantu memahami dan mengatasi masalah emosi, stres, maupun hubungan.',E'Konsultasi tatap muka atau online (video call)\nKonsultasi masalah stres, kecemasan, dan suasana hati\nKonsultasi hubungan, keluarga, dan pengasuhan anak\nKonsultasi karier dan pengembangan diri\nDurasi sesi 60 menit, kerahasiaan terjaga','Mulai Rp200.000 / sesi','Published');
