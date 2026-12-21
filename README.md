# 신령패 (神靈牌) 프로토타입

한국 전통 오라클 36장. React + TypeScript + Vite 기반 서버 없는 웹앱입니다.

## 실행
```
npm ci
npm run dev
npm test
npm run build
```

## 카드 뽑기
질문을 확정한 뒤 직접 카드를 선택하거나 **무작위로 자동 뽑기** 버튼으로 한 번에 뽑을 수 있습니다. 일부 카드를 고른 뒤에는 **남은 카드 자동 뽑기**로 이어서 뽑습니다. 이미 고른 카드는 유지되며 중복 없이 추첨합니다. 일일 검증형은 사건패·심리패·결과패 순서를 유지합니다.

## 이미지
`public/assets/cards/{spirit,event,mind,result}/` 아래에 WebP 이미지를 추가합니다. 정확한 파일명/ID 매핑은 `src/cards.ts`에 있습니다. 예: `public/assets/cards/spirit/spirit-dongja.webp`. 2:3 비율, 1024×1536 권장. 파일이 없으면 카드 뒷면과 이미지 바깥의 이름이 표시됩니다. 이미지를 추가 후 다시 빌드합니다.

## GitHub Pages
GitHub 저장소 Settings > Pages > Source를 GitHub Actions로 지정 후 main 브랜치에 push하면 제공된 workflow가 dist를 배포합니다. Vite 상대 경로 base를 사용합니다. 외부 GitHub 저장소는 아직 연결되지 않았습니다.

## 데이터 및 한계
브라우저 localStorage에 확정 리딩을 저장하고 JSON 내보내기 및 병합 가져오기를 지원합니다. 기존 ID는 덮어쓰지 않습니다. 다른 브라우저에서 자동 동기화되지 않습니다. 규칙 기반 조합 사전은 초기 예시 중심이며 등록되지 않은 조합은 모호함을 명시합니다. AI 리딩이나 실제 예측 확률을 제공하지 않습니다. 통계는 저장된 리딩 기준입니다. 시기 비교는 날짜 단위로 제공합니다.
