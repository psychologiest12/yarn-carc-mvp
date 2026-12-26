// Only add issued URLs after confirming the exact product and eligible channel.
const partnerLinks = new Map();
function shoppingLinks(id) {
  const entry = partnerLinks.get(id);
  if (!entry) return '';
  const providers = [
    ['coupang','쿠팡', ['link.coupang.com'], '쿠팡 파트너스 활동으로 구매 시 일정액의 수수료를 제공받습니다.'],
    ['naver','네이버', ['naver.me','brandconnect.naver.com','smartstore.naver.com','brand.naver.com'], '네이버 쇼핑 커넥트 활동으로 판매 발생 시 수수료를 제공받습니다.']
  ];
  const links = [];
  for (const [key,label,hosts,notice] of providers) {
    if (!entry[key]) continue;
    let url;
    try { url = new URL(entry[key]); } catch { continue; }
    if (url.protocol !== 'https:' || !hosts.includes(url.host) || url.username || url.password) continue;
    links.push(`<p>${notice}<br><a class="chip" target="_blank" rel="sponsored noopener noreferrer" href="${esc(url.href)}">${label}에서 상품 보기 ↗</a></p>`);
  }
  return links.length ? '<aside aria-label="제휴 상품"><strong>제휴 광고</strong>'+links.join('')+'</aside>' : '';
}
