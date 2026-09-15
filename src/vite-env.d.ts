/// <reference types="vite/client" />

// @crxjs/vite-plugin: '?script' 쿼리는 동적 콘텐츠 스크립트의 출력 파일명(문자열)을 반환한다.
declare module '*?script' {
  const src: string;
  export default src;
}

declare module '*?script&module' {
  const src: string;
  export default src;
}

declare module '*?worker&url' {
  const src: string;
  export default src;
}
