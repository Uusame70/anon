-- MAYAR KOZMETIK admin authorization
-- 1) Create your admin account from the admin panel's Supabase Auth sign-in flow / Supabase Dashboard.
-- 2) Replace YOUR_ADMIN_EMAIL below with the exact email used for that account.
-- 3) Run this entire script in Supabase SQL Editor.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.whatsapp_products enable row level security;
alter table public.perfumes enable row level security;

drop policy if exists "Admins can read own admin grant" on public.admin_users;
create policy "Admins can read own admin grant"
on public.admin_users for select to authenticated
using (user_id = auth.uid());

insert into public.admin_users (user_id)
select id from auth.users where email = 'YOUR_ADMIN_EMAIL'
on conflict (user_id) do nothing;

-- Cosmetics catalog: whatsapp_products
 drop policy if exists "Admin full access whatsapp_products" on public.whatsapp_products;
create policy "Admin full access whatsapp_products"
on public.whatsapp_products for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Perfume catalog: perfumes
 drop policy if exists "Admin full access perfumes" on public.perfumes;
create policy "Admin full access perfumes"
on public.perfumes for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- IMPORTANT:
-- Keep any existing public SELECT policies so the storefront can still display products.
-- Do NOT put a service_role key in admin.html or any browser code.

-- Perfume size and price management
alter table public.perfume_sizes enable row level security;
alter table public.perfume_prices enable row level security;

drop policy if exists "Admin full access perfume_sizes" on public.perfume_sizes;
create policy "Admin full access perfume_sizes"
on public.perfume_sizes for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "Admin full access perfume_prices" on public.perfume_prices;
create policy "Admin full access perfume_prices"
on public.perfume_prices for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Keep public SELECT policies for storefront access if they already exist.


-- Public storefront read access for perfume size and price options.
-- Admin write access remains controlled by the admin policies above.
drop policy if exists "Public can read active perfume sizes" on public.perfume_sizes;
create policy "Public can read active perfume sizes"
on public.perfume_sizes for select to anon, authenticated
using (active = true);

drop policy if exists "Public can read perfume prices" on public.perfume_prices;
create policy "Public can read perfume prices"
on public.perfume_prices for select to anon, authenticated
using (true);

drop policy if exists "Public can read active perfume intensities" on public.perfume_intensities;
create policy "Public can read active perfume intensities"
on public.perfume_intensities for select to anon, authenticated
using (active = true);
