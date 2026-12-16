// 설치 없이 화면을 띄우는 정적 서버 — node scripts/serve.mjs <폴더> → http://localhost:3000
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname, join, normalize, resolve} from 'node:path'

const root = resolve(process.argv[2] ?? 'src')
const port = Number(process.env.PORT ?? 3000)
const TYPES = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png'}

createServer(async (request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    const filePath = join(root, normalize(pathname.endsWith('/') ? `${pathname}index.html` : pathname))
    if (!filePath.startsWith(root)) return response.writeHead(403).end()
    try {
        const body = await readFile(filePath).catch((error) => {
            // 퍼블리싱 인덱스는 전달본에서 /publishing-guide/ 로 옮겨진다 — main 에서 그 링크를 열면 / 의 인덱스를 보여 준다.
            if (pathname.startsWith('/publishing-guide/')) return readFile(join(root, normalize(pathname.replace('/publishing-guide/', '/')).replace(/\/$/, '/index.html')))
            throw error
        })
        response.writeHead(200, {'Content-Type': `${TYPES[extname(filePath)] ?? 'application/octet-stream'}; charset=utf-8`}).end(body)
    } catch {
        response.writeHead(404).end('Not found')
    }
}).listen(port, () => console.log(`▶ http://localhost:${port} (${root})`))
