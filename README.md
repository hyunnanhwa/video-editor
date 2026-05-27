# Leon Video Editor

브라우저 기반 인터랙티브 비디오 편집기 MVP.
설치 없이 `index.html`을 열기만 하면 동작합니다.

## 핵심 기능

- **Asset Library** — 로컬 이미지/영상 업로드 (드래그앤드롭 또는 클릭). 호버 시 X 버튼으로 삭제.
- **Preview** — 타임라인 변경이 실시간 반영. 재생/정지/이전/다음 클립/스톱 컨트롤.
- **Transition Library** — 30종 트랜지션 (Dissolve, Slide, Push, Wipe, Iris, Zoom, Spin, Flip, Pixelate, Whip Pan, Glitch, Burn, Static 등).
- **Timeline** — 클립 드래그앤드롭으로 배치, 양 끝 핸들로 리사이즈, Delete 키로 삭제. 클립 사이로 트랜지션 드래그.
- **Export** — 효과까지 적용된 결과물을 WebM 파일로 다운로드 (Canvas + MediaRecorder).

## 빠른 시작

```bash
# 의존성 없음. 그냥 열면 됩니다.
open index.html

# 또는 로컬 서버 (권장 — file:// 프로토콜은 일부 브라우저에서 제약이 있을 수 있음)
python3 -m http.server 8080
# → http://localhost:8080
```

## 키보드 단축키

- `Space` — 재생 / 정지
- `Delete` / `Backspace` — 선택된 클립 삭제

## 파일 구조

```
leon-video-editor/
├── index.html              마크업 (간결)
├── styles/main.css         전체 스타일
└── scripts/
    ├── state.js            전역 상태 + 상수
    ├── transitions.js      트랜지션 정의 (DOM + Canvas 양쪽)
    ├── assets.js           파일 업로드, 라이브러리 렌더링
    ├── timeline.js         타임라인 렌더, 클립 드래그/리사이즈
    ├── preview.js          미리보기 창 렌더링
    ├── playback.js         재생 컨트롤
    ├── export.js           WebM 익스포트
    └── main.js             init, 이벤트 바인딩
```

각 모듈은 전역 객체 `Leon`에 등록되는 단순한 구조입니다.
번들러 / 빌드 도구 없이 브라우저가 직접 `<script>`로 로드합니다.

## 익스포트 노트

- 출력 포맷: **WebM** (VP9 우선, VP8 폴백)
- 해상도: 1280×720 / 30fps / 5 Mbps
- 모든 트랜지션이 Canvas 2D로 재구현되어 미리보기와 동일하게 렌더링됩니다.
- 결과 파일명: `leon_export_YYYY-MM-DDTHH-MM-SS.webm`

MP4가 필요하면 VLC나 HandBrake 같은 외부 도구로 변환하거나,
향후 버전에서 FFmpeg WASM 통합을 검토할 수 있습니다.

## 브라우저 호환성

Chrome / Edge / Firefox 최신 버전 권장.
Safari는 MediaRecorder의 WebM 지원이 제한적일 수 있습니다.

## 버전

v0.2.0 — MVP (모듈화 분리)
