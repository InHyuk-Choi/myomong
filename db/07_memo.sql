-- 각 사람+상품(업보)에 메모. 팬 화면에서 관리자가 적고, 모두가 봅니다.
-- Supabase SQL Editor에 붙여넣고 Run 하세요.

alter table deliveries add column if not exists memo text;
