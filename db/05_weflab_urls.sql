-- 위플랩 연동 주소(후원알림 / 룰렛확률)를 관리자에서 저장하기 위한 칸 추가.
-- Supabase SQL Editor에 붙여넣고 Run 하세요. (프로젝트가 Active 상태여야 합니다)

alter table site_settings add column if not exists weflab_alert_url    text;
alter table site_settings add column if not exists weflab_roulette_url text;
