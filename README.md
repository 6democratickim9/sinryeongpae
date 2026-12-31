# 신령패 · 그림으로 읽는 오늘

첨부 `sinryeongpae-web-v6.zip`의 54장 정적 앱을 메인 화면으로 제공합니다. 이미지, 해설, 폰트, 배경, 디자인과 기능은 ZIP 원본을 유지합니다.

## 실행과 배포

Node.js 22.13 이상에서 `npm ci`, `npm test`, `npm run build`로 검증하고 `npm run dev`로 실행합니다. 기존 GitHub Actions가 main push 시 테스트·빌드 후 `dist/`를 GitHub Pages에 배포합니다. 상대 경로를 사용하여 `/sinryeongpae/`에서도 동작합니다.

- `index.html`: 새 메인 화면
- `public/app.js`, `public/cards.js`, `public/style.css`: 원본 스크립트·54장 해설·스타일
- `public/web/01.webp` ~ `54.webp`: ZIP의 원본 카드 (04·29 수정본 포함)
- `public/m.otf`, `font-license.txt`, `back.svg`, `mountains.webp`: 폰트·라이선스·뒷면·배경
- `legacy.html`, `src/`: 기존 React 리딩 노트 앱 보존
- [첨부 안내 원문](docs/README_CODEX_v6.md)

## 주요 기능

기본·심리·신령·자유·사건패만·한 장 배열, 랜덤 한 장, 장수도 랜덤, 1~54장 직접 입력 추첨, 중복 방지, 자리별 반복 보조패·취소, 해설 검색, 기록 저장·다시 열기, 해석 프롬프트 복사·수동 복사를 제공합니다.

기록 변경과 보조패 추가 후에는 **기록 저장**을 눌러 반영합니다. 해석 프롬프트에 개인 메모는 포함되지 않으며 질문이나 기록을 외부로 자동 전송하지 않습니다.

## 기존 기록

새 앱은 `sinryeong54.records.v1`을 사용합니다. 기존 `sinryeongpae.records.v1`과 `oracle.notes.v1`은 삭제·변환하지 않습니다. 36장과 54장 덱은 서로 다르므로 자동 변환하지 않습니다.

기존 타로·레노먼드·36장 신령패와 노트는 [기존 리딩 노트](https://6democratickim9.github.io/sinryeongpae/legacy.html)에서 사용할 수 있습니다. 같은 주소·브라우저라면 기존 저장 기록을 그대로 읽습니다. 다른 도메인의 기록은 자동 이전되지 않습니다.

[기존 앱 및 게시판 안내](docs/LEGACY_APP.md). 게시판 서버는 별도 연결이 필요하며 이번 업데이트에서 활성화하지 않습니다.

## 검증

`npm test`에 기존 테스트와 v6 원본 smoke 테스트, 모든 원본 파일의 SHA-256 검사, 배열·보조패·기록·복사 회귀 검사가 포함됩니다. `tests/v6-assets.json`은 첨부 원본의 해시 목록입니다. `npm run build`는 기존 TypeScript 검사와 두 진입점 빌드를 수행합니다.

## 자리별 의미

배열 추첨 전 자리별 의미를 선택 입력합니다. 랜덤 추첨은 장수가 정해진 뒤 의미를 입력하고 실제 추첨을 시작합니다. 각 자리의 다음 보조패 의미를 입력한 뒤 보조패를 뽑으면 해당 보조패에 붙습니다. 결과 화면에서도 각 의미를 수정할 수 있으며 프롬프트에 반영됩니다. 기록 저장을 눌러 의미와 메모를 보존합니다. 이전 기록은 빈 의미로 정상 열립니다. 원본 해시 검사는 변경한 app.js·style.css를 제외한 60개 파일을 유지하며 빌드 시 두 수정 파일은 현재 소스와 비교합니다.
