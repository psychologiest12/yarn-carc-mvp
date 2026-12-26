(() => {
  const client = document.querySelector('meta[name="google-adsense-account"]')?.content;
  const box = document.getElementById('resultAd');
  const unit = box.querySelector('ins');
  // Leave the slot empty until site approval. Never reload ads on filter changes.
  if (!/^ca-pub-\d{16}$/.test(client) || !/^\d+$/.test(unit.dataset.adSlot)) return;
  const results = document.getElementById('compareArea');
  let requested = false;
  let failed = false;
  function sync() {
    box.hidden = failed || document.body.dataset.screen !== 'compare' ||
      !results.querySelector('.all-scroll, .mcol-alt') || !results.offsetWidth ||
      unit.dataset.adStatus === 'unfilled';
    if (box.hidden || requested) return;
    requested = true;
    unit.dataset.adClient = client;
    const loader = document.createElement('script');
    loader.async = true;
    loader.crossOrigin = 'anonymous';
    loader.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
    loader.onerror = () => { failed = true; sync(); };
    document.head.append(loader);
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }
  const observer = new MutationObserver(sync);
  observer.observe(document.body, {attributeFilter:['data-screen']});
  observer.observe(results, {childList:true, subtree:true});
  observer.observe(unit, {attributeFilter:['data-ad-status']});
  sync();
})();
