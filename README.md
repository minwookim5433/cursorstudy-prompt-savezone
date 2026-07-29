# 나만의 프롬프트

Google Sheets에 저장된 프롬프트를 검색하고, 한 번에 복사할 수 있는 원페이지 웹사이트입니다.

## 기능

- Google Sheets 실시간 데이터 불러오기
- 프롬프트 이름·내용 검색
- 테이블에서 원클릭 복사
- 로그인 없이 사용

## 사전 준비

Google Sheets 공유 설정을 **링크가 있는 모든 사용자 → 보기**로 변경해야 합니다.

- 시트 ID: `1g9UxWlob2BtZe7jp0GWa3mg-wiiuJ7TTPN4nY1A0V9Q`
- 시트 이름: `시트1`
- B열: 프롬프트의 이름
- C열: 프롬프트

## 로컬 실행

```bash
npx serve .
```

브라우저에서 `http://localhost:3000` 으로 접속합니다.

VS Code Live Server 확장을 사용해도 됩니다.

## 배포

정적 파일(`index.html`, `css/`, `js/`)만 업로드하면 됩니다.

- GitHub Pages
- Netlify
- Vercel

## 파일 구조

```
├── index.html
├── css/styles.css
├── js/app.js
└── README.md
```
