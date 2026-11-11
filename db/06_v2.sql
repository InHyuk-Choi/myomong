-- v2 업그레이드: 단어기반 업보 + 묭코인 + 공지 + 메모
-- Supabase SQL Editor에 붙여넣고 Run 하세요. (프로젝트가 Active 상태여야 함)

-- 공지사항 내용
alter table site_settings add column if not exists notice text;
-- 업보로 칠 단어들 (줄바꿈으로 구분. 예: 방셀 / 똥글 / 단컷)
alter table site_settings add column if not exists upbo_keywords text;
-- 코인으로 칠 단어 (예: 묭코인)
alter table site_settings add column if not exists coin_keyword text;

-- 각 당첨 기록에 관리자 메모
alter table wins add column if not exists memo text;
