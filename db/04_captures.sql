-- 확장프로그램이 보낸 원본 이벤트 보관 (디버그/감사용)
create table if not exists captures (
  id          bigint generated always as identity primary key,
  source      text,
  payload     jsonb,
  parsed_win  boolean not null default false,
  created_at  timestamptz not null default now()
);
grant all privileges on captures to service_role;
grant all privileges on all sequences in schema public to service_role;
