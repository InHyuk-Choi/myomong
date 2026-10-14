-- ============================================================
--  사이트 꾸미기 설정 (배너/갤러리/링크) — 한 줄만 존재
--  Supabase SQL Editor 에 붙여넣고 Run 하세요.
-- ============================================================
create table if not exists site_settings (
  id          int primary key default 1,
  banner_url  text,                         -- 상단 배너 이미지 URL
  station_url text,                          -- 배너 클릭 시 이동할 방송국 주소(선택)
  tagline     text,                          -- 제목 밑 한 줄 문구(선택)
  gallery     jsonb not null default '[]',   -- 갤러리 이미지 URL 배열
  updated_at  timestamptz not null default now(),
  constraint site_settings_single_row check (id = 1)
);

insert into site_settings (id) values (1) on conflict (id) do nothing;

grant all privileges on site_settings to service_role;
