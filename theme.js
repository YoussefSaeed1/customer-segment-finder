// Light for everyone at first; the button's choice is remembered in this browser.
{
  const root = document.documentElement, key = 'theme';
  try { if (localStorage.getItem(key) === 'dark') root.dataset.theme = 'dark'; } catch {}
  addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('theme'), show = () => b.setAttribute('aria-pressed', root.dataset.theme === 'dark');
    show();
    b.onclick = () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; show(); try { localStorage.setItem(key, root.dataset.theme); } catch {} };
  });
}
