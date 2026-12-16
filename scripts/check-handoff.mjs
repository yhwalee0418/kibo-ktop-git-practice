// frontend-handoff 전달본 검사 — 전달본 안에 복사되어 워크플로의 "Verify handoff" 단계에서 실행된다.
import {existsSync, readFileSync} from 'node:fs'

const required = ['README.md', 'package.json', 'src/index.html', 'src/publishing-guide/index.html', 'src/constants/site.js']
const missing = required.filter((path) => !existsSync(path))
if (missing.length > 0) throw new Error(`handoff 에 필요한 파일이 없습니다: ${missing.join(', ')}`)

const site = readFileSync('src/constants/site.js', 'utf8')
if (/퍼블리싱 전용|SITE_ALLOW_INDEXING = false/.test(site)) {
    throw new Error('handoff 의 src/constants/site.js 에 퍼블리싱 가이드 값이 남아 있습니다.')
}
JSON.parse(readFileSync('package.json', 'utf8'))
console.log('✅ handoff 검사 통과')
