/**
 * IVÁN LÓPEZ MURILLO — PORTFOLIO CLIENT SCRIPT
 * Three.js Aurora Borealis Simulation & Interactive UI Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  initAurora();
  initNavigation();
  initProjectModal();
  initContactActions();
  initTurkuTime();
});

/* ===================================================================
   THREE.JS AURORA BOREALIS ENGINE
   Full-height immersive 3D waving ribbons with custom GLSL shaders
   =================================================================== */

let auroraRunning = true;

function initAurora() {
  const canvas = document.getElementById('aurora-canvas');
  if (!canvas || typeof THREE === 'undefined') {
    console.warn('Three.js not loaded or canvas not found.');
    return;
  }

  // Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 0, 55);

  // WebGL Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

  // Ambient Starfield spanning full screen
  const starCount = 750;
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = new Float32Array(starCount * 3);
  const starScales = new Float32Array(starCount);

  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (Math.random() - 0.5) * 400;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 220;
    starPositions[i * 3 + 2] = -40 - Math.random() * 220;
    starScales[i] = Math.random() * 1.6 + 0.6;
  }

  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('scale', new THREE.BufferAttribute(starScales, 1));

  const starMaterial = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 1.3,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending
  });

  const starField = new THREE.Points(starGeometry, starMaterial);
  scene.add(starField);

  // Aurora Shaders
  const vertexShader = `
    uniform float uTime;
    uniform float uSpeed;
    uniform float uWaveFreq;
    uniform float uWaveAmp;
    varying vec2 vUv;
    varying vec3 vPos;

    void main() {
      vUv = uv;
      vec3 pos = position;

      // Compound organic undulation
      float w1 = sin(pos.x * uWaveFreq + uTime * uSpeed) * uWaveAmp;
      float w2 = cos(pos.x * (uWaveFreq * 1.7) - uTime * (uSpeed * 0.7)) * (uWaveAmp * 0.55);
      float w3 = sin((pos.x + pos.y) * 0.025 + uTime * (uSpeed * 0.45)) * (uWaveAmp * 0.6);

      pos.z += w1 + w2 + w3;
      pos.y += sin(pos.x * 0.02 + uTime * 0.22) * 4.0;

      vPos = pos;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform vec3 uColorBottom;
    uniform vec3 uColorMid;
    uniform vec3 uColorTop;
    uniform float uIntensity;
    varying vec2 vUv;
    varying vec3 vPos;

    // Pseudo-random noise
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }

    void main() {
      // Shimmer rays across height
      float n = noise(vec2(vUv.x * 22.0 + uTime * 0.1, vUv.y * 3.0));
      float striation = pow(n, 1.3);

      // Color mixing gradient
      vec3 col = mix(uColorBottom, uColorMid, smoothstep(0.0, 0.5, vUv.y));
      col = mix(col, uColorTop, smoothstep(0.45, 0.95, vUv.y));

      // Vertical attenuation spanning full height
      float verticalEnvelope = sin(vUv.y * 3.14159265);
      float bottomFade = smoothstep(0.0, 0.08, vUv.y);
      float topFade = 1.0 - smoothstep(0.85, 1.0, vUv.y);
      float sideFade = sin(vUv.x * 3.14159265);

      float alpha = verticalEnvelope * bottomFade * topFade * sideFade * (0.4 + 0.6 * striation) * uIntensity;

      gl_FragColor = vec4(col, alpha);
    }
  `;

  // Cascading Aurora Curtains sized to cover full viewport height & depth
  const auroraLayers = [
    {
      width: 200,
      height: 95,
      z: -20,
      y: 2,
      rotationY: 0.08,
      speed: 0.32,
      waveFreq: 0.032,
      waveAmp: 8.5,
      intensity: 0.85,
      bottom: new THREE.Color(0x00f5a0), // Emerald Green
      mid: new THREE.Color(0x00d9f5),    // Teal
      top: new THREE.Color(0xa855f7)     // Violet
    },
    {
      width: 220,
      height: 105,
      z: -45,
      y: 6,
      rotationY: -0.12,
      speed: 0.26,
      waveFreq: 0.024,
      waveAmp: 10.0,
      intensity: 0.75,
      bottom: new THREE.Color(0x05f0c4), // Turquoise
      mid: new THREE.Color(0x3b82f6),    // Ethereal Blue
      top: new THREE.Color(0x9333ea)     // Royal Purple
    },
    {
      width: 250,
      height: 115,
      z: -75,
      y: 8,
      rotationY: 0.06,
      speed: 0.2,
      waveFreq: 0.018,
      waveAmp: 12.0,
      intensity: 0.65,
      bottom: new THREE.Color(0x10b981), // Mint
      mid: new THREE.Color(0x06b6d4),    // Cyan
      top: new THREE.Color(0xc084fc)     // Lavender
    }
  ];

  const auroraMeshes = [];

  auroraLayers.forEach(cfg => {
    const geom = new THREE.PlaneGeometry(cfg.width, cfg.height, 120, 36);
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: cfg.speed },
        uWaveFreq: { value: cfg.waveFreq },
        uWaveAmp: { value: cfg.waveAmp },
        uIntensity: { value: cfg.intensity },
        uColorBottom: { value: cfg.bottom },
        uColorMid: { value: cfg.mid },
        uColorTop: { value: cfg.top }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(0, cfg.y, cfg.z);
    mesh.rotation.y = cfg.rotationY;
    scene.add(mesh);
    auroraMeshes.push(mesh);
  });

  // Mouse Parallax & Scroll Coupling
  let mouseX = 0;
  let mouseY = 0;
  let targetCamX = 0;
  let targetCamY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  let scrollY = window.scrollY;
  window.addEventListener('scroll', () => {
    scrollY = window.scrollY;
  }, { passive: true });

  // Render Loop
  const clock = new THREE.Clock();

  function animate() {
    if (!auroraRunning) return;
    requestAnimationFrame(animate);

    const elapsed = clock.getElapsedTime();

    // Update Aurora uniforms
    auroraMeshes.forEach(mesh => {
      mesh.material.uniforms.uTime.value = elapsed;
    });

    // Subtle star twinkling
    starMaterial.opacity = 0.55 + Math.sin(elapsed * 1.5) * 0.15;

    // Smooth camera motion across full page scroll
    const scrollFactor = Math.min(scrollY / 1400, 1.8);
    targetCamX = mouseX * 4;
    targetCamY = -mouseY * 2.5 - scrollFactor * 3.5;

    camera.position.x += (targetCamX - camera.position.x) * 0.04;
    camera.position.y += (targetCamY - camera.position.y) * 0.04;
    camera.lookAt(0, -scrollFactor * 1.5, -35);

    renderer.render(scene, camera);
  }

  animate();

  // Resize Handler
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Tab Visibility optimization
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      auroraRunning = false;
    } else {
      auroraRunning = true;
      clock.start();
      animate();
    }
  });

  // Toggle button in UI
  const toggleBtn = document.getElementById('aurora-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      auroraRunning = !auroraRunning;
      if (auroraRunning) {
        canvas.style.display = 'block';
        clock.start();
        animate();
        toggleBtn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M4.93 19.07l14.14-14.14"/></svg>
          Aurora: On
        `;
      } else {
        canvas.style.display = 'none';
        toggleBtn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
          Aurora: Off
        `;
      }
    });
  }
}

/* ===================================================================
   NAVIGATION & SCROLLSPY
   =================================================================== */

function initNavigation() {
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  const navItems = document.querySelectorAll('.nav-link');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      const isOpen = navLinks.classList.contains('open');
      menuToggle.setAttribute('aria-expanded', isOpen);
    });

    // Close menu when clicking link
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        navLinks.classList.remove('open');
      });
    });
  }

  // Scrollspy
  const sections = document.querySelectorAll('section[id]');
  window.addEventListener('scroll', () => {
    const scrollPos = window.scrollY + 120;
    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');
      if (scrollPos >= top && scrollPos < top + height) {
        navItems.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
          }
        });
      }
    });
  }, { passive: true });
}

/* ===================================================================
   INTERACTIVE PROJECT DETAILS MODAL
   =================================================================== */

const projectDetailsData = {
  'iot-pet': {
    title: 'Intelligent Virtual IoT Pet & Plant Monitoring Gadget',
    subtitle: 'Final Degree Project | Universidad de Guadalajara',
    description: `Plant Monitoring, Entertainment, and Local Surveillance Gadget Integrated into a Virtual Pet. An embedded companion system designed to merge environmental monitoring with interactive companion feedback. Built with an ESP32 microcontroller, capacitive soil moisture detection, ambient illumination sensors, and wireless telemetry to safeguard plant health while providing interactive entertainment.`,
    sections: [
      {
        heading: 'Key Capabilities & Technical Design',
        bullets: [
          'Engineered custom firmware in C/C++ leveraging FreeRTOS tasks to concurrently handle analog sensor readings, wireless communication, and OLED display rendering without frame latency.',
          'Integrated soil capacitance probes, ambient light, and temperature/humidity sensors to continuously track plant environmental conditions.',
          'Implemented local surveillance telemetry and lightweight MQTT messaging to communicate plant wellness data to external dashboards.',
          'Designed an emotive virtual pet avatar reflecting plant health states via an SPI OLED display and acoustic status cues.'
        ]
      },
      {
        heading: 'Technologies Used',
        bullets: ['C/C++', 'ESP32', 'FreeRTOS', 'MQTT', 'OLED Displays', 'Embedded Sensors', 'Hardware-Software Integration']
      }
    ]
  },
  'esp32-retro': {
    title: 'Retro Videogames with ESP32 Console & Engine',
    subtitle: 'Workshop Instructor Project | LUDICON 2024 Conference',
    description: `Delivered a hands-on workshop at a video games congress focused on developing interactive games using the ESP32 microcontroller. The session introduced participants to embedded systems, basic electronics, and real-time programming concepts applied to game development.`,
    sections: [
      {
        heading: 'Workshop Scope & Engineering Highlights',
        bullets: [
          'Developed a lightweight 2D sprite rendering engine with frame-buffer double buffering over high-speed SPI TFT displays.',
          'Implemented hardware timer interrupts generating 8-bit pulse-width-modulated (PWM) chiptune audio waveforms.',
          'Constructed responsive multi-button GPIO interrupt handling with hardware debouncing.',
          'Demonstrated the ability to bridge software development with hardware-based interactive systems through hands-on technical instruction.'
        ]
      },
      {
        heading: 'Technologies Used',
        bullets: ['Embedded C/C++', 'ESP32 Microcontrollers', 'SPI Bus Protocol', 'PWM Audio Synthesis', 'Interrupt Handlers', 'Technical Instruction']
      }
    ]
  },
  'startup-uam': {
    title: 'StartupUAM2 Entrepreneurship & Innovation Project',
    subtitle: 'Universidad Autónoma de Madrid | Madrid, Spain',
    description: `Participated in a university hackathon focused on entrepreneurship and startup development, collaborating with students from diverse academic and professional backgrounds.`,
    sections: [
      {
        heading: 'Highlights & Interdisciplinary Collaboration',
        bullets: [
          'Participated in the end-to-end startup creation process in Spain: idea validation, interdisciplinary team formation, and rapid MVP design.',
          'Developed solution architecture and delivered final project pitch to an evaluation panel.',
          'Strengthened interdisciplinary teamwork, rapid prototyping, and innovation skills in an international setting.'
        ]
      },
      {
        heading: 'Technologies & Focus Areas',
        bullets: ['System Design', 'Rapid Prototyping', 'Interdisciplinary Teamwork', 'Product Pitching']
      }
    ]
  }
};

function initProjectModal() {
  const modalBackdrop = document.getElementById('project-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalContent = document.getElementById('modal-dynamic-content');

  if (!modalBackdrop || !modalCloseBtn || !modalContent) return;

  function closeModal() {
    modalBackdrop.classList.remove('active');
    document.body.style.overflow = '';
  }

  modalCloseBtn.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop.classList.contains('active')) {
      closeModal();
    }
  });

  // Bind all "View Details" buttons
  const detailButtons = document.querySelectorAll('[data-project-id]');
  detailButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const projId = btn.dataset.projectId;
      const data = projectDetailsData[projId];
      if (!data) return;

      let sectionsHtml = '';
      data.sections.forEach(sec => {
        sectionsHtml += `<h4 class="modal-section-title">${sec.heading}</h4><ul class="modal-bullets">`;
        sec.bullets.forEach(b => {
          sectionsHtml += `<li>${b}</li>`;
        });
        sectionsHtml += `</ul>`;
      });

      modalContent.innerHTML = `
        <h3 class="modal-title">${data.title}</h3>
        <p class="modal-subtitle">${data.subtitle}</p>
        <p class="modal-body">${data.description}</p>
        ${sectionsHtml}
      `;

      modalBackdrop.classList.add('active');
      document.body.style.overflow = 'hidden';
    });
  });
}

/* ===================================================================
   CONTACT ACTIONS & TOAST NOTIFICATION
   =================================================================== */

function initContactActions() {
  const toast = document.getElementById('toast-notice');

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  const copyButtons = document.querySelectorAll('.copy-email-btn');
  copyButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const email = btn.dataset.email || 'Ivan.LopezMurillo@abo.fi';
      navigator.clipboard.writeText(email).then(() => {
        showToast(`Copied ${email} to clipboard!`);
      }).catch(() => {
        showToast('Email: ' + email);
      });
    });
  });
}

/* ===================================================================
   TURKU, FINLAND REAL-TIME CLOCK
   =================================================================== */

function initTurkuTime() {
  const clockEl = document.getElementById('turku-clock');
  if (!clockEl) return;

  function updateClock() {
    try {
      const now = new Date();
      const options = {
        timeZone: 'Europe/Helsinki',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      };
      const formatter = new Intl.DateTimeFormat('en-GB', options);
      clockEl.textContent = `${formatter.format(now)} (UTC+2)`;
    } catch (e) {
      clockEl.textContent = 'Turku, Finland';
    }
  }

  updateClock();
  setInterval(updateClock, 1000);
}
