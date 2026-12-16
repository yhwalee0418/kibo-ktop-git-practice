// release-notes.generated.json 을 카드로 그린다.
// kibo-ktop 의 src/components/custom/release-note-change-list.tsx 와 같은 규칙으로 그린다:
//   작업 묶음 상자 · 검토 배지 · 카드 종류별 색 · [태그] 제목 · 대상 고정폭 · 여러 줄은 목록 · 커밋 링크 · AI 적용 내용 버튼
const HANDOFF_PRESENTATION = {
    diff: {label: 'Diff 확인', color: 'info'},
    new: {label: '신규 추가', color: 'success'},
    overwrite: {label: '덮어쓰기', color: 'purple'},
    delete: {label: '삭제', color: 'error'},
}
const WORK_NATURE_PREFIX = '작업 성격:'
const WORK_NATURE_PATTERN = /^작업 성격:\s*(.+?)\s*\/\s*검토:\s*(가볍게|보통|꼼꼼히)\s*(?:—\s*(.+))?$/
const REVIEW_LEVEL_COLOR = {가볍게: 'success', 보통: 'warning', 꼼꼼히: 'error'}
const AI_GUIDE_LABEL = 'AI 적용 내용'
const AI_ATTACHMENT_LABEL = 'AI 첨부'
// 원본과 같다 — 일반 문장 · 확인 화면 등에서는 이 사이트 내부 링크만 새 창 링크가 되고, 그 밖의 마크다운 링크는 글자 그대로 남는다.
// kibo-ktop 의 /component-guide · /corp · /org 자리에 연습 저장소의 /component-guide · /pages 를 두고,
// 퍼블리싱 인덱스는 전달본 주소 /publishing-guide/ 로 건다(main 에서는 serve.mjs 가 / 로 보여 준다).
const INTERNAL_LINK_PATTERN = /\[([^\]]+)\]\((\/(?:component-guide|pages|publishing-guide)\/[^)\s]*)\)/g
const COMMIT_LINK_PATTERN = /\[([^\]]+)\]\((https:\/\/github\.com\/[^)\s]+)\)/g

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char])
const newWindowLink = (href, text) =>
    `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)} ↗<span class="sr-only"> (새 창)</span></a>`
const badge = (text, color) => `<span class="badge badge-${color}">${escapeHtml(text)}</span>`

// 링크는 확인 화면 · 영향 화면 · 커밋 줄에만 단다. 내용 · 변경 · 결과 같은 설명 줄에 링크를 써도 글자만 보인다(헷갈리지 않게).
const SCREEN_LINK_LABELS = ['확인 화면', '영향 화면']
const MARKDOWN_LINK_PATTERN = /\[([^\]]+)\]\([^)\s]+\)/g
const isScreenLine = (text) => SCREEN_LINK_LABELS.some((label) => text.startsWith(`${label}:`))

const renderText = (change, linked = isScreenLine(change)) => {
    if (!linked) return escapeHtml(change.replace(MARKDOWN_LINK_PATTERN, '$1'))
    let html = ''
    let cursor = 0
    for (const match of change.matchAll(INTERNAL_LINK_PATTERN)) {
        html += escapeHtml(change.slice(cursor, match.index)) + newWindowLink(match[2], match[1])
        cursor = match.index + match[0].length
    }
    return html + escapeHtml(change.slice(cursor))
}

const commitLinks = (label, value) => {
    if (!['커밋', 'GitHub Diff', 'Diff 링크'].includes(label)) return []
    const links = Array.from(value.matchAll(COMMIT_LINK_PATTERN), (match) => ({href: match[2], text: match[1]}))
    if (links.length > 0) return links
    return value.startsWith('https://github.com/') ? [{href: value, text: '변경사항 보기'}] : []
}

const renderDetailValue = (label, value) => {
    const links = commitLinks(label, value)
    if (links.length > 0) return links.map(({href, text}) => newWindowLink(href, text)).join('<span class="dot">·</span>')
    return renderText(value, SCREEN_LINK_LABELS.includes(label))
}

const aiGuides = []
const renderHandoff = (change) => {
    const {label, color} = HANDOFF_PRESENTATION[change.mode]
    const titleMatch = /^\[([^\]]+)\]\s*(.+)$/.exec(change.title)
    const titleText = titleMatch?.[2] ?? change.title
    const title = `${titleMatch ? `<b>[${escapeHtml(titleMatch[1])}]</b> ` : ''}${escapeHtml(titleText)}`
    const attachment = change.details.find((detail) => detail.label === AI_ATTACHMENT_LABEL)?.value
    const details = change.details
        .map((detail) => {
            if (detail.label === AI_ATTACHMENT_LABEL) return ''
            if (detail.label === AI_GUIDE_LABEL) {
                aiGuides.push({title: titleText, text: detail.value, attachment})
                return `<dt>${escapeHtml(detail.label)}</dt><dd><button type="button" class="ai-button" data-ai="${aiGuides.length - 1}">AI 적용 내용 보기</button></dd>`
            }
            const values = detail.value.split('\n').filter(Boolean)
            const valueClass = detail.label === '대상' ? ' class="mono"' : ''
            const body =
                values.length > 1
                    ? `<ul>${values.map((value) => `<li>${renderDetailValue(detail.label, value)}</li>`).join('')}</ul>`
                    : renderDetailValue(detail.label, values[0] ?? detail.value)
            return `<dt>${escapeHtml(detail.label)}</dt><dd${valueClass}>${body}</dd>`
        })
        .join('')
    return `<div class="handoff"><div class="handoff-head">${badge(label, color)}<strong>${title}</strong></div><dl>${details}</dl></div>`
}

const renderWorkNature = (change) => {
    const match = WORK_NATURE_PATTERN.exec(change)
    if (!match) return `<span class="bullet">${renderText(change)}</span>`
    const [, nature, level, note] = match
    return `<div class="work-nature">${badge(`검토: ${level}`, REVIEW_LEVEL_COLOR[level])}<strong>${escapeHtml(nature)}</strong>${note ? `<span class="muted">${escapeHtml(note)}</span>` : ''}</div>`
}

const renderItems = (items) =>
    `<ul class="items">${items
        .map((change) => {
            if (typeof change === 'string' && change.startsWith(WORK_NATURE_PREFIX)) return `<li>${renderWorkNature(change)}</li>`
            if (typeof change === 'string') return `<li><span class="bullet">${renderText(change)}</span></li>`
            if (change.type === 'handoff') return `<li>${renderHandoff(change)}</li>`
            return ''
        })
        .join('')}</ul>`

// 작업 묶음으로 나눈다 — 묶음 머리(group) 뒤로 다음 머리 전까지가 한 작업이다. 첫 머리 앞 항목은 제목 없는 묶음.
const renderChanges = (changes) => {
    const sections = []
    for (const change of changes) {
        if (typeof change === 'object' && change.type === 'group') sections.push({title: change.title, items: []})
        else if (sections.length === 0) sections.push({items: [change]})
        else sections.at(-1).items.push(change)
    }
    return sections
        .map((section) => {
            if (!section.title) return renderItems(section.items)
            const cardCount = section.items.filter((item) => typeof item === 'object' && item.type === 'handoff').length
            return `<section class="work" aria-label="${escapeHtml(section.title)}"><header>${badge('작업', 'outline')}<h4>${escapeHtml(section.title)}</h4><span class="muted">카드 ${cardCount}개</span></header>${renderItems(section.items)}</section>`
        })
        .join('')
}

// 지난 버전은 카드를 그대로 두고 접어 둔다 — 최신 버전만 펼쳐 보이고, 나머지는 눌러서 연다.
// 접힌 줄에는 작업 이름과 카드 수를 보여 어떤 릴리스였는지 바로 알 수 있게 한다.
const renderCollapsed = (changes, open = false) => {
    const groups = changes.filter((change) => typeof change === 'object' && change.type === 'group').map((change) => change.title)
    const cardCount = changes.filter((change) => typeof change === 'object' && change.type === 'handoff').length
    const plain = changes.filter((change) => typeof change === 'string' && !change.startsWith(WORK_NATURE_PREFIX) && change !== '카드는 작업할 순서대로 나열했습니다.')
    const summary =
        groups.length > 0
            ? `${escapeHtml(groups.join(' · '))} <span class="muted">작업 ${groups.length}개 · 카드 ${cardCount}개</span>`
            : `${escapeHtml(plain.slice(0, 1).join(''))} <span class="muted">변경 ${changes.length}건</span>`
    return `<details class="release-collapse"${open ? ' open' : ''}><summary>${summary}</summary><div class="release-collapse-body">${renderChanges(changes)}</div></details>`
}

const container = document.getElementById('release-notes')
const [{version}, {releases}] = await Promise.all([
    fetch('/content/version.generated.json').then((response) => response.json()),
    fetch(container.dataset.source, {cache: 'no-store'}).then((response) => response.json()),
])

const currentVersion = document.getElementById('current-version')
if (currentVersion) currentVersion.textContent = version
// 버전 업데이트 표 — kibo-ktop 퍼블리싱 인덱스와 같은 구성: 버전 | 릴리스 | 변경사항, 최신 버전 행 강조. 높이 제한 없이 모두 보인다.
// 맨 위 버전에 카드가 없으면(전달 파일 없이 릴리스한 버전) 카드가 있는 가장 최근 버전도 펼쳐 둔다.
// 그래야 맨 위가 한 줄짜리여도 마지막 작업 카드가 접혀서 안 보이는 일이 없다.
const hasCards = (release) => release.changes.some((change) => typeof change === 'object' && change.type === 'handoff')
const latestCardIndex = releases.findIndex(hasCards)
container.innerHTML =
    releases.length === 0
        ? '<p class="muted">아직 릴리스가 없습니다. work → main 머지 후 GitHub Actions 가 첫 릴리스를 만듭니다.</p>'
        : `<div class="release-table${container.dataset.full ? ' is-full' : ''}" role="region" aria-labelledby="release-notes-title"><table><caption class="sr-only">버전별 릴리스 날짜와 주요 변경사항</caption><thead><tr><th scope="col" class="col-version">버전</th><th scope="col" class="col-date">릴리스</th><th scope="col">변경사항</th></tr></thead><tbody>${releases
              .map(
                  (release, index) =>
                      // npm run preview 로 만든 줄도 kibo-ktop 처럼 릴리스된 줄과 똑같이 보인다(따로 표시하지 않음).
                      `<tr${index === 0 ? ' class="is-latest"' : ''}><th scope="row" class="col-version">${escapeHtml(release.version)}</th><td class="col-date"><time datetime="${escapeHtml(release.releasedAt)}">${escapeHtml(release.releasedAt)}</time></td><td>${index === 0 ? renderChanges(release.changes) : renderCollapsed(release.changes, index === latestCardIndex)}</td></tr>`,
              )
              .join('')}</tbody></table></div>`

// AI 적용 내용 — 원본처럼 카드에 펼치지 않고 버튼 → 창(텍스트 복사)으로 보인다.
const dialog = document.createElement('dialog')
dialog.className = 'ai-dialog'
document.body.append(dialog)
document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-ai]')
    if (!button) return
    const guide = aiGuides[Number(button.dataset.ai)]
    dialog.innerHTML = `<h3>${escapeHtml(guide.title)}</h3>${guide.attachment ? `<p class="muted">${escapeHtml(guide.attachment)}</p>` : ''}<pre>${escapeHtml(guide.text)}</pre><div class="dialog-actions"><button type="button" data-copy>복사</button><button type="button" data-close>닫기</button></div>`
    dialog.querySelector('[data-copy]').onclick = () => navigator.clipboard.writeText(guide.text)
    dialog.querySelector('[data-close]').onclick = () => dialog.close()
    dialog.showModal()
})
