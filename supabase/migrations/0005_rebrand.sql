-- Rebrand: Sama Buku -> Arunika Sama Karya
alter table public.company_settings alter column brand set default 'Arunika Sama Karya';
alter table public.company_settings alter column tagline set default 'Menyalakan karya, menumbuhkan makna.';

update public.company_settings set brand = 'Arunika Sama Karya' where brand = 'Sama Buku';
update public.company_settings set tagline = 'Menyalakan karya, menumbuhkan makna.' where tagline = 'Setiap Buku, Membuka Cerita.';
