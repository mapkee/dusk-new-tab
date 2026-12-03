let duskRegistration;
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(registration => {
      duskRegistration = registration;
      registration.update().catch(() => {});
    }).catch(() => {
      document.getElementById('offline-state').textContent = navigator.serviceWorker.controller
        ? 'Сохранённая версия продолжает работать. Проверим обновления, когда появится интернет.'
        : 'Не удалось подготовить офлайн-хранилище. Сейчас доступна онлайн-версия.';
    });
  });
}

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const installButton = document.createElement('button');
installButton.className = 'install-dusk control-button';
installButton.textContent = 'Установить Dusk';
installButton.hidden = Boolean(standalone);
const guide = document.createElement('dialog');
guide.id = 'install-guide';
guide.setAttribute('aria-labelledby', 'install-title');
guide.innerHTML = `<h2 id="install-title">Dusk на экране «Домой»</h2>
  <p>Открой эту страницу в Safari на iPhone или iPad.</p>
  <ol><li>Нажми «Поделиться» в меню Safari.</li><li>Выбери «На экран “Домой”».</li><li>Включи «Открывать как веб-приложение», если доступно, и нажми «Добавить».</li></ol>
  <p>На компьютере выбери установку приложения в адресной строке браузера, если она доступна.</p>
  <p>Перед установкой сохрани оформление через «Экспорт» в настройках. Safari и установленное приложение могут хранить настройки отдельно; файл можно импортировать в приложении.</p>
  <p id="offline-state" role="status">Подготавливаем интерфейс для работы без интернета…</p>
  <form method="dialog"><button class="control-button primary">Понятно</button></form>`;
document.body.append(installButton, guide);
let installPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault(); installPrompt = event;
});
installButton.addEventListener('click', async () => {
  if (installPrompt) {
    await installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === 'accepted') installButton.hidden = true;
    installPrompt = null;
  } else guide.showModal();
});
window.addEventListener('appinstalled', () => { installButton.hidden = true; });
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.ready.then(registration => {
    if (!duskRegistration) duskRegistration = registration;
    document.getElementById('offline-state').textContent = 'Интерфейс доступен офлайн. Для всей коллекции macOS нажми «Скачать все обои» в настройках.';
    refreshOfflineStatus();
  });
}

const pack = document.createElement('div');
pack.className = 'offline-pack';
pack.innerHTML = '<p id="offline-pack-status" role="status">Обои доступны онлайн. Выбранные фоны сохраняются на устройстве.</p><button id="download-wallpapers" type="button" class="control-button">Скачать все обои</button>';
document.getElementById('wallpaper-grid').before(pack);
const info = document.createElement('div');
info.className = 'app-info';
info.innerHTML = '<p>Dusk 1.9.0 · Веб-приложение</p><button id="check-update" class="control-button" type="button">Проверить обновления</button><p id="update-status" role="status"></p>';
document.getElementById('pane-layout').append(info);

function workerRequest(type, progress = () => {}) {
  return new Promise(async (resolve, reject) => {
    if (!('serviceWorker' in navigator)) { reject(Error('Недоступно в этом браузере')); return; }
    let timer;
    const channel = new MessageChannel();
    const stop = error => { clearTimeout(timer); channel.port1.close(); reject(error); };
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => stop(Error('Нет ответа. Проверь подключение и повтори.')), 45000); };
    arm();
    try {
      const registration = await navigator.serviceWorker.ready;
      channel.port1.onmessage = event => {
        arm();
        if (event.data.done) {
          clearTimeout(timer); channel.port1.close();
          if (event.data.error) reject(Error('Не удалось сохранить обои. Проверь свободное место.'));
          else resolve(event.data);
        } else progress(event.data);
      };
      registration.active.postMessage({ type, variant:matchMedia('(max-width:600px) and (orientation:portrait)').matches?'portrait':'desktop' }, [channel.port2]);
    } catch (error) { stop(error); }
  });
}
async function refreshOfflineStatus() {
  try {
    const data = await workerRequest('CACHE_STATUS');
    document.getElementById('offline-pack-status').textContent = `Фото на устройстве: ${data.count} из ${data.total}. Полный пакет для этого экрана: ${Math.round(data.bytes/1024/1024)} МБ. Векторные фоны уже доступны офлайн.`;
  } catch { /* Older workers are replaced automatically after installation. */ }
}
document.getElementById('download-wallpapers').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  const status = document.getElementById('offline-pack-status');
  status.textContent = 'Загрузка коллекции…';
  try {
    const data = await workerRequest('CACHE_WALLPAPERS', data => { status.textContent = `Загружаем: ${data.count} из ${data.total}`; });
    status.textContent = data.failed ? `Сохранено ${data.count} из ${data.total}. Повтори загрузку, когда появится интернет.` : 'Вся коллекция доступна без интернета.';
  } catch (error) { status.textContent = error.message; }
  finally { button.disabled = false; }
});
document.getElementById('check-update').addEventListener('click', async () => {
  const status = document.getElementById('update-status');
  status.textContent = 'Проверяем обновления…';
  try {
    if (!duskRegistration) throw Error();
    await duskRegistration.update();
    status.textContent = duskRegistration.installing ? 'Обновление загружается. Страница обновится автоматически.' : 'Обновлений нет. У тебя Dusk 1.9.0.';
  } catch { status.textContent = 'Проверка недоступна. Проверь подключение.'; }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && duskRegistration) duskRegistration.update().catch(() => {});
});
function resizeForKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  document.documentElement.style.setProperty('--visible-height', `${viewport.height}px`);
  document.documentElement.style.setProperty('--keyboard-bottom', `${Math.max(0, innerHeight - viewport.height - viewport.offsetTop)}px`);
}
window.visualViewport?.addEventListener('resize', resizeForKeyboard);
resizeForKeyboard();
