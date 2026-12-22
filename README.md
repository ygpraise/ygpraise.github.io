# 유치부 찬양반

선생님이 올린 **말씀 영상 · 찬양 · 사진 · 공지**를 부모님이 일별 / 주차별 / 월별로 보는 모바일 웹앱입니다.

- 부모님: 가정별 6자리 코드로 접속
- 선생님: 주소 뒤에 `#/admin` 을 붙이거나 첫 화면의 **교사용**을 눌러 로그인

> Supabase를 연결하기 전에는 **데모 모드**로 동작합니다. 데모 모드는 내 브라우저에만 저장되고 **보안 기능이 없습니다.** 실제 아이들 자료는 Supabase 연결 후에 올리세요.
> 데모 계정: 가정 코드 `123456`, 교사 `admin@demo.local` / `demo1234`

## 꼭 지킬 것

- **아이들 사진·영상을 GitHub 저장소에 넣지 마세요.** 저장소는 누구나 볼 수 있습니다. 사진은 앱의 관리자 화면에서만 올립니다.
- Supabase의 `service_role` / `secret` 키는 어디에도 붙여 넣지 마세요. 앱에는 `anon`(publishable) 키만 씁니다.

---

## 1. Supabase 준비 (무료)

### 1-1. 프로젝트 만들기
1. https://supabase.com 에 가입하고 **New project**를 누릅니다.
2. 이름과 데이터베이스 비밀번호를 정하고, Region은 `Northeast Asia (Seoul)`을 고릅니다.

### 1-2. 테이블과 보안 규칙 만들기
1. 왼쪽 메뉴 **SQL Editor** → **New query**
2. [`supabase/schema.sql`](supabase/schema.sql) 내용을 **전부** 복사해 붙여 넣고 **Run**
3. 오류 없이 끝나면 완료입니다. 다시 실행해도 괜찮습니다.

### 1-3. 익명 로그인 켜기 (부모님 접속용)
**Authentication → Sign In / Providers**에서 **Allow anonymous sign-ins**를 켜고 저장합니다.
(**Allow new users to sign up**은 켜 둔 채로 두세요. 끄면 부모님이 접속할 수 없습니다.)

### 1-4. 선생님 계정 만들기
1. **Authentication → Users → Add user → Create new user**
2. 이메일과 **긴 비밀번호**(12자 이상 권장)를 넣고 **Auto Confirm User**를 체크합니다.
3. **SQL Editor**에서 아래를 실행합니다. 이메일은 방금 만든 것으로 바꾸세요.

```sql
insert into public.admins (user_id)
select id from auth.users where email = '선생님@example.com'
on conflict do nothing;
```

선생님이 여러 명이면 같은 방법으로 추가합니다. 빼려면 `delete from public.admins where user_id = (select id from auth.users where email = '...');`

### 1-5. 주소와 키 복사
**Project Settings → API**(또는 화면 위 **Connect**)에서 다음 두 값을 복사합니다.
- **Project URL** (`https://xxxx.supabase.co`)
- **anon public** 키 (또는 **publishable** 키)

---

## 2. GitHub Pages로 올리기 (무료)

1. GitHub 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿉니다.
2. **Settings → Secrets and variables → Actions → Variables** 탭 → **New repository variable**
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon(publishable) 키
3. **Actions** 탭 → **GitHub Pages 배포** → **Run workflow** (또는 `main`에 push)
4. 끝나면 `https://<아이디>.github.io/<저장소이름>/` 에서 열립니다.

변수를 넣지 않고 배포하면 데모 모드로 올라갑니다.

> 무료 Supabase는 1주일 동안 사용이 없으면 **일시정지**됩니다. `Supabase 일시정지 방지` 워크플로가 3일마다 신호를 보내지만, GitHub는 저장소 활동이 60일 동안 없으면 예약 실행을 끕니다. 정지되면 Supabase 화면에서 **Restore**를 누르세요.

---

## 3. 선생님 사용법

| 메뉴 | 할 일 |
|---|---|
| 주차 자료 | 날짜를 고르면 그 주 주일로 맞춰집니다. 말씀 영상(유튜브 링크 또는 50MB 이하 파일), 찬양 음원(여러 개, 순서·제목 수정), 사진(여러 장) |
| 공지 | 날짜·제목·내용. 수정·삭제 가능 |
| 가정 코드 | 가정 이름 입력 → **코드 만들기** → **안내 복사** → 카톡으로 그 가정에만 전달. 그만 보게 하려면 **사용 중지** |
| 인트로 사진 | 사진을 고르면 연필 스케치로 바뀐 것만 올라갑니다 |

- **영상은 유튜브 "일부 공개"를 권장합니다.** 저장 공간과 전송량을 아낄 수 있습니다. 단, 일부 공개 링크는 **링크를 아는 사람은 누구나** 볼 수 있습니다. 아이 얼굴이 나오는 영상은 파일 업로드(비공개)를 고려하세요.
- 사진은 올리기 전에 자동으로 줄이며, 촬영 위치 정보도 함께 지워집니다.
- 영상 파일은 줄이지 않습니다. 촬영 위치 정보가 들어 있을 수 있습니다.

### 부모님 안내
- 받은 링크를 열고 6자리 코드를 입력합니다.
- 휴대폰에서 **홈 화면에 추가**하면 앱처럼 쓸 수 있습니다.
- 공용 기기라면 "이 기기에서 계속 로그인"을 끄세요.
- 카카오톡 안에서 열면 저장이 풀릴 수 있으니 Safari/Chrome으로 여는 것을 권장합니다.

---

## 4. 무료 요금제 한도 (2026-12 기준, https://supabase.com/pricing)

| 항목 | 한도 |
|---|---|
| 파일 저장 | 1GB |
| 파일 1개 | 50MB |
| 전송량 | 월 5GB |
| 데이터베이스 | 500MB |
| 일시정지 | 1주일 미사용 시 |
| 익명 로그인 | IP당 1시간 30회 |

- 전송량 예: 40MB 영상을 30가정이 한 번씩 보면 약 1.2GB입니다.
- 교회 와이파이에서 여러 가정이 동시에 처음 접속하면 "잠겼어요"가 뜰 수 있습니다. 1시간 뒤 다시 하거나 각자 모바일 데이터로 접속하세요.

## 5. 보안이 동작하는 방식과 한계
- 파일은 **비공개 저장소**에 있고, 코드를 확인받은 기기만 1시간짜리 임시 주소를 받습니다.
- 코드를 중지하면 그 뒤로는 새로 볼 수 없습니다. 이미 발급된 임시 주소는 **최대 1시간** 동안 열립니다. 이미 내려받은 파일은 회수할 수 없습니다.
- 코드 입력 실패는 제한됩니다(계정당 15분에 5회, IP당 1시간 20회, 전체 1시간 100회). 누군가 일부러 계속 틀리면 새 로그인이 1시간 막힐 수 있습니다. 이미 로그인한 가정은 영향이 없습니다.
- 가정 코드는 6자리라 비밀번호만큼 강하지 않습니다. 새는 것이 의심되면 중지하고 새로 만드세요.

---

## 6. 개발

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build
```

실제 서버에 연결해 보려면 `.env.example`을 `.env.local`로 복사해 값을 넣습니다.

**로컬에서만 인트로 사진 미리보기** (데모 모드 + 개발 서버 전용, 빌드에는 포함되지 않음, Python + Pillow 필요):

```bash
python3 scripts/prepare_local_intro.py ~/사진폴더/*.jpeg   # private/intro/ (git 제외)
npm run dev
```
