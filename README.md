# feedback

messfilm 앱들의 공개 의견함. 주소: https://messfilm.github.io/feedback/

빌드 도구 없는 정적 사이트입니다. 외부 라이브러리·추적·분석·쿠키가 없고, 이 저장소 밖으로 나가는 요청이 없습니다.

| 파일 | 하는 일 |
|---|---|
| `index.html` | 페이지 하나 |
| `assets/feedback.css`, `assets/feedback.js` | 모양과 동작 |
| `assets/fonts/instrument-serif/` | 영문 제목 글꼴 (SIL OFL, `OFL.txt`) |
| `config.json` | 앱 목록, 앱 색, "의견 남기기" 버튼 주소 |
| `posts.json` | 공개할 의견과 답 (처음엔 빈 배열) |
| `docs/evidence/feedback-page/` | 확인용 화면 캡처 |

## 주소

| 주소 | 보이는 것 |
|---|---|
| `/feedback/` | 모든 앱의 의견 |
| `/feedback/?app=quiet-hour` | 그 앱의 의견만 |
| `?lang=ko`, `?lang=en` | 언어 강제 (없으면 기기 언어: 한국어면 한국어, 아니면 영어) |
| `?theme=light`, `?theme=dark` | 미리보기용 화면 모드 강제 (없으면 기기 설정) |

`app` 값: `quiet-hour`, `round-running`, `eraum`, `mess-film`, `snore-pals`, `zombie-knight`. 모르는 값이면 전체를 보여 줍니다.

앱 안에서 연결할 때는 `https://messfilm.github.io/feedback/?app=<앱>` 을 씁니다.

## posts.json

글 하나가 객체 하나인 배열입니다. 순서는 상관없습니다(화면에서 `date` 최신순으로 정렬, 같은 날이면 파일에서 뒤에 있는 글이 위).

```json
[
  {
    "id": "2026-12-20-quiet-hour-1",
    "app": "quiet-hour",
    "date": "2026-12-20",
    "lang": "ko",
    "text": "사용자가 보낸 글",
    "status": "answered",
    "reply": "messfilm의 답",
    "replyDate": "2026-12-21",
    "fixedIn": "1.2"
  }
]
```

| 필드 | 필수 | 값 |
|---|---|---|
| `id` | 예 | 겹치지 않는 문자열. 권장 `YYYY-MM-DD-<app>-<번호>`. 글 주소 `#post-<id>` 로도 쓰임 |
| `app` | 예 | 위 `app` 값 중 하나 |
| `date` | 예 | 의견을 받은 날 `YYYY-MM-DD` |
| `lang` | 예 | 글의 언어 `ko` 또는 `en` |
| `text` | 예 | 사용자 글. **이름·메일 주소·전화번호 등 개인정보를 뺀 뒤** 넣는다. 줄바꿈은 `\n` |
| `status` | 예 | `received`(받음) · `planned`(고칠 예정) · `fixed`(고침) · `answered`(답함) |
| `reply` | 아니오 | messfilm의 답. 없으면 답 칸을 그리지 않음 |
| `replyDate` | 아니오 | 답한 날 `YYYY-MM-DD` |
| `fixedIn` | 아니오 | 고친 버전(예 `"1.2"`). `status` 가 `fixed` 일 때 "1.2에서 고침 / Fixed in 1.2" 로 보임 |

- 글은 글자 그대로 보입니다(HTML 로 해석하지 않음).
- `text` 나 `app` 이 비어 있는 항목은 보이지 않습니다. 모르는 `status` 는 `received` 로 보입니다.
- 사용자가 공개를 원하지 않는다고 적은 의견은 넣지 않습니다.
- 운영자가 GitHub API(contents API)로 이 파일을 직접 고칩니다. 고친 뒤 GitHub Pages 반영까지 1–2분 걸립니다.

## config.json — 의견 남기기 버튼 주소

```json
{
  "feedbackUrl": "mailto:messfilm@gmail.com",
  "apps": [
    { "id": "quiet-hour", "name": "Quiet Hour", "accent": "#EF9C2E", "feedbackUrl": null }
  ]
}
```

- 버튼 주소는 **앱의 `feedbackUrl` → 위의 공통 `feedbackUrl` → `mailto:messfilm@gmail.com`** 순서로 정합니다. `null` 이면 다음 것으로 넘어갑니다.
- `mailto:` 주소면 제목을 미리 채웁니다: `[Quiet Hour] 의견` / `[Quiet Hour] feedback` (전체 화면은 `[messfilm] …`). 주소에 이미 `subject=` 가 있으면 그대로 씁니다.
- `https://` 주소(웹 폼)면 메일 대신 그 폼을 새 탭으로 엽니다. 주소 안의 `{app}`, `{lang}`, `{subject}` 는 그 값으로 바뀝니다. 예: `"https://example.com/form?app={app}&lang={lang}"`
- `mailto:`, `http(s):` 가 아닌 주소는 쓰지 않고 다음 것으로 넘어갑니다.
- `name` 은 화면에 보이는 앱 이름, `nameKo` 는 한국어 화면에서 대신 보일 이름(선택, 없으면 `name`), `accent` 는 그 앱 화면의 강조색(`#RRGGBB`).
- 앱을 더하려면 `apps` 에 한 줄 넣고, `index.html` 의 탭(`<nav class="tabs">`)과 `assets/feedback.js` 의 `FALLBACK` 에도 같은 앱을 넣습니다.

## 로컬에서 보기

```sh
python3 -m http.server 8000   # 그다음 http://127.0.0.1:8000/
```

`file://` 로 직접 열면 브라우저가 JSON 읽기를 막아 "불러오지 못했어요" 가 보입니다.

## 공개 (병합 뒤 한 번)

저장소 Settings → Pages → Source: `Deploy from a branch`, Branch `main` / `/ (root)`. `.nojekyll` 이 있어 파일을 그대로 올립니다.
