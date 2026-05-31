/**
 * TWO POINT API 프록시 (Cloudflare Worker)
 *
 * 목적: 크롬 확장에 API 키를 노출하지 않기 위해, 키를 서버(Worker)에 보관하고
 *       확장의 요청을 카카오/ODsay로 실시간 중계한다.
 *
 * 약관 준수:
 * - 카카오/ODsay 모두 응답 데이터의 저장·캐싱이 제한되므로 이 Worker는 응답을
 *   저장·캐싱하지 않고 그대로 전달(pass-through)만 한다.
 * - 호출량/비용 통제는 Origin 검증 + 레이트리밋으로만 수행한다.
 *
 * 보안:
 * - 허용된 확장 Origin(chrome-extension://<id>)에서 온 요청만 처리한다.
 * - 허용된 업스트림 경로만 통과시켜 오픈 프록시 악용을 막는다.
 * - IP당 레이트리밋을 적용한다.
 */

export interface Env {
  /** 카카오 REST API 키 (wrangler secret) */
  KAKAO_REST_KEY: string;
  /** ODsay API 키 (wrangler secret) */
  ODSAY_KEY: string;
  /** 허용 Origin 목록, 콤마로 구분. 예: "chrome-extension://abc...,chrome-extension://def..." */
  ALLOWED_ORIGINS: string;
  /** Cloudflare 네이티브 레이트리밋 바인딩 */
  RATE_LIMITER: RateLimiter;
}

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

type AuthKind = 'kakao' | 'odsay';

interface RouteConfig {
  /** 프록시 경로 프리픽스 (예: "kakao/local") */
  prefix: string;
  /** 실제 업스트림 베이스 URL */
  upstream: string;
  /** 허용된 하위 경로 (오픈 프록시 방지) */
  allow: string[];
  /** 인증 방식 */
  auth: AuthKind;
}

const ROUTES: RouteConfig[] = [
  {
    prefix: 'kakao/local',
    upstream: 'https://dapi.kakao.com/v2/local',
    allow: ['search/keyword.json', 'search/address.json'],
    auth: 'kakao',
  },
  {
    prefix: 'kakao/navi',
    upstream: 'https://apis-navi.kakaomobility.com/v1',
    allow: ['directions'],
    auth: 'kakao',
  },
  {
    prefix: 'odsay',
    upstream: 'https://api.odsay.com/v1/api',
    allow: ['searchPubTransPathT', 'loadLane'],
    auth: 'odsay',
  },
];

function parseAllowedOrigins(env: Env): string[] {
  return (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(origin: string | null, allowed: string[]): Headers {
  const headers = new Headers();
  // 허용 목록에 있는 Origin만 echo. 없으면 첫 번째 허용 Origin으로 고정.
  const allowOrigin = origin && allowed.includes(origin) ? origin : allowed[0] ?? '';
  if (allowOrigin) headers.set('Access-Control-Allow-Origin', allowOrigin);
  headers.set('Vary', 'Origin');
  headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type');
  headers.set('Access-Control-Max-Age', '86400');
  return headers;
}

function jsonError(status: number, message: string, cors: Headers): Response {
  const headers = new Headers(cors);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify({ error: message }), { status, headers });
}

function matchRoute(path: string): { route: RouteConfig; rest: string } | null {
  for (const route of ROUTES) {
    if (path === route.prefix) return { route, rest: '' };
    if (path.startsWith(route.prefix + '/')) {
      return { route, rest: path.slice(route.prefix.length + 1) };
    }
  }
  return null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const allowed = parseAllowedOrigins(env);
    const origin = request.headers.get('Origin');
    const cors = corsHeaders(origin, allowed);

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== 'GET') {
      return jsonError(405, 'Method Not Allowed', cors);
    }

    // Origin 검증 (베스트-에포트):
    // 크롬 확장이 host_permissions 경유로 fetch하면 Origin 헤더를 생략하는 경우가 많고,
    // 사용자 환경에 따라 들쭉날쭉하다. 따라서 Origin이 있을 때만 허용 목록과 대조하고,
    // 없으면 통과시킨다. 실질적 남용 방지는 경로 화이트리스트 + IP 레이트리밋이 담당한다.
    if (allowed.length > 0 && origin && !allowed.includes(origin)) {
      return jsonError(403, 'Forbidden origin', cors);
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/+/, '');

    const matched = matchRoute(path);
    if (!matched) {
      return jsonError(404, 'Unknown route', cors);
    }
    const { route, rest } = matched;

    if (!route.allow.includes(rest)) {
      return jsonError(403, 'Path not allowed', cors);
    }

    // 레이트리밋 (IP 기준)
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const { success } = await env.RATE_LIMITER.limit({ key: `${route.prefix}:${ip}` });
    if (!success) {
      return jsonError(429, 'Too Many Requests', cors);
    }

    // 업스트림 URL 구성 (응답 저장/캐싱 없이 그대로 중계)
    const upstreamUrl = new URL(`${route.upstream}/${rest}`);
    url.searchParams.forEach((value, name) => {
      // 클라이언트가 키를 보내더라도 무시 (서버 키로 덮어씀)
      if (name.toLowerCase() === 'apikey') return;
      upstreamUrl.searchParams.set(name, value);
    });

    const upstreamHeaders = new Headers();
    if (route.auth === 'kakao') {
      upstreamHeaders.set('Authorization', `KakaoAK ${env.KAKAO_REST_KEY}`);
    } else if (route.auth === 'odsay') {
      upstreamUrl.searchParams.set('apiKey', env.ODSAY_KEY);
      // ODsay Web 키는 IP가 아니라 도메인(Referer)으로 사용자를 식별한다.
      // Worker는 동적 IP라 Server 키(IP 인증)를 못 쓰므로, Worker 자신의 도메인을
      // Referer로 보낸다. → ODsay 콘솔에 이 도메인을 Web 플랫폼으로 등록해야 한다.
      upstreamHeaders.set('Referer', `https://${url.host}/`);
    }

    let upstreamRes: Response;
    try {
      upstreamRes = await fetch(upstreamUrl.toString(), {
        method: 'GET',
        headers: upstreamHeaders,
      });
    } catch {
      return jsonError(502, 'Upstream fetch failed', cors);
    }

    // 응답 본문은 그대로 전달, CORS 헤더만 부여 (캐싱 헤더는 추가하지 않음)
    const resHeaders = new Headers(cors);
    const contentType = upstreamRes.headers.get('Content-Type');
    if (contentType) resHeaders.set('Content-Type', contentType);
    resHeaders.set('Cache-Control', 'no-store');

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      headers: resHeaders,
    });
  },
};
