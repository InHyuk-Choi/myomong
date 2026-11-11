# 묘몽 업보 — Railway 24시간 자동 수집기

크롬·OBS를 안 켜도, **Railway 서버가 보이지 않는 브라우저로 후원알림 페이지를 24시간 열어두고**
룰렛 당첨을 자동으로 사이트에 쌓아줍니다. (크롬 확장프로그램을 서버가 대신 하는 구조)

---

## 배포 순서 (처음 한 번)

### 1. Railway 가입
- https://railway.app 접속 → **Login with GitHub** 로 로그인

### 2. 새 프로젝트 만들기
- **New Project** → **Deploy from GitHub repo** → 이 저장소(업보사이트) 선택
- Railway가 저장소를 연결합니다. (처음이면 GitHub 권한 허용)

### 3. 이 폴더만 쓰도록 설정 ⚠️ 중요
- 만들어진 서비스 클릭 → **Settings** 탭
- **Root Directory** 항목에 `railway` 입력 → 저장
  (이렇게 해야 사이트 전체가 아니라 이 수집기 폴더만 빌드해요)
- Build 방식은 **Dockerfile** 로 자동 인식됩니다.

### 4. 환경변수 3개 넣기
- **Variables** 탭 → 아래 3개 추가:

| 이름 | 값 |
|---|---|
| `SERVER_URL` | `https://myomong-seven.vercel.app` |
| `INGEST_TOKEN` | Vercel 환경변수의 `INGEST_TOKEN` 과 똑같은 값 |
| `ALERT_URL` | 묘몽69 후원알림 주소 (`https://weflab.com/page/...`) |

- 저장하면 자동으로 다시 배포됩니다.

### 5. 로그로 확인
- **Deployments → View Logs**
- `🟢 감시 시작: ...` 가 보이면 성공.
- 위플랩에서 **룰렛 테스트**를 돌리면 로그에 `✅ 당첨저장` 이 뜨고, 사이트에 당첨이 쌓입니다.

---

## 바뀐 게 있을 때
- **후원알림 주소가 바뀌면** → Railway의 `ALERT_URL` 값만 바꾸면 됩니다.
- **수집 로직을 고치면** → 깃에 푸시하면 Railway가 자동으로 다시 배포합니다.

## 안 될 때
- 로그에 빨간 오류가 뜨면 → 환경변수 3개가 맞는지 확인.
- `✅ 당첨저장` 이 안 뜨면 → 실제로 **룰렛**이 돌아갔는지(일반 별풍선은 수집 안 됨), `ALERT_URL` 이 맞는지 확인.

## 비용
- 브라우저를 24시간 돌려서 대략 월 몇 천 원 정도 나올 수 있어요. Railway 대시보드에서 사용량 확인 가능.
- 잠깐 끄고 싶으면 Railway에서 서비스를 **Pause**, 다시 켜려면 **Resume**.
