-- 좌우 세로 배너 컬럼 추가
alter table site_settings add column if not exists left_banner_url   text;
alter table site_settings add column if not exists left_banner_link  text;
alter table site_settings add column if not exists right_banner_url  text;
alter table site_settings add column if not exists right_banner_link text;
