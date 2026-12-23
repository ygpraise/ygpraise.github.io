# 유치부 찬양반

선생님이 올린 **말씀 영상 · 찬양 · 사진 · 공지**를 부모님이 일별 / 주차별 / 월별로 보는 모바일 웹앱입니다.

- 부모님: 가정별 8자리 코드로 접속 (대문자·숫자, 대소문자 구분 없음)
- 선생님: 같은 입력칸에 12자리 **선생님 코드**를 넣으면 관리자 화면이 열립니다 (주소 뒤 `#/admin`도 같은 화면)
- 첫 화면: 인트로 사진이 먼저 보이고 아래에서 코드 입력창이 올라옵니다. 들어가면 **달력**이 먼저 보이고, 고른 날짜가 속한 주의 말씀·첸트·찬양·사진·공지가 바로 아래에 나옵니다

> Supabase를 연결하기 전에는 **데모 모드**로 동작합니다. 데모 모드는 내 브라우저에만 저장되고 **보안 기능이 없습니다.** 실제 아이들 자료는 Supabase 연결 후에 올리세요.
> 데모 계정: 가정 코드 `PRAY-2345`, 선생님 코드 `PRAY-TEAC-HER2`

## 꼭 지킬 것

- **아이들 사진·영상을 GitHub 저장소에 넣지 마세요.** 저장소는 누구나 볼 수 있습니다. 사진은 앱의 관리자 화면에서만 올립니다.
- **인트로 사진은 공개입니다.** 코드 없이도 주소를 아는 누구나 보고 저장할 수 있습니다. 아이 사진은 보호자 동의를 받은 것만 올리고, 주소는 찬양반에만 공유하세요.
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

> **이미 쓰던 프로젝트라면** 공개 인트로, 첸트 영상, 공지 이미지 때문에 `schema.sql` 전체를 한 번 더 실행해야 합니다. 새 테이블·저장소를 추가할 뿐 기존 자료는 지우거나 바꾸지 않습니다. 실행하기 전에는 첫 화면에 사진이 나오지 않고, 첸트 영상·공지 이미지·**인트로 사진**·**저장 공간**에는 안내 문구가 나옵니다.
> 예전에 올린 인트로 사진은 비공개로 남고 자동으로 공개되지 않습니다. 보여 줄 사진은 관리자 화면에서 다시 올리세요.

### 1-3. 익명 로그인 켜기 (부모님 접속용)
**Authentication → Sign In / Providers**에서 **Allow anonymous sign-ins**를 켜고 저장합니다.
(**Allow new users to sign up**은 켜 둔 채로 두세요. 끄면 부모님이 접속할 수 없습니다.)

같은 화면의 **Email** 설정에서 **Confirm email**은 **반드시 켜 두세요.** 끄면 남의 이메일 주소로도 바로 가입할 수 있습니다.

### 1-4. 선생님 코드 만들기
선생님 코드는 정해진 선생님 계정의 **비밀번호**입니다. 선생님은 코드만 입력합니다.

1. 내 컴퓨터에서 `npm install` 후 `npm run admin-code` (Node 22.6 이상). 12자리 코드가 출력됩니다.
   - 직접 지어내지 말고 꼭 이 명령으로 만드세요.
2. Supabase **Authentication → Users → Add user → Create new user**
   - Email: `teacher@praise-team.invalid` (실제 메일이 가지 않는 주소입니다)
   - Password: 출력된 값을 **하이픈 없이 대문자 그대로** 붙여 넣습니다. 앱은 입력한 코드를 항상 이 모양으로 바꿔 보냅니다.
   - **Auto Confirm User** 체크
3. **SQL Editor**에서 실행합니다.

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'teacher@praise-team.invalid'
on conflict do nothing;
```

4. **등록된 계정이 맞는지 꼭 확인**하세요. 아래 결과가 한 줄이고, UID가 **Authentication → Users**에서 방금 만든 계정과 같아야 합니다.

```sql
select a.user_id, u.email, u.created_at from public.admins a join auth.users u on u.id = a.user_id;
```

> Supabase가 `.invalid` 주소를 거부하면 내가 소유한 이메일로 만들고, GitHub 저장소 변수 `VITE_ADMIN_EMAIL`에 같은 주소를 넣은 뒤 위 SQL의 주소도 바꾸세요. 그 메일함을 가진 사람은 비밀번호를 재설정할 수 있으니 안전하게 관리하세요.

#### 설정을 끄지 마세요
- **Allow new users to sign up**: 끄면 익명 로그인도 함께 거부되어 **부모님이 접속할 수 없습니다.**
- **Email provider**: 끄면 비밀번호 로그인이 막혀 **선생님이 접속할 수 없습니다.**

그래서 이메일 가입만 따로 막지 않습니다. 누가 가입하더라도 `admins` 표에 없으면 선생님 권한이 없고, 가정 코드가 없으면 아무것도 볼 수 없습니다. **Confirm email**은 켜 두세요. ([Supabase Auth 소스](https://github.com/supabase/auth/tree/master/internal/api) `anonymous.go`, `token.go` 기준, 2026-12 확인)

#### 선생님 코드가 샜다면
1. **Authentication → Users**에서 선생님 계정을 **삭제**합니다. 선생님 권한이 즉시 사라집니다.
2. 위 1~4 순서로 새 코드, 새 계정을 만듭니다.

삭제가 오류로 실패하면 SQL Editor에서 비밀번호를 바꾸고 로그인 기록을 지웁니다(`새코드12자리`를 바꾸세요. 실제 프로젝트에서 시험하지 않은 방법입니다). 이 경우 이미 열려 있는 화면은 최대 1시간 동안 권한이 남을 수 있습니다.

```sql
update auth.users set encrypted_password = extensions.crypt('새코드12자리', extensions.gen_salt('bf'))
where email = 'teacher@praise-team.invalid';
delete from auth.sessions where user_id = (select id from auth.users where email = 'teacher@praise-team.invalid');
```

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
   - `VITE_ADMIN_EMAIL` = 선생님 계정 이메일 (`teacher@praise-team.invalid`를 그대로 썼으면 생략)
3. **Actions** 탭 → **GitHub Pages 배포** → **Run workflow** (또는 `main`에 push)
4. 끝나면 `https://<아이디>.github.io/<저장소이름>/` 에서 열립니다.

변수가 없으면 배포가 **실패**합니다. 체험용 데모 모드를 일부러 올리려면 저장소 변수 `ALLOW_DEMO` = `true` 를 넣으세요(Supabase 연결 후에는 지우세요).
`service_role` / `sb_secret_` 키를 넣어도 배포가 실패합니다. 그런 키를 한 번이라도 변수에 넣었다면 Supabase에서 폐기하고 새로 만드세요.

> 무료 Supabase는 1주일 동안 사용이 없으면 **일시정지**됩니다. `Supabase 일시정지 방지` 워크플로가 3일마다 신호를 보내지만, GitHub는 저장소 활동이 60일 동안 없으면 예약 실행을 끕니다. 정지되면 Supabase 화면에서 **Restore**를 누르세요.

---

## 3. 선생님 사용법

첫 화면의 코드 입력칸에 선생님 코드 입력. **이 기기에서 계속 로그인**은 혼자 쓰는 휴대폰에서만 켜세요.

| 메뉴 | 할 일 |
|---|---|
| 주차 자료 | 날짜를 고르면 그 주 주일로 맞춰집니다. 말씀 영상(유튜브 링크 또는 50MB 이하 파일), 첸트 영상(주마다 여러 개, 링크 또는 파일), 공지 이미지(공지마다 여러 장, 비공개), 찬양 음원(여러 개, 순서·제목 수정), 사진(여러 장) |
| 공지 | 날짜·제목·내용. 수정·삭제 가능 |
| 저장 공간(주차 자료 아래) | 1GB 중 사용량 확인. **정리**를 누르면 어디에도 쓰이지 않는 1시간 지난 파일을 지웁니다 |
| 가정 코드 | 가정 이름 입력 → **코드 만들기** → **안내 복사** → 카톡으로 그 가정에만 전달. 그만 보게 하려면 **사용 중지** |
| 인트로 사진 | **로그인 전 첫 화면**에 순서대로 2초씩 보입니다(공개). 추가·삭제·순서 변경 가능. 크기를 줄이고 촬영 위치 정보는 지워서 올라갑니다 |

- **영상은 유튜브 "일부 공개"를 권장합니다.** 저장 공간과 전송량을 아낄 수 있습니다. 단, 일부 공개 링크는 **링크를 아는 사람은 누구나** 볼 수 있습니다. 아이 얼굴이 나오는 영상은 파일 업로드(비공개)를 고려하세요.
- 사진은 올리기 전에 자동으로 줄이며, 촬영 위치 정보도 함께 지워집니다.
- 영상 파일은 줄이지 않습니다. 촬영 위치 정보가 들어 있을 수 있습니다.

### 부모님 안내
- 받은 링크를 열면 인트로 사진 위로 입력창이 올라옵니다. 8자리 코드를 입력합니다. (`ABCD-EFGH`, 가운데 `-`는 없어도 됩니다)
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

- 인트로 사진은 앱을 열 때 내려받습니다(5장이면 대략 1~2MB). 로그인하지 않은 방문자의 접속도 전송량에 들어갑니다.
- 전송량 예: 40MB 영상을 30가정이 한 번씩 보면 약 1.2GB입니다.
- 교회 와이파이에서 여러 가정이 동시에 처음 접속하면 "잠겼어요"가 뜰 수 있습니다. 1시간 뒤 다시 하거나 각자 모바일 데이터로 접속하세요.

### 1년 지난 영상 정리 (직접 해야 합니다)
자동 삭제 기능은 없습니다. 올린 **영상 파일**은 용량이 크므로 1년이 지나면 다음 순서로 정리하세요. 유튜브 링크로 올린 영상은 저장 공간을 쓰지 않습니다.
1. Supabase **Storage → media → video / chant**에서 파일을 내려받아 컴퓨터나 드라이브에 보관합니다. (원본이 휴대폰에 있으면 그것을 보관해도 됩니다)
2. 관리자 화면에서 그 주 날짜를 고르고 **말씀 삭제** 또는 첸트 **삭제**를 누릅니다.

---

## 5. 보안이 동작하는 방식과 한계
- **예외: 인트로 사진**은 공개 저장소 `intro-public`과 표 `intro_public`에 있어 로그인 없이 읽힙니다. 올리기·삭제는 선생님만 할 수 있습니다. 삭제해도 저장소 캐시 때문에 주소를 아는 사람에게는 한동안(최대 1시간 정도) 열릴 수 있습니다. 검색 엔진에는 노출하지 않도록 `noindex`를 넣었지만 접근을 막는 장치는 아닙니다.
- 그 밖의 파일은 **비공개 저장소**에 있고, 코드를 확인받은 기기만 임시 주소(서명 URL)를 받을 수 있습니다. 앱은 1시간짜리를 요청합니다.
- **임시 주소의 유효 시간은 요청하는 쪽이 정합니다.** 유효한 코드를 가진 사람이 도구를 쓰면 **몇 년짜리 링크**를 만들 수 있고, 그 링크는 로그인 없이 열립니다. **코드를 중지해도 이미 만든 링크는 막히지 않습니다.** 파일을 내려받아 옮기는 것도 막을 수 없습니다. 코드는 믿을 수 있는 가정에만 주세요.
- 코드를 중지하면 그 코드로는 **새로** 볼 수 없습니다.

### 링크나 코드가 샜다면
1. 관리자 화면에서 해당 코드를 **사용 중지**합니다.
2. 새어 나간 파일을 **삭제하고 다시 올립니다.** 새 경로가 되어 예전 링크는 열리지 않습니다.
3. 파일이 많거나 무엇이 샜는지 모르면 Supabase의 **JWT 키를 교체**(Project Settings → JWT Keys)하고, 새 anon(publishable) 키를 저장소 변수에 넣어 다시 배포합니다. 키 교체로 예전 링크가 모두 무효가 되는지는 프로젝트의 키 방식에 따라 다를 수 있으니, **예전 링크를 직접 열어 확인**하고 열리면 2번을 하세요.

- 선생님 코드는 31종 문자 12자리입니다. 로그인 시도 제한은 Supabase의 기본 설정을 따릅니다.
- 가정 코드 입력 실패는 제한됩니다(계정당 15분에 5회, IP당 1시간 20회). 코드는 31종 문자 8자리(약 8,500억 가지)입니다.

---

## 6. 개발

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build
```

실제 서버에 연결해 보려면 `.env.example`을 `.env.local`로 복사해 값을 넣습니다.

**로컬에서만 인트로 사진 미리보기** (데모 모드 + 개발 서버 전용, 로그인 전 화면에 보임, 빌드에는 포함되지 않음, Python + Pillow 필요):

```bash
python3 scripts/prepare_local_intro.py ~/사진폴더/*.jpeg   # private/intro/ (git 제외)
npm run dev
```
