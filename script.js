/**
 * ============================================================================
 * SDF104: OBJECT-ORIENTED PROGRAMMING - PORTFOLIO SCRIPT
 * Architecture:
 *   1. class Butterfly       -> Represents a single animated butterfly entity
 *   2. class ButterflySystem -> Manages swarm lifecycle, physics & cursor tracking
 *   3. class PortfolioUI     -> Manages interactive UI filters, theme & forms
 * ============================================================================
 */

/**
 * Class 1: Butterfly
 * Encapsulates the state, appearance, and movement behavior of one butterfly.
 */
class Butterfly {
  constructor(container, x, y) {
    this.container = container;
    this.x = x ?? Math.random() * window.innerWidth;
    this.y = y ?? Math.random() * window.innerHeight;

    // Velocity and organic wandering angles
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.8 + Math.random() * 1.1;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.wanderAngle = Math.random() * Math.PI * 2;

    // Visual customization per instance
    this.scale = 0.65 + Math.random() * 0.65;
    this.flapSpeed = (0.22 + Math.random() * 0.18).toFixed(2) + 's';
    const palettes = [
      ['#c084fc', '#f472b6'],
      ['#a855f7', '#e879f9'],
      ['#818cf8', '#c084fc'],
      ['#d946ef', '#f0abfc']
    ];
    this.colors = palettes[Math.floor(Math.random() * palettes.length)];

    this.element = this.createDOMElement();
    this.container.appendChild(this.element);
  }

  /**
   * Builds an SVG butterfly with separate left and right wings for 3D flapping.
   */
  createDOMElement() {
    const wrapper = document.createElement('div');
    wrapper.className = 'butterfly';
    wrapper.style.setProperty('--flap-speed', this.flapSpeed);

    const [primary, secondary] = this.colors;
    wrapper.innerHTML = `
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g class="wing-left">
          <path d="M50 48 C25 12, 2 22, 12 50 C18 65, 36 58, 50 52 Z" fill="${primary}" fill-opacity="0.88"/>
          <path d="M50 53 C28 56, 14 76, 28 86 C40 92, 47 72, 50 57 Z" fill="${secondary}" fill-opacity="0.82"/>
        </g>
        <g class="wing-right">
          <path d="M50 48 C75 12, 98 22, 88 50 C82 65, 64 58, 50 52 Z" fill="${primary}" fill-opacity="0.88"/>
          <path d="M50 53 C72 56, 86 76, 72 86 C60 92, 53 72, 50 57 Z" fill="${secondary}" fill-opacity="0.82"/>
        </g>
        <rect x="48.5" y="34" width="3" height="32" rx="1.5" fill="#f5f0ff"/>
      </svg>
    `;
    return wrapper;
  }

  /**
   * Updates position with gentle wandering and subtle attraction toward the cursor.
   */
  update(mouse) {
    this.wanderAngle += (Math.random() - 0.5) * 0.18;
    this.vx += Math.cos(this.wanderAngle) * 0.04;
    this.vy += Math.sin(this.wanderAngle) * 0.04;

    // Gentle attraction if cursor is active and within 260px
    if (mouse.active) {
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 35 && dist < 260) {
        this.vx += (dx / dist) * 0.055;
        this.vy += (dy / dist) * 0.055;
      }
    }

    // Clamp maximum velocity so movement stays graceful
    const maxSpeed = 2.1;
    const currentSpeed = Math.hypot(this.vx, this.vy);
    if (currentSpeed > maxSpeed) {
      this.vx = (this.vx / currentSpeed) * maxSpeed;
      this.vy = (this.vy / currentSpeed) * maxSpeed;
    }

    this.x += this.vx;
    this.y += this.vy;

    // Softly wrap around viewport edges
    const pad = 40;
    if (this.x < -pad) this.x = window.innerWidth + pad;
    if (this.x > window.innerWidth + pad) this.x = -pad;
    if (this.y < -pad) this.y = window.innerHeight + pad;
    if (this.y > window.innerHeight + pad) this.y = -pad;

    // Rotate butterfly to face direction of travel
    const headingDeg = (Math.atan2(this.vy, this.vx) * 180) / Math.PI + 90;
    this.element.style.transform = `translate3d(${this.x}px, ${this.y}px, 0) rotate(${headingDeg}deg) scale(${this.scale})`;
  }

  destroy() {
    this.element.remove();
  }
}

/**
 * Class 2: ButterflySystem
 * Manages the collection of Butterfly objects, user pointer events, and animation loop.
 */
class ButterflySystem {
  constructor(layerId, counterId, initialCount = 14, maxCount = 32) {
    this.layer = document.getElementById(layerId);
    this.counterEl = document.getElementById(counterId);
    this.butterflies = [];
    this.maxCount = maxCount;
    this.enabled = true;
    this.mouse = { x: 0, y: 0, active: false };

    this.spawnInitial(initialCount);
    this.bindEvents();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  spawnInitial(count) {
    for (let i = 0; i < count; i++) {
      this.addButterfly();
    }
  }

  addButterfly(x, y) {
    if (this.butterflies.length >= this.maxCount) {
      const oldest = this.butterflies.shift();
      oldest.destroy();
    }
    const butterfly = new Butterfly(this.layer, x, y);
    this.butterflies.push(butterfly);
    this.updateCounter();
  }

  updateCounter() {
    if (this.counterEl) {
      this.counterEl.textContent = this.enabled ? this.butterflies.length : 0;
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    this.layer.style.opacity = this.enabled ? '1' : '0';
    this.updateCounter();
    return this.enabled;
  }

  bindEvents() {
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      this.mouse.active = true;
    });

    // Clicking empty background spawns a butterfly at the click coordinates
    document.addEventListener('click', (e) => {
      if (!this.enabled) return;
      if (e.target.closest('button, a, input, textarea, .glass-card')) return;
      this.addButterfly(e.clientX, e.clientY);
    });
  }

  animate() {
    if (this.enabled) {
      for (const butterfly of this.butterflies) {
        butterfly.update(this.mouse);
      }
    }
    requestAnimationFrame(this.animate);
  }
}

/**
 * Class 3: PortfolioUI
 * Encapsulates all interactive portfolio features (filters, theme toggle, modal, form).
 */
class PortfolioUI {
  constructor(butterflySystem) {
    this.butterflySystem = butterflySystem;
    this.initNavigation();
    this.initThemeAndSwarmControls();
    this.initNameEditor();
    this.initFilters('[data-skill-filter]', '.skill-card', 'data-category');
    this.initFilters('[data-project-filter]', '.project-card', 'data-project-category');
    this.initModal();
    this.initContactSection();
  }

  initNavigation() {
    const toggleBtn = document.getElementById('nav-toggle');
    const navLinks = document.getElementById('nav-links');

    toggleBtn?.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks?.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => navLinks.classList.remove('open'));
    });
  }

  initThemeAndSwarmControls() {
    const themeBtn = document.getElementById('toggle-theme');
    const themeLabel = document.getElementById('theme-label');
    const swarmBtn = document.getElementById('toggle-butterflies');
    const swarmStatus = document.getElementById('butterfly-status');

    themeBtn?.addEventListener('click', () => {
      const root = document.documentElement;
      const isLavender = root.getAttribute('data-theme') === 'lavender';
      root.setAttribute('data-theme', isLavender ? 'dark' : 'lavender');
      themeLabel.textContent = isLavender ? 'Midnight' : 'Lavender';
    });

    swarmBtn?.addEventListener('click', () => {
      const isOn = this.butterflySystem.toggle();
      swarmStatus.textContent = isOn ? 'On' : 'Off';
    });
  }

  initNameEditor() {
    const editBtn = document.getElementById('edit-name-btn');
    const nameEl = document.getElementById('student-name');

    editBtn?.addEventListener('click', () => {
      const current = nameEl.textContent.trim();
      const updated = prompt('Enter your name for the portfolio:', current);
      if (updated && updated.trim()) {
        nameEl.textContent = updated.trim();
      }
    });
  }

  initFilters(buttonSelector, cardSelector, cardAttr) {
    const buttons = document.querySelectorAll(buttonSelector);
    const cards = document.querySelectorAll(cardSelector);

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        const filterValue = btn.getAttribute(buttonSelector.slice(1, -1));
        cards.forEach((card) => {
          const category = card.getAttribute(cardAttr);
          const show = filterValue === 'all' || category === filterValue;
          card.classList.toggle('hidden', !show);
        });
      });
    });
  }

  initModal() {
    const modal = document.getElementById('oop-modal');
    const openBtn = document.getElementById('open-oop-modal');
    const closeBtn = document.getElementById('close-oop-modal');

    openBtn?.addEventListener('click', () => modal.classList.add('open'));
    closeBtn?.addEventListener('click', () => modal.classList.remove('open'));
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
  }

  initContactSection() {
    const copyBtn = document.getElementById('copy-email-btn');
    const emailText = document.getElementById('email-text');
    const form = document.getElementById('contact-form');
    const feedback = document.getElementById('form-feedback');

    copyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(emailText.textContent.trim());
        copyBtn.textContent = 'Copied!';
        setTimeout(() => (copyBtn.textContent = 'Copy'), 1800);
      } catch {
        copyBtn.textContent = 'Select & Copy';
      }
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('sender-name').value.trim();
      const email = document.getElementById('sender-email').value.trim();
      const message = document.getElementById('sender-message').value.trim();

      if (!name || !email.includes('@') || !message) {
        feedback.textContent = '⚠️ Please fill in all fields with a valid email address.';
        return;
      }

      feedback.textContent = `✨ Thank you, ${name}! Your message has been sent.`;
      form.reset();
    });
  }
}

// Initialize application once DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const butterflySystem = new ButterflySystem('butterfly-layer', 'butterfly-counter', 14);
  new PortfolioUI(butterflySystem);
});
