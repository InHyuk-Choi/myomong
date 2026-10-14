# 업보 사이트 (1단계: 웹사이트)

스트리머 룰렛 업보를 팬과 공유하는 사이트입니다. Next.js + Supabase, Vercel 무료 배포.

- 팬 페이지: `/{슬러그}` (예: `/heartz`)
- 관리자: `/{슬러그}/admin` (비밀번호 로그인)

## 지금 할 수 있는 것
- 룰렛표(상품+확률) 입력
- 당첨 기록 손 입력 / 취소
- 배송 처리(해준 개수) 입력
- 팬 공개 화면: 시청자별 업보 목록, 전체/완료/잔여 집계
- **당첨 입력 API는 나중에 확장프로그램이 그대로 호출**하도록 만들어 둠

---

## 설치 순서 (처음 한 번만)

### 1) Supabase 프로젝트 만들기 (무료)
1. https://supabase.com 가입 → **New project** 생성 (region은 Northeast Asia(Seoul) 추천)
2. 프로젝트가 만들어지면 왼쪽 메뉴 **SQL Editor** 열기
3. 이 저장소의 `db/schema.sql` 내용을 통째로 붙여넣고 **Run**
4. 왼쪽 **Project Settings → API** 에서 두 가지를 복사:
   - **Project URL** → `SUPABASE_URL`
   - **service_role** 키(secret) → `SUPABASE_SERVICE_ROLE_KEY`
     - ⚠️ 이 키는 비밀입니다. 절대 공개 저장소나 브라우저에 노출하지 마세요.

### 2) 환경변수 파일 만들기
`.env.local.example` 를 복사해서 `.env.local` 로 이름을 바꾸고 값을 채웁니다.

```
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
ADMIN_PASSWORD=원하는_비밀번호
SESSION_SECRET=아무_긴_랜덤_문자열
INGEST_TOKEN=아무_긴_랜덤_문자열
NEXT_PUBLIC_STREAMER_SLUG=heartz
NEXT_PUBLIC_STREAMER_NAME=하츠 업보시트
THRESHOLD_PERCENT=6
```

### 3) 내 컴퓨터에서 실행해보기
```
npm install
npm run dev
```
→ 브라우저에서 http://localhost:3000 열기. `/heartz/admin` 에서 로그인해 데이터 넣어보기.

---

## Vercel 무료 배포

### 1) 코드를 GitHub에 올리기
```
git init
git add .
git commit -m "업보 사이트 1단계"
```
GitHub에서 새 저장소를 만들고 push 합니다. (`.env.local` 은 `.gitignore`에 들어 있어 올라가지 않습니다 — 정상입니다.)

### 2) Vercel 연결
1. https://vercel.com 가입(GitHub 계정으로) → **Add New → Project**
2. 방금 올린 저장소 선택 → **Import**
3. **Environment Variables** 에 `.env.local` 의 값들을 **그대로 하나씩** 넣기
   (`NEXT_PUBLIC_` 로 시작하는 것 포함 전부)
4. **Deploy** 클릭

끝나면 `https://내프로젝트.vercel.app/heartz` 로 열립니다. 무료입니다.

> 환경변수를 바꾸면 Vercel에서 **Redeploy** 해야 반영됩니다.

---

## 2단계 미리보기 (자동 수집)

지금 `POST /api/wins` 는 두 가지 방법으로 당첨을 받습니다:
- 관리자 쿠키 (손 입력)
- `x-ingest-token` 헤더 = `INGEST_TOKEN` (프로그램 자동 입력)

2단계에서 만들 브라우저 확장프로그램은 위플랩 알림창의 당첨을 가로채서,
바로 이 API로 아래처럼 POST 하면 됩니다:

```
POST /api/wins
headers: { "content-type": "application/json", "x-ingest-token": "<INGEST_TOKEN>" }
body: {
  "viewer_id": "soop_id",
  "viewer_nick": "닉네임",
  "roulette_name": "방셀 룰렛",
  "item_name": "🫧E 여친츠",
  "prob": 1,
  "amount": 33,
  "qty": 1,
  "won_at": "2026-10-14T07:08:00+09:00"
}
```
`dedupe_key` 를 같이 보내면 같은 당첨이 두 번 들어와도 DB가 자동으로 막습니다.
