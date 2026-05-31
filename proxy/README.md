# TWO POINT API 프록시 (Cloudflare Worker)

크롬 확장에 API 키를 노출하지 않기 위한 키 보호 프록시입니다.
확장은 이 Worker만 호출하고, Worker가 카카오/ODsay로 요청을 **실시간 중계**합니다.

## 동작 방식

```
[확장]  →  [이 Worker (키 보관)]  →  [카카오 / ODsay]
 키 없음     Origin 검증·레이트리밋        실제 응답
```

- 응답은 **저장·캐싱하지 않고** 그대로 전달합니다 (카카오/ODsay 약관 준수).
- 허용된 확장 `Origin`에서 온 요청만 처리합니다.
- 허용된 업스트림 경로만 통과시킵니다 (오픈 프록시 악용 방지).
- IP당 레이트리밋을 적용합니다 (기본 100건/분).

## 라우팅

| 프록시 경로 | 업스트림 | 허용 경로 |
|---|---|---|
| `/kakao/local/*` | `https://dapi.kakao.com/v2/local` | `search/keyword.json`, `search/address.json` |
| `/kakao/navi/*` | `https://apis-navi.kakaomobility.com/v1` | `directions` |
| `/odsay/*` | `https://api.odsay.com/v1/api` | `searchPubTransPathT`, `loadLane` |

## 배포 방법

### 1. 의존성 설치

```bash
cd proxy
npm install
```

### 2. Cloudflare 로그인

```bash
npx wrangler login
```

### 3. API 키를 시크릿으로 등록

키는 `wrangler.toml`에 적지 않습니다. 아래 명령으로 등록하세요.

```bash
npx wrangler secret put KAKAO_REST_KEY
npx wrangler secret put ODSAY_KEY
```

### 4. 배포

```bash
npm run deploy
```

배포 후 `https://two-point-proxy.<your-subdomain>.workers.dev` 형태의 URL이 출력됩니다.
이 URL을 확장의 `src/lib/config.ts`에 있는 `PROXY_BASE`에 넣으세요.

### 5. 허용 Origin 설정

확장 ID를 알게 되면(배포 후 웹스토어가 부여하거나, 개발 중 manifest `key`로 고정),
`wrangler.toml`의 `ALLOWED_ORIGINS`에 추가하고 다시 배포합니다.

```toml
[vars]
ALLOWED_ORIGINS = "chrome-extension://abcdefghijklmnop..."
```

> 비워두면(`""`) Origin 검증을 건너뜁니다. 초기 테스트 시에만 비워두고,
> 운영에서는 반드시 채워 넣으세요.

## 로컬 개발

```bash
npm run dev
```

기본적으로 `http://localhost:8787` 에서 실행됩니다.

## 비용·운영 메모

- 응답 캐싱을 하지 않으므로 호출량이 곧 카카오/ODsay 쿼터 소모로 이어집니다.
- 카카오 자동차 길찾기 무료 1만 건/일, ODsay는 서비스 유형별 일일 한도가 있습니다.
- 사용량이 늘면 레이트리밋(`wrangler.toml`의 `limit`/`period`)을 조정하거나
  유료 쿼터 전환을 검토하세요.
