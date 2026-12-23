# 익명 게시판 연결

카드 뽑기와 개인 노트는 GitHub Pages만으로 동작합니다. 공개 게시판은 Cloudflare 계정과 Worker + D1 연결이 필요합니다. 현재 게시판을 설정하지 않으면 공개 글쓰기는 비활성화되고 연결 준비 안내가 표시됩니다. 개인 노트는 서버로 자동 전송되지 않습니다.

## 1. 계정 만들기

https://dash.cloudflare.com/sign-up 에서 직접 가입하고 이메일을 인증합니다. 가입과 약관 동의는 계정 소유자가 진행합니다. 유료 플랜 가입은 이 프로젝트의 설치 명령에 포함하지 않았습니다. 계정의 이용량과 비용은 대시보드에서 확인하세요.

## 2. 로그인 및 데이터베이스

저장소 루트에서 실행합니다.

```sh
npm ci
npx wrangler login
npx wrangler d1 create reading-notes-board
```

출력된 database_id를 `backend/wrangler.jsonc`의 `REPLACE_WITH_D1_DATABASE_ID` 대신 입력합니다. `ALLOWED_ORIGIN`은 경로 없이 `https://6democratickim9.github.io`로 유지합니다.

```sh
npx wrangler d1 migrations apply DB --remote --config backend/wrangler.jsonc
npx wrangler secret put APP_SECRET --config backend/wrangler.jsonc
npx wrangler secret put ADMIN_TOKEN --config backend/wrangler.jsonc
npx wrangler deploy --config backend/wrangler.jsonc
```

APP_SECRET과 ADMIN_TOKEN은 서로 다른 무작위 32바이트 이상 값을 비밀번호 관리자에서 생성하여 각 프롬프트에 입력합니다. 저장소나 GitHub 프런트엔드 변수에 넣지 마세요. APP_SECRET을 바꾸면 기존 글 비밀번호 검증이 달라지므로 운영 중에는 임의 교체하지 않습니다. ADMIN_TOKEN은 운영자 삭제 권한입니다.

## 3. GitHub Pages 연결

배포 결과의 Worker URL(예: `https://reading-notes-board.<account>.workers.dev`)을 복사합니다.

GitHub 저장소 Settings → Secrets and variables → Actions → Variables에서 **VITE_BOARD_API_URL** 이름으로 저장합니다. 이 값은 공개 API 주소이며 비밀키가 아닙니다. Actions → Deploy GitHub Pages → Run workflow로 다시 배포합니다.

배포 후 두 브라우저에서 글 목록 공유를 확인하고, 글 생성·잘못된 비밀번호 거절·수정·삭제를 확인하세요. 로컬 검증은 통과했지만 운영 계정에서의 최초 배포/요청 한도는 실제 연결 후 확인해야 합니다.

## 로컬 개발

```sh
cp backend/.dev.vars.example backend/.dev.vars
npx wrangler d1 migrations apply DB --local --config backend/wrangler.jsonc
npx wrangler dev --config backend/wrangler.jsonc --port 8787
```

다른 터미널에서:

```sh
VITE_BOARD_API_URL=http://localhost:8787 npm run dev -- --host localhost
node scripts/board-smoke.mjs
```

`backend/.dev.vars`의 예제 값은 로컬 테스트 전용입니다. 공개 환경에 사용하지 않습니다. 로컬 smoke 테스트는 임시 글을 생성·검증하고 삭제하며, localhost 외 주소에서는 실행을 거부합니다.

## 운영

- 닉네임 기본값 `ㅇㅇ`, 게시물 비밀번호 8자 이상.
- 공개 조회는 비밀번호 해시나 salt를 반환하지 않습니다.
- 글 작성은 IP 기준 30초당 1회, 변경 요청은 분당 10회·시간당 30회입니다. 같은 네트워크에서는 한도를 공유할 수 있습니다. 운영 DB에는 원본 IP 대신 서버 키로 만든 식별자가 잠시 저장됩니다.
- 비밀번호는 salt 및 서버 비밀키를 사용해 검증하며 평문 저장하지 않습니다.
- 관리자 삭제는 `DELETE /posts/<id>`에 올바른 Origin, `Authorization: Bearer <ADMIN_TOKEN>`, JSON 본문 `{}`를 전달합니다. 운영자 토큰을 브라우저 앱에 넣지 마세요.
- 개인 노트의 질문·카드·해석은 공유 버튼으로 작성 창에 복사됩니다. 실제 결과와 비공개 메모는 자동 복사하지 않습니다. 공개 게시를 눌러야 전송됩니다.
- 첫 버전은 텍스트 게시글만 지원합니다. 댓글·이미지 업로드·계정 동기화는 포함하지 않습니다.
- Cloudflare 관리자가 요청 로그를 볼 수 있으므로 법적·기술적 의미의 완전한 익명성을 보장하지 않습니다.

공식 문서: https://developers.cloudflare.com/d1/reference/migrations/ , https://developers.cloudflare.com/workers/wrangler/configuration/
