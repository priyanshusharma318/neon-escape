import './styles/main.css';
import './styles/menu.css';
import './styles/hud.css';
import { Game } from './core/Game.js';

const loadingFill = document.getElementById('loading-bar-fill');
const loadingStatus = document.getElementById('loading-status');
const loadingScreen = document.getElementById('loading-screen');

function setProgress(pct, text) {
  if (loadingFill) loadingFill.style.width = `${pct}%`;
  if (loadingStatus) loadingStatus.textContent = text;
}

window.addEventListener('DOMContentLoaded', () => {
  try {
    setProgress(35, 'COMPILING NEON SHADERS...');
    requestAnimationFrame(() => {
      try {
        setProgress(68, 'DEPLOYING NEO TOKYO SECTOR...');
        const game = new Game();
        window.__NEON_ESCAPE__ = game;
        setProgress(100, 'SYSTEM ONLINE');
        setTimeout(() => {
          loadingScreen.classList.remove('active');
          setTimeout(() => {
            loadingScreen.style.display = 'none';
          }, 320);
        }, 320);
      } catch (err) {
        console.error('NEON ESCAPE init error:', err);
        setProgress(100, `INIT ERROR: ${err.message}`);
      }
    });
  } catch (err) {
    console.error('NEON ESCAPE bootstrap error:', err);
  }
});
