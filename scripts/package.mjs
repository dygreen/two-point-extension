/**
 * 웹스토어 업로드용 zip 패키징 스크립트.
 * - 프로덕션 빌드 후 dist/ 내용을 zip으로 묶는다.
 * - manifest.json의 version을 파일명에 포함한다.
 * - macOS 메타데이터(.DS_Store, __MACOSX)는 제외한다.
 *
 * 사용: npm run package
 */
import { execSync } from 'node:child_process';
import { readFileSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'));
const outName = `two-point-extension-v${manifest.version}.zip`;
const outPath = resolve(root, outName);

if (existsSync(outPath)) rmSync(outPath);

console.log('▶ 프로덕션 빌드...');
execSync('npm run build', { cwd: root, stdio: 'inherit' });

console.log(`\n▶ 패키징: ${outName}`);
execSync(`zip -r -X "${outPath}" . -x "*.DS_Store" -x "__MACOSX*"`, {
  cwd: resolve(root, 'dist'),
  stdio: 'inherit',
  shell: '/bin/bash',
});

console.log(`\n✅ 완료: ${outName}`);
console.log('   Chrome Web Store 개발자 대시보드에 이 파일을 업로드하세요.');
