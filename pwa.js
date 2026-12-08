/* PWA：註冊 Service Worker、安裝按鈕、更新提示、離線狀態 */
const installButton = document.getElementById('install-app');
const toast = document.getElementById('toast');
let deferredPrompt = null;
let toastTimer;

function notify(message, action) {
  if (!toast) return;
  toast.replaceChildren(document.createTextNode(message));
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'toast-action';
    button.textContent = action.label;
    button.onclick = () => { toast.hidden = true; action.run(); };
    toast.append(button);
  }
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, action ? 10000 : 3200);
}

const standalone = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// 安裝（Chrome、Edge、Android）
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredPrompt = event;
  if (installButton && !standalone()) installButton.hidden = false;
});

installButton?.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installButton.hidden = true;
});

window.addEventListener('appinstalled', () => {
  if (installButton) installButton.hidden = true;
  notify('已安裝波形實驗室，可從主畫面直接開啟。');
});

// iOS Safari 沒有安裝事件：第一次造訪時提示「加入主畫面」
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (isIOS && !standalone()) {
  try {
    if (!localStorage.getItem('waveform-lab-ios-hint')) {
      setTimeout(() => notify('在 Safari 點「分享」→「加入主畫面」，即可像 App 一樣離線使用。'), 2500);
      localStorage.setItem('waveform-lab-ios-hint', '1');
    }
  } catch {}
}

// 離線／上線提示
window.addEventListener('offline', () => notify('目前離線，已快取的實驗室仍可使用。'));
window.addEventListener('online', () => notify('已恢復網路連線。'));

// Service Worker（需 HTTPS 或 localhost）
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      const offerUpdate = worker => notify('實驗室有新版本。', {
        label: '立即更新',
        run: () => worker.postMessage('SKIP_WAITING')
      });
      if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(worker);
        });
      });
      // 只在「更新」時重新整理；第一次安裝由 clients.claim() 接管時不重新整理
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading || !hadController) return;
        reloading = true;
        location.reload();
      });
    } catch (error) {
      console.warn('Service Worker 註冊失敗：', error);
    }
  });
}
