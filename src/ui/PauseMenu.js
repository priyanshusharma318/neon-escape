export class PauseMenu {
  constructor(root, game) {
    this.root = root;
    this.game = game;

    this.el = document.createElement('section');
    this.el.id = 'pause-screen';
    this.el.className = 'overlay-screen';
    this.el.innerHTML = `
      <div class="cyber-panel dialog-card">
        <span class="subscreen-eyebrow">PURSUIT SUSPENDED</span>
        <h2 class="subscreen-title" style="color:var(--cyan)">PAUSED</h2>
        <div class="dialog-actions stack">
          <button class="cyber-btn primary" id="pause-resume" type="button">RESUME</button>
          <button class="cyber-btn" id="pause-retry" type="button">RESTART RUN</button>
          <button class="cyber-btn" id="pause-garage" type="button">GARAGE</button>
          <button class="cyber-btn" id="pause-menu" type="button">MAIN MENU</button>
        </div>
      </div>
    `;

    this.root.appendChild(this.el);

    this.el.querySelector('#pause-resume').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.togglePause();
    });
    this.el.querySelector('#pause-retry').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.startGame();
    });
    this.el.querySelector('#pause-garage').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.showScreen('garage');
    });
    this.el.querySelector('#pause-menu').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.showScreen('menu');
    });
  }

  show() {
    this.el.classList.add('active');
  }

  hide() {
    this.el.classList.remove('active');
  }
}
