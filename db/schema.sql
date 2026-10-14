-- ============================================================
--  업보 사이트 DB 스키마
--  Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 RUN 하세요.
-- ============================================================

-- 1) 룰렛표 (상품 + 확률). 표가 바뀌면 새 행으로 쌓이는 "스냅샷".
create table if not exists roulette_tables (
  id          bigint generated always as identity primary key,
  name        text not null,                 -- 예: "방셀 룰렛"
  items       jsonb not null default '[]',    -- [{ "name": "🫧E 여친츠", "prob": 1 }, ...]
  is_current  boolean not null default true,  -- 현재 쓰는 표인지
  created_at  timestamptz not null default now()
);

-- 2) 당첨 기록 (한 줄 = 한 번의 당첨).
--    손으로 넣든, 나중에 확장프로그램이 넣든 여기로 들어옵니다.
create table if not exists wins (
  id            bigint generated always as identity primary key,
  viewer_id     text not null,                -- 후원자 계정 ID (닉네임 중복 방지용)
  viewer_nick   text not null default '',     -- 보여줄 닉네임
  roulette_name text not null default '',     -- 돌린 룰렛 이름
  item_name     text not null,                -- 당첨된 상품
  prob          numeric,                      -- 당첨 상품 확률(%)
  amount        integer,                      -- 후원 별풍선 수
  qty           integer not null default 1,   -- 수량(2배 룰렛이면 2 이상)
  won_at        timestamptz,                  -- 후원 시각 (KST 기준으로 표시)
  dedupe_key    text unique,                  -- 중복 방지 열쇠 (같은 당첨 두 번 방지)
  canceled      boolean not null default false,
  created_at    timestamptz not null default now()
);

create index if not exists wins_viewer_idx on wins (viewer_id);
create index if not exists wins_item_idx   on wins (item_name);

-- 3) 배송 장부 (사람+상품 단위의 "몇 개 해줬나" 숫자).
--    당첨 기록과 별개입니다. 처리 수량만 들고 있습니다.
create table if not exists deliveries (
  viewer_id   text not null,
  item_name   text not null,
  done_count  integer not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (viewer_id, item_name)
);

-- 참고: 이 MVP는 모든 DB 접근을 서버(Service Role 키)에서만 합니다.
-- 그래서 RLS(행 수준 보안)는 꺼둬도 되지만, 혹시 anon 키 노출에 대비해
-- 아래처럼 RLS를 켜고 공개 읽기 정책만 주는 것도 안전합니다. (선택)
-- alter table wins enable row level security;
-- create policy "public read wins" on wins for select using (true);

-- ============================================================
--  권한: 우리 서버 키(service_role)에게만 접근 허용
--  ("Automatically expose new tables"를 꺼둔 경우 아래가 필요합니다)
-- ============================================================
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
