// frontend-handoff 전달본 검사 — 전달본 안에 복사되어 워크플로의 "Verify handoff" 단계에서 실행된다.
import {existsSync, readFileSync} from 'node:fs'

const required = ['README.md', 'package.json', 'src/index.html', 'src/publishing-guide/index.html', 'src/constants/site.js']
const missing = required.filter((path) => !existsSync(path))
if (missing.length > 0) throw new Error(`handoff 에 필요한 파일이 없습니다: ${missing.join(', ')}`)

const site = readFileSync('src/constants/site.js', 'utf8')
if (/퍼블리싱 전용|SITE_ALLOW_INDEXING = false/.test(site)) {
    throw new Error('handoff 의 src/constants/site.js 에 퍼블리싱 가이드 값이 남아 있습니다.')
}
// 원본 저장소 전용 파일 · 구간이 남으면 안 되고, 전달해야 할 파일은 있어야 한다.
for (const path of ['src/publishing-tools', 'src/images/og', 'RELEASE_NOTES_DRAFT.md', '.github', 'docs', 'handoff']) {
    if (existsSync(path)) throw new Error(`handoff 에 전달하지 않는 파일이 남아 있습니다: ${path}`)
}
for (const path of ['src/index.html', 'src/publishing-guide/index.html', 'src/component-guide/index.html']) {
    if (/원본 전용|publishing-tools/.test(readFileSync(path, 'utf8'))) throw new Error(`handoff 에 원본 전용 구간이 남아 있습니다: ${path}`)
}
if (!existsSync('src/images/og-image.svg') || !readFileSync('src/images/og-image.svg', 'utf8').includes('서비스 공유 이미지')) {
    throw new Error('handoff 의 src/images/og-image.svg 가 서비스 공유 이미지가 아닙니다.')
}
JSON.parse(readFileSync('package.json', 'utf8'))
console.log('✅ handoff 검사 통과')
