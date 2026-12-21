# 🌐 돈살롱 · 연말정산 막차 계산기 & D-10 체크리스트

> **12월 31일 마감 D-10 · 놓치면 못 받는 연말정산 막차 계산기**
> 유튜브 쇼츠 채널 **돈살롱**([@찌쿨](https://www.youtube.com/@%EC%B0%8C%EC%BF%A8))과 함께 쓰는 무료 정적 웹앱입니다.

- **배포 주소 (GitHub Pages):** <https://coowoo99.github.io/donsalong/>
- **저장소:** <https://github.com/coowoo99/donsalong>
- **기준일:** 2026-12-21 (2026년 귀속 연말정산 기준)
- **기술 스택:** 순수 HTML + CSS + Vanilla JavaScript. 빌드 도구·외부 라이브러리·서버·추적 스크립트 없음.

---

## ✨ 핵심 기능

| # | 섹션 | 내용 |
|---|------|------|
| 0 | **히어로 & D-10 배너** | 딥 에메랄드 그린 + 골드 브랜드 컬러. 오늘이 12월 31일까지 며칠 남았는지(`D-10` → `D-DAY` → `종료`)를 **한국시간(KST) 기준으로 실시간 계산**해 표시. 돈살롱 유튜브 채널 바로가기. |
| 1 | **연금저축·IRP 세액공제 환급액 계산기** | 총급여 구간 선택(5,500만 원 이하 **16.5%** / 초과 **13.2%**, 지방소득세 포함), 연금저축(최대 600만 원)·IRP(합산 900만 원 한도) 슬라이더 + 숫자 입력, 예상 환급액 실시간 계산, 한도 사용률·남은 한도·초과 금액 안내, **증권사별 12/31 입금 마감시간** 주의사항, ISA 만기자금 60일 내 전환 추가 세액공제 안내. |
| 2 | **신용카드 vs 체크카드·현금영수증 황금비율 체크기** | 총급여 입력 시 **25% 문턱** 자동 계산, 사용액 진행률·초과 금액 표시, **남은 연말 결제수단 추천(체크·현금 30% vs 신용 15%)**, 2026년 개정 **자녀 수별 기본 한도**(300/350/400만 원, 7천만 원 초과 250/275/300만 원) 반영, 예상 소득공제액 산출, 연말 남은 지출 시뮬레이터. 선택 입력: 전통시장·대중교통(40%), 문화체육(30%, 총급여 7천만 원 이하), 자녀 수. |
| 3 | **12월 31일 전 필수 체크리스트** | ① 건강보험 연 1회 스케일링 ② 고향사랑기부제 10만 원 전액 세액공제(+답례품) ③ 카드 포인트·마일리지 현금화 ④ 시력보정용 안경·콘택트렌즈 1인당 50만 원 영수증 ⑤ 연금저축·IRP 납입. 체크 상태는 브라우저 **`localStorage`**에 자동 저장(새로고침·재방문에도 유지), 진행률 바 + 완료 메시지 + 초기화 버튼. |
| 4 | **돈살롱 추천 절약 꿀팁 (수익화 확장 슬롯)** | 쇼츠 **1편**·**2편** 카드 링크. 애드센스·쿠팡파트너스·금융 제휴 링크를 바로 끼워 넣을 수 있도록 HTML 주석 슬롯과 빈 광고 컨테이너를 미리 준비. 구독 CTA 배너. |
| 5 | **FAQ** | 환급 시기, IRP 단독 900만 원 공제, 총급여 확인 방법, 25% 문턱 포함 항목, 계산 결과의 한계 (JSON-LD `FAQPage` 구조화 데이터 포함). |

### 접근성·성능·SEO

- 모바일 우선 반응형(320px~1440px+), 가로 스크롤 없음.
- 모든 입력에 `<label>` 연결, 키보드 포커스 링(`:focus-visible`), `aria-live` 결과 영역, 스킵 링크, `prefers-reduced-motion` 대응.
- 이미지 전부 자체 호스팅(`assets/`, 외부 핫링크 없음) + `loading="lazy"`(쇼츠 썸네일).
- Open Graph / Twitter Card 메타, `WebApplication`·`FAQPage` JSON-LD, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `.nojekyll`.
- 외부 요청 0건. 계산에 입력한 숫자는 **어디에도 전송되지 않습니다**.

---

## 📁 파일 구조

```
donsalon-web/
├── index.html          # 전체 페이지 마크업 + 메타/JSON-LD + 수익화 슬롯 주석
├── style.css           # 브랜드 컬러·반응형 스타일 (CSS 변수로 색상 관리)
├── app.js              # 계산 로직(순수 함수) + UI 바인딩 + localStorage 체크리스트
├── README.md
├── robots.txt
├── sitemap.xml
├── site.webmanifest
├── .nojekyll           # GitHub Pages에서 Jekyll 빌드 건너뛰기 (정적 파일 그대로 배포)
└── assets/
    ├── donsalon-logo.png     # 프로필 로고 256px (헤더·미리보기용)
    ├── favicon-64.png
    ├── apple-touch-icon.png  # 180px
    ├── icon-192.png / icon-512.png  # PWA 매니페스트용
    ├── og-image.png          # 1200×630 Open Graph 카드
    ├── shorts-1.jpg          # 쇼츠 1편 썸네일 (540×960)
    └── shorts-2.jpg          # 쇼츠 2편 썸네일 (540×960)
```

---

## 🚀 GitHub Pages 배포

이 저장소는 이미 `main` 브랜치 루트에 사이트 파일이 올라가도록 준비되어 있습니다.

1. 저장소 → **Settings → Pages** 로 이동
2. **Build and deployment → Source:** `Deploy from a branch`
3. **Branch:** `main` / `/ (root)` 선택 → **Save**
4. 1~2분 뒤 <https://coowoo99.github.io/donsalong/> 에서 확인

> CLI로 권한이 있으면 다음 명령으로도 켤 수 있습니다.
>
> ```bash
> gh api -X POST repos/coowoo99/donsalong/pages \
>   -f 'source[branch]=main' -f 'source[path]=/'
> ```

로컬 미리보기:

```bash
cd donsalon-web
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 열기
```

---

## 💰 수익화 슬롯 끼워 넣는 방법

수익화와 관련된 모든 위치는 `index.html` 안에 `[ADSENSE SLOT]` · `[수익화 슬롯]` 주석으로 표시해 두었습니다. 지금은 전부 비어 있어 방문자에게 보이지 않습니다.

### 1) Google AdSense

1. AdSense 승인 후 `<head>` 안에 애드센스 스크립트를 추가:
   ```html
   <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>
   ```
2. 광고를 넣고 싶은 자리의 주석을 찾아 광고 유닛 코드를 넣습니다.
   - `<!-- [ADSENSE SLOT A] -->` : 섹션 01(연금저축·IRP) 상단
   - `#ad-slot-tips` : `04 · 돈살롱 추천 절약 꿀팁` 카드 아래 (내용이 비어 있으면 `:empty` CSS로 자동 숨김 → 코드를 넣으면 나타남)
   ```html
   <div class="ad-slot ad-slot--wide" aria-hidden="true">
     <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
          data-ad-slot="0000000000" data-ad-format="auto" data-full-width-responsive="true"></ins>
     <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
   </div>
   ```

### 2) 쿠팡파트너스 · 금융 제휴 카드

`index.html`의 `#tips` 섹션 안에 주석 처리된 템플릿이 있습니다.

```html
<!-- ▼▼ [수익화 슬롯 · 제휴/협찬 카드] ... ▼▼
<a class="tip-card tip-card--partner" href="PARTNER_URL" target="_blank" rel="sponsored nofollow noopener">
  ...
</a>
▲▲ [수익화 슬롯 끝] ▲▲ -->
```

- 주석을 풀고 `PARTNER_URL`, 이미지(`assets/`에 추가), 제목·설명을 바꿔 주세요.
- 제휴 링크에는 `rel="sponsored nofollow noopener"`를 유지해 주세요.
- 쿠팡파트너스는 **"이 게시물은 쿠팡 파트너스 활동을 통해 일정액의 수수료를 제공받을 수 있음"** 같은 대가성 문구 표시가 필요합니다. 카드 문구 또는 페이지 하단 고지에 함께 넣어 주세요.
- 카드가 3개가 되면 CSS 그리드는 `.tips-grid`(2열) → 2번째 줄에 자동으로 배치됩니다. 카드가 홀수 개면 `grid-template-columns: repeat(3, ...)` 등으로 조정하면 예쁩니다.

### 3) 새 쇼츠 추가하기

`#tips` 섹션의 `<a class="tip-card">` 블록을 복사해 아래 순서대로 추가:
`href="https://www.youtube.com/shorts/<영상ID>"`, `assets/shorts-N.jpg`(유튜브 영상 ID의 `https://i.ytimg.com/vi/<영상ID>/oar2.jpg`가 9:16 세로 썸네일입니다), 제목·설명.

---

## 🧮 숫자·문구 업데이트 가이드

매년 세법이 바뀌는 주제라, 아래 위치만 고치면 계산기가 일관되게 업데이트됩니다.

| 바꿀 것 | 위치 |
|---------|------|
| 마감일(연도) | `app.js` 상단 `DEADLINE = { year: 2026, month: 12, day: 31 }` |
| 연금저축·IRP 한도 | `app.js` 상단 `PENSION_LIMIT`(6,000,000) / `PENSION_COMBINED_LIMIT`(9,000,000) + `index.html` 라벨 문구 |
| 세액공제율 16.5% / 13.2% | `app.js` `calcPension()`의 `rate` + `index.html` 구간 선택 라벨·안내 문구 |
| 카드 소득공제 한도·공제율 | `app.js` `calcCard()`의 공제율·`baseCap`·`extraCap` 배열 + `index.html` 공제율 안내·FAQ |
| D-day 기준 연도 문구 | `app.js` `initHero()`(마감 후 "2026년 연말정산 마감") , `index.html` 히어로·푸터 문구 |
| 체크리스트 항목 | `index.html` `#checklist-list` 안의 `<label class="check-item">` (아이템 키는 `data-item="..."`, 저장 키는 `app.js` `CHECKLIST_STORAGE_KEY`) |
| 브랜드 색상 | `style.css` `:root`의 `--emerald-*`, `--gold-*`, `--mint-*` 변수 |
| OG 이미지 | `assets/og-image.png` (1200×630) 교체 + `index.html` 메타의 `og:image` |

> 금액 표기는 만 원 단위 입력이 기본입니다(예: 총급여 `5000` = 5,000만 원). `fmtMan()`이 "1,250만 원"처럼, `fmtWon()`이 "1,485,000원"처럼 표시합니다.

### 2026년 귀속 기준 주요 수치 (2026-12-21 확인)

- **연금저축·IRP 세액공제:** 연금저축 단독 600만 원, IRP 포함 합산 900만 원 한도. 공제율 15%/12% + 지방소득세 → **16.5%/13.2%** (총급여 5,500만 원 기준). 최대 환급액 **148만 5,000원 / 118만 8,000원**. 12월 31일 입금분까지 인정, 증권사별 마감시간 상이(IRP 오후 4시 마감인 곳도 있음). ISA 만기자금을 60일 내 연금계좌로 전환하면 전환금액 10%, 최대 300만 원 추가 세액공제(별도 한도). — 소득세법 제59조의3, 2026-12-14 동아일보·2026-12-20 매일경제 보도 등
- **시력보정용 안경·콘택트렌즈:** 1인당 연 50만 원까지 의료비 인정, 총급여 3% 초과분 15% 세액공제(최대 7만 5,000원). 미용 컬러렌즈·도수 없는 안경 제외. — 소득세법 시행령 제118조의5
- **신용카드 등 소득공제:** 총급여 25% 초과분부터. 신용카드 15% / 체크카드·현금영수증 30% / 전통시장·대중교통 40% / 문화체육 30%(총급여 7천만 원 이하). 2026년 사용분부터 자녀 수별 기본 한도 확대(7천만 원 이하 300/350/400만 원, 초과 250/275/300만 원), 추가 한도 300만/200만 원. — 조세특례제한법 제126조의2(2025-12-23 개정, 2026-09-18 시행본), 시행령 제121조의2
- **체크리스트:** 건강보험 스케일링 만 19세 이상 연 1회(1/1~12/31, 본인부담금 발생), 고향사랑기부제 10만 원 전액 세액공제(10만 초과~20만 44%, 20만 초과분 16.5%, 답례품 30% 이내), 카드포인트 통합조회, 연금저축·IRP.

> ⚠️ 계산 결과는 **참고용**입니다. 실제 세액공제·소득공제 금액은 납부 세액·부양가족·다른 공제에 따라 달라지므로, 신고 전 국세청 연말정산 안내(홈택스)를 확인하세요.

---

## ✅ 검증 기록 (2026-12-21)

빌드 도구 없이 아래 3단계로 검증을 마쳤습니다.

1. **계산 로직 단위 테스트 (QuickJS + 독립 Python 레퍼런스 교차검증)**
   - 연금저축·IRP: 한도/초과/IRP 단독 900만/16.5%·13.2% 등 20여 케이스 + 무작위 300회 교차검증
   - 카드 소득공제: 조문 산식 예시(112.5만·300만·375만·270만 원 등), 자녀 수별 한도, 7천만 원 경계, 문화체육 30% 적용 여부, 추가 공제 등 + 무작위 400회 교차검증
   - D-day: KST 자정 경계(12/20 23:59 → D-11, 12/21 00:00 → D-10, 12/31 → D-DAY, 1/1 → 종료) 검증
2. **브라우저 E2E 테스트 (Playwright + Chromium, 로컬 HTTP 서버)**
   - 페이지 로드 콘솔 오류 0 · 네트워크 오류 0 · 깨진 이미지 0 · 중복 ID 0 · 죽은 앵커 0
   - 모든 폼 컨트롤 접근 가능한 이름 확인, 외부 링크 `rel="noopener"` 확인
   - ① 계산기: 구간 선택·슬라이더·숫자 입력·한도 초과 경고·가득 채우기·초기화·결과 복사(클립보드)
   - ② 체크기: 빈 상태 → 예시 총급여 → 문턱/진행률/추천 상태 3종(before·mixed·check) → 소득공제액·계산 내역 → 남은 지출 시뮬레이터(체크·현금 우위 표시) → 자녀 한도·전통시장 추가 공제·7천만 원 초과 문화체육 제외 처리
   - ③ 체크리스트: 체크 → `localStorage` 저장 → 새로고침 후 유지 → 5개 완료 메시지 → 초기화 → 초기화 유지
   - 반응형: 320·390·768·1024·1440px에서 가로 넘침 0
   - 시간 고정 테스트: `D-DAY`(12/31) · `종료`(2027-01-02) 배지 상태
3. **시각 검수**: 데스크톱·모바일 섹션별 스크린샷 직접 확인.

---

## 🔒 개인정보

- 이 사이트는 서버가 없으며, 입력한 급여·납입액·사용액은 **브라우저 안에서만 계산**되고 어디에도 전송·저장되지 않습니다.
- 체크리스트 체크 상태만 사용자의 브라우저 `localStorage`(`donsalon_yearend_checklist_v1`)에 저장됩니다. "체크 초기화" 또는 브라우저 사이트 데이터 삭제로 언제든 지울 수 있습니다.

---

## 📌 관련 링크

- 돈살롱 유튜브: <https://www.youtube.com/@%EC%B0%8C%EC%BF%A8>
- 쇼츠 1편 — "12월 31일 지나면 그냥 날아가는 돈 3가지": <https://www.youtube.com/shorts/D3ozuh1aQF4>
- 쇼츠 2편 — "12월 31일 넘기면 못 받습니다! 연말정산 세액공제 막차 3가지": <https://www.youtube.com/shorts/aMwPUlRwAys>

© 2026 돈살롱. 국세청·금융기관과 무관한 개인 채널의 참고용 서비스입니다.
