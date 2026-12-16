// release-notes.generated.json 을 카드로 그린다 — kibo-ktop 퍼블리싱 인덱스의 릴리즈 노트 표와 같은 데이터 구조.
const MODE_LABEL = {diff: 'Diff 확인', new: '신규 추가', overwrite: '덮어쓰기', delete: '삭제'}

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char])

// [제목](주소) 마크다운 링크만 새 창 링크로 바꾼다.
const renderInline = (value) =>
    escapeHtml(value).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')

const renderChange = (change) => {
    if (typeof change === 'string') return `<li>${renderInline(change)}</li>`
    if (change.type === 'group') return `</ul><div class="group">${renderInline(change.title)}</div><ul>`
    const details = change.details
        .map(({label, value}) => `<dt>${escapeHtml(label)}</dt><dd>${renderInline(value)}</dd>`)
        .join('')
    return `</ul><div class="handoff mode-${change.mode}"><span class="badge">${MODE_LABEL[change.mode]}</span><strong>${renderInline(change.title)}</strong><dl>${details}</dl></div><ul>`
}

const [{version}, {releases}] = await Promise.all([
    fetch('/content/version.generated.json').then((response) => response.json()),
    fetch('/content/release-notes.generated.json').then((response) => response.json()),
])

document.getElementById('current-version').textContent = version
document.getElementById('release-notes').innerHTML =
    releases.length === 0
        ? '<p class="muted">아직 릴리스가 없습니다. work → main 머지 후 GitHub Actions 가 첫 릴리스를 만듭니다.</p>'
        : releases
              .map(
                  (release) =>
                      `<section class="card release"><h3>${release.version} <span class="muted">${release.releasedAt}</span></h3><ul>${release.changes.map(renderChange).join('')}</ul></section>`,
              )
              .join('')
