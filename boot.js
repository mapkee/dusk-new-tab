if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // The dashboard still works online if storage is unavailable.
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
  <p id="offline-state" role="status">После первой загрузки Dusk готовит обои для работы без интернета.</p>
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
  navigator.serviceWorker.ready.then(() => {
    document.getElementById('offline-state').textContent = 'Dusk и встроенная коллекция обоев сохранены для работы без интернета.';
  });
}
