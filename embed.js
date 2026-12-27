(() => {
  const script = document.currentScript;
  if (script.hasAttribute('data-page')) {
    const host = new URLSearchParams(location.search).get('embed');
    if (parent === window || !host) return;

    document.documentElement.style.overflowY = 'hidden';
    const page = document.querySelector('.page');
    new ResizeObserver(() => {
      const height = Math.ceil(page.getBoundingClientRect().height);
      parent.postMessage({ bukuHeight: height }, host);
    }).observe(page, { box: 'border-box' });
    return;
  }

  const url = new URL('index.html', script.src);
  url.searchParams.set('embed', location.origin);
  const frame = document.createElement('iframe');
  frame.title = 'Infografik Buku Favorit Generasi Z';
  frame.style.cssText = 'display:block;width:100%;border:0';
  frame.src = url.href;
  window.addEventListener('message', event => {
    if (event.origin !== url.origin || event.source !== frame.contentWindow) return;
    const height = event.data?.bukuHeight;
    if (Number.isSafeInteger(height) && height > 0) frame.style.height = `${height}px`;
  });
  script.after(frame);
})();
