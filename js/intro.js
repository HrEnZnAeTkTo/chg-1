'use strict';

const Intro = {
  scene: null,
  camera: null,
  renderer: null,
  bottle: null,
  animFrameId: null,
  skipped: false,

  init() {
    if (sessionStorage.getItem('intro_seen')) {
      Intro.remove();
      if (Intro._onRsvpAccept) {
        Intro._onRsvpAccept();
        Intro._onRsvpAccept = null;
      }
      return;
    }

    const screen = document.getElementById('intro-screen');
    if (screen) screen.style.display = 'flex';

    Intro._createParticles();
    Intro._initThreeJS();
    Intro._startSequence();

    document.getElementById('intro-skip').addEventListener('click', () => Intro.skip());
    document.getElementById('intro-screen').addEventListener('click', (e) => {
      if (e.target.id === 'intro-screen' || e.target.id === 'bottle-canvas') {
        Intro.skip();
      }
    });
  },

  _createParticles() {
    const container = document.getElementById('intro-screen');
    for (let i = 0; i < 20; i++) {
      const p = document.createElement('div');
      p.className = 'intro-particle';
      p.style.left = Math.random() * 100 + '%';
      p.style.bottom = -(Math.random() * 80) + 'px';
      p.style.setProperty('--drift', (Math.random() * 40 - 20) + 'px');
      p.style.animationDuration = (10 + Math.random() * 12) + 's';
      p.style.animationDelay = (Math.random() * 8) + 's';
      p.style.width = (1 + Math.random() * 1.5) + 'px';
      p.style.height = p.style.width;
      container.appendChild(p);
    }
  },

  _initThreeJS() {
    const canvas = document.getElementById('bottle-canvas');
    const w = window.innerWidth;
    const h = window.innerHeight;

    Intro.scene = new THREE.Scene();

    Intro.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    Intro.camera.position.set(0, 0, 5.5);
    Intro.camera.lookAt(0, 0, 0);

    Intro.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    Intro.renderer.setSize(w, h);
    Intro.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    Intro.renderer.setClearColor(0x000000, 0);

    // Bottle profile — classic alcohol bottle shape
    const points = [];
    points.push(new THREE.Vector2(0,    -1.8));
    points.push(new THREE.Vector2(0.55, -1.8));
    points.push(new THREE.Vector2(0.6,  -1.7));
    points.push(new THREE.Vector2(0.6,  -1.6));
    points.push(new THREE.Vector2(0.58, -1.4));
    points.push(new THREE.Vector2(0.55, -0.4));
    points.push(new THREE.Vector2(0.52,  0.0));
    points.push(new THREE.Vector2(0.48,  0.3));
    points.push(new THREE.Vector2(0.38,  0.5));
    points.push(new THREE.Vector2(0.25,  0.7));
    points.push(new THREE.Vector2(0.18,  0.9));
    points.push(new THREE.Vector2(0.16,  1.2));
    points.push(new THREE.Vector2(0.15,  1.5));
    points.push(new THREE.Vector2(0.18,  1.55));
    points.push(new THREE.Vector2(0.2,   1.6));
    points.push(new THREE.Vector2(0.18,  1.65));
    points.push(new THREE.Vector2(0.15,  1.68));
    points.push(new THREE.Vector2(0,     1.68));

    const segments = 10;
    const latheGeo = new THREE.LatheGeometry(points, segments);

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xcccccc,
      wireframe: true,
      transparent: true,
      opacity: 0.5,
    });

    const fillMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.015,
      side: THREE.DoubleSide,
    });

    // Orbit group — rotates around world Y (vertical axis)
    const orbit = new THREE.Group();

    // Tilt group — tilts the bottle so it leans
    const tilt = new THREE.Group();
    tilt.rotation.x = 0.35;   // lean forward
    tilt.rotation.z = 0.2;    // lean sideways

    // Bottle mesh group
    Intro.bottle = new THREE.Group();
    Intro.bottle.add(new THREE.Mesh(latheGeo, wireMat));
    Intro.bottle.add(new THREE.Mesh(latheGeo, fillMat));

    const edgesGeo = new THREE.EdgesGeometry(latheGeo, 12);
    const edgesMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.15 });
    Intro.bottle.add(new THREE.LineSegments(edgesGeo, edgesMat));

    // Hierarchy: orbit -> tilt -> bottle
    // orbit rotates Y = bottle sweeps around vertical axis while leaning
    tilt.add(Intro.bottle);
    orbit.add(tilt);
    Intro.scene.add(orbit);
    Intro._orbit = orbit;

    window.addEventListener('resize', Intro._onResize);
    Intro._animate();
  },

  _onResize() {
    if (!Intro.renderer) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    Intro.camera.aspect = w / h;
    Intro.camera.updateProjectionMatrix();
    Intro.renderer.setSize(w, h);
  },

  _animate() {
    if (!Intro.renderer) return;
    Intro.animFrameId = requestAnimationFrame(Intro._animate);

    const t = performance.now() * 0.001;

    if (Intro._orbit) {
      // Precession: orbit group spins around world Y axis
      Intro._orbit.rotation.y = t * 0.4;
      // Gentle vertical float on the bottle itself
      Intro.bottle.position.y = Math.sin(t * 0.3) * 0.06;
    }

    Intro.renderer.render(Intro.scene, Intro.camera);
  },

  /* ── Slower animation sequence ── */
  _startSequence() {
    // Phase 1: Bottle spins for 4.5s
    setTimeout(() => {
      if (Intro.skipped) return;
      document.getElementById('bottle-canvas').classList.add('fade-out');
      const glow = document.getElementById('bottle-glow');
      glow.style.opacity = '0';
      glow.style.transition = 'opacity 1.8s';
    }, 4500);

    // Phase 2: Reveal container fades in
    setTimeout(() => {
      if (Intro.skipped) return;
      document.getElementById('intro-reveal').classList.add('visible');
    }, 5500);

    // Phase 3: Photo fades in slowly
    setTimeout(() => {
      if (Intro.skipped) return;
      document.getElementById('intro-photo').classList.add('visible');
    }, 6000);

    // Phase 4: Text flickers in (oldschool CRT style)
    setTimeout(() => {
      if (Intro.skipped) return;
      document.getElementById('intro-text').classList.add('reveal');
    }, 7500);

    // Phase 5: Auto-dismiss
    setTimeout(() => {
      if (Intro.skipped) return;
      Intro.dismiss();
    }, 13000);
  },

  skip() {
    if (Intro.skipped) return;
    Intro.dismiss();
  },

  dismiss() {
    if (Intro.skipped) return;
    Intro.skipped = true;
    sessionStorage.setItem('intro_seen', '1');

    const screen = document.getElementById('intro-screen');
    screen.classList.add('fade-out');

    setTimeout(() => {
      Intro._cleanup();
      screen.remove();
      // If RSVP callback exists, use it; otherwise show login
      if (Intro._onRsvpAccept) {
        Intro._onRsvpAccept();
        Intro._onRsvpAccept = null;
      } else {
        document.getElementById('login-screen').classList.add('ready');
      }
    }, 1200);
  },

  _cleanup() {
    if (Intro.animFrameId) cancelAnimationFrame(Intro.animFrameId);
    if (Intro.renderer) {
      Intro.renderer.dispose();
      Intro.renderer = null;
    }
    if (Intro.scene) {
      Intro.scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
      Intro.scene = null;
    }
    Intro.bottle = null;
    Intro._orbit = null;
    Intro.camera = null;
    window.removeEventListener('resize', Intro._onResize);
  },

  remove() {
    const el = document.getElementById('intro-screen');
    if (el) el.remove();
  }
};

// Don't auto-init — Auth flow controls when intro plays
