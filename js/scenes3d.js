/* InventraWorks 3D CAD & Engineering Systems Engine (Three.js r128) */
(function () {
  'use strict';

  function createStudioEnvironment(renderer) {
    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b1018);

    var panelGeo = new THREE.PlaneGeometry(14, 14);
    var warmMat = new THREE.MeshBasicMaterial({ color: 0xffb380, side: THREE.DoubleSide });
    var coolMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide });
    var softMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, side: THREE.DoubleSide });

    var topPanel = new THREE.Mesh(panelGeo, softMat);
    topPanel.position.set(0, 10, 0);
    topPanel.rotation.x = Math.PI / 2;
    envScene.add(topPanel);

    var warmPanel = new THREE.Mesh(panelGeo, warmMat);
    warmPanel.position.set(10, 3, 6);
    warmPanel.lookAt(0, 0, 0);
    envScene.add(warmPanel);

    var coolPanel = new THREE.Mesh(panelGeo, coolMat);
    coolPanel.position.set(-10, 4, -5);
    coolPanel.lookAt(0, 0, 0);
    envScene.add(coolPanel);

    var rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  function makeMaterials() {
    return {
      darkChassis: new THREE.MeshStandardMaterial({
        color: 0x1a2230,
        metalness: 0.78,
        roughness: 0.32
      }),
      brushedSteel: new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.88,
        roughness: 0.24
      }),
      anodizedSlate: new THREE.MeshStandardMaterial({
        color: 0x263142,
        metalness: 0.65,
        roughness: 0.38
      }),
      copper: new THREE.MeshStandardMaterial({
        color: 0xe07a38,
        metalness: 0.86,
        roughness: 0.22
      }),
      cyanGlow: new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.35,
        metalness: 0.2,
        roughness: 0.2
      }),
      emeraldGlow: new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 1.2,
        metalness: 0.2,
        roughness: 0.2
      }),
      amberGlow: new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 1.1,
        metalness: 0.3,
        roughness: 0.25
      }),
      polyGlass: new THREE.MeshPhysicalMaterial({
        color: 0xcbe7ff,
        metalness: 0.05,
        roughness: 0.08,
        transmission: 0.55,
        transparent: true,
        opacity: 0.36,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08
      }),
      matteRubber: new THREE.MeshStandardMaterial({
        color: 0x0f141c,
        metalness: 0.1,
        roughness: 0.82
      })
    };
  }

  function addStudioLights(scene) {
    var hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.75);
    scene.add(hemi);

    var key = new THREE.DirectionalLight(0xfff1e6, 1.55);
    key.position.set(6, 9, 7);
    scene.add(key);

    var rim = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rim.position.set(-7, 5, -6);
    scene.add(rim);

    var fill = new THREE.PointLight(0xe07a38, 0.9, 18);
    fill.position.set(3, -2, 5);
    scene.add(fill);
  }

  /* =========================================================
   * HERO 3D VIEWPORT: InventraWorks Orchestration Core Assembly
   * ========================================================= */
  function initHeroViewport() {
    var container = document.getElementById('hero-3d-viewport');
    if (!container || typeof THREE === 'undefined') return null;

    var scene = new THREE.Scene();
    var envMap = null;

    var width = container.clientWidth || 620;
    var height = container.clientHeight || 460;

    var camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(4.8, 3.6, 5.4);

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    envMap = createStudioEnvironment(renderer);
    scene.environment = envMap;
    addStudioLights(scene);

    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.2;
    controls.maxDistance = 11.5;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.85;
    controls.target.set(0, 0.3, 0);

    var mats = makeMaterials();
    var rootGroup = new THREE.Group();
    rootGroup.name = 'InventraWorks_Orchestration_Core';
    scene.add(rootGroup);

    // Subtle CAD floor reference grid
    var grid = new THREE.GridHelper(10, 20, 0x38bdf8, 0x1e293b);
    grid.position.y = -1.45;
    grid.material.transparent = true;
    grid.material.opacity = 0.25;
    scene.add(grid);

    // Track explodable layers: { group, basePos, explodeVec, key }
    var layers = [];
    var subsystemMeta = {
      all: {
        tag: 'Assembly IW-CORE-09',
        title: 'Full Orchestration Core',
        desc: 'Drag to orbit, scroll to zoom, or scrub Exploded View to inspect the four engineered subsystems.'
      },
      chassis: {
        tag: 'Layer 01 // Thermal Chassis',
        title: 'CNC Aluminum Base & DIN Flanges',
        desc: 'Hard-anodized mounting plinth with vibration isolation pads, dual ground lugs, and 12-bolt structural perimeter.'
      },
      backplane: {
        tag: 'Layer 02 // Optical & Copper Bus',
        title: 'High-Throughput Event Backplane',
        desc: 'Dual-bus copper power rail and optical fiber ring routing SAP, Dynamics, Oracle, and PLC telemetry at sub-10ms latency.'
      },
      compute: {
        tag: 'Layer 03 // Compute & PLC Blades',
        title: '4x Hot-Swap Automation Blades',
        desc: 'Redundant execution blades with machined heat-sink fins, hardware watchdogs, and deterministic failover routing.'
      },
      rotor: {
        tag: 'Layer 04 // Telemetry Stator & Shroud',
        title: 'Zero-Trust Enclave Ring & Shroud',
        desc: 'Twin concentric actuator rings and optically clear polycarbonate guard housing cryptographic key validation.'
      }
    };

    // 1. Base Chassis Layer
    var chassisGroup = new THREE.Group();
    chassisGroup.name = 'Chassis_Base';
    var basePlate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 2.8), mats.darkChassis);
    basePlate.position.y = -0.95;
    chassisGroup.add(basePlate);

    var bevelTrim = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.08, 2.92), mats.anodizedSlate);
    bevelTrim.position.y = -1.08;
    chassisGroup.add(bevelTrim);

    // Corner mounting flanges & hex bolts
    var boltGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.14, 6);
    var flangeGeo = new THREE.BoxGeometry(0.42, 0.12, 0.42);
    [[-1.65, -1.35], [1.65, -1.35], [-1.65, 1.35], [1.65, 1.35]].forEach(function (pt) {
      var flange = new THREE.Mesh(flangeGeo, mats.brushedSteel);
      flange.position.set(pt[0], -1.05, pt[1]);
      chassisGroup.add(flange);
      var bolt = new THREE.Mesh(boltGeo, mats.copper);
      bolt.position.set(pt[0], -0.96, pt[1]);
      chassisGroup.add(bolt);
    });

    // Side cooling louver rails
    for (var s = -1; s <= 1; s += 2) {
      var sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 2.5), mats.anodizedSlate);
      sideRail.position.set(s * 1.68, -0.62, 0);
      chassisGroup.add(sideRail);
    }
    rootGroup.add(chassisGroup);
    layers.push({ group: chassisGroup, base: new THREE.Vector3(0, 0, 0), offset: new THREE.Vector3(0, -0.85, 0), key: 'chassis' });

    // 2. Optical & Copper Backplane Layer
    var backplaneGroup = new THREE.Group();
    backplaneGroup.name = 'Optical_Copper_Backplane';
    var pcbDeck = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.12, 2.35), mats.anodizedSlate);
    pcbDeck.position.y = -0.66;
    backplaneGroup.add(pcbDeck);

    // Copper bus bars
    for (var b = -0.75; b <= 0.75; b += 0.5) {
      var bus = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.06, 0.11), mats.copper);
      bus.position.set(0, -0.57, b);
      backplaneGroup.add(bus);
    }

    // Optical torus ring + animated packet spheres
    var opticRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.032, 14, 64), mats.cyanGlow);
    opticRing.rotation.x = Math.PI / 2;
    opticRing.position.y = -0.52;
    backplaneGroup.add(opticRing);

    var heroPackets = [];
    var pktGeo = new THREE.SphereGeometry(0.065, 14, 14);
    for (var p = 0; p < 6; p++) {
      var pkt = new THREE.Mesh(pktGeo, p % 2 === 0 ? mats.cyanGlow : mats.amberGlow);
      pkt.userData = { angle: (p / 6) * Math.PI * 2, radius: 1.18, y: -0.52 };
      backplaneGroup.add(pkt);
      heroPackets.push(pkt);
    }
    rootGroup.add(backplaneGroup);
    layers.push({ group: backplaneGroup, base: new THREE.Vector3(0, 0, 0), offset: new THREE.Vector3(0, -0.2, 0), key: 'backplane' });

    // 3. Modular Compute & PLC Blades Layer
    var computeGroup = new THREE.Group();
    computeGroup.name = 'Compute_PLC_Blades';
    var bladeOffsets = [-0.96, -0.32, 0.32, 0.96];
    bladeOffsets.forEach(function (xPos, idx) {
      var blade = new THREE.Group();
      blade.position.set(xPos, 0.15, 0);

      var body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 1.75), mats.darkChassis);
      blade.add(body);

      var spine = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 1.82), mats.brushedSteel);
      spine.position.y = 0.56;
      blade.add(spine);

      // Heat sink fins on top
      for (var f = -0.7; f <= 0.7; f += 0.2) {
        var fin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.045), mats.brushedSteel);
        fin.position.set(0, 0.7, f);
        blade.add(fin);
      }

      // Front status LED bar & copper latch
      var ledMat = idx === 1 ? mats.amberGlow : mats.cyanGlow;
      var led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), ledMat);
      led.position.set(0, 0.32, 0.9);
      blade.add(led);

      var latch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.09), mats.copper);
      latch.position.set(0, -0.28, 0.9);
      blade.add(latch);

      computeGroup.add(blade);
    });
    rootGroup.add(computeGroup);
    layers.push({ group: computeGroup, base: new THREE.Vector3(0, 0, 0), offset: new THREE.Vector3(0, 0.55, 0), key: 'compute' });

    // 4. Rotary Telemetry Stator & Polycarbonate Shroud
    var rotorGroup = new THREE.Group();
    rotorGroup.name = 'Telemetry_Stator_Shroud';

    var statorOuter = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 16, 56), mats.brushedSteel);
    statorOuter.rotation.x = Math.PI / 2;
    statorOuter.position.y = 1.18;
    rotorGroup.add(statorOuter);

    var statorInner = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 14, 48), mats.copper);
    statorInner.rotation.x = Math.PI / 2;
    statorInner.position.y = 1.18;
    rotorGroup.add(statorInner);

    // 8 radial sensor teeth on outer stator
    for (var t = 0; t < 8; t++) {
      var a = (t / 8) * Math.PI * 2;
      var tooth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.2), mats.anodizedSlate);
      tooth.position.set(Math.cos(a) * 0.95, 1.18, Math.sin(a) * 0.95);
      tooth.rotation.y = -a;
      rotorGroup.add(tooth);
    }

    // Core glowing node
    var coreNode = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), mats.cyanGlow);
    coreNode.position.y = 1.18;
    rotorGroup.add(coreNode);

    // Clear protective shroud dome
    var shroud = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 1.55, 32, 1, true), mats.polyGlass);
    shroud.position.y = 0.25;
    rotorGroup.add(shroud);

    var topCapRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.04, 12, 48), mats.brushedSteel);
    topCapRing.rotation.x = Math.PI / 2;
    topCapRing.position.y = 1.02;
    rotorGroup.add(topCapRing);

    rootGroup.add(rotorGroup);
    layers.push({ group: rotorGroup, base: new THREE.Vector3(0, 0, 0), offset: new THREE.Vector3(0, 1.35, 0), key: 'rotor' });

    // State
    var explodeFactor = 0;
    var targetExplode = 0;
    var activeSubsystem = 'all';
    var wireframeOn = false;

    function applyWireframe(flag) {
      wireframeOn = flag;
      rootGroup.traverse(function (obj) {
        if (obj.isMesh && obj.material && obj.material !== mats.polyGlass) {
          obj.material.wireframe = flag;
        }
      });
    }

    function selectSubsystem(key) {
      activeSubsystem = key;
      var meta = subsystemMeta[key] || subsystemMeta.all;
      var tagEl = document.getElementById('cad-ins-tag');
      var titleEl = document.getElementById('cad-ins-title');
      var descEl = document.getElementById('cad-ins-desc');
      if (tagEl) tagEl.textContent = meta.tag;
      if (titleEl) titleEl.textContent = meta.title;
      if (descEl) descEl.textContent = meta.desc;

      // Subtle opacity emphasis
      layers.forEach(function (layer) {
        var dim = key !== 'all' && layer.key !== key;
        layer.group.traverse(function (obj) {
          if (obj.isMesh && obj.material && obj.material !== mats.polyGlass) {
            obj.material.transparent = dim;
            obj.material.opacity = dim ? 0.28 : 1.0;
          }
        });
      });

      if (key !== 'all' && targetExplode < 0.45) {
        targetExplode = 0.55;
        var slider = document.getElementById('explode-slider');
        var valLabel = document.getElementById('explode-val');
        if (slider) slider.value = '55';
        if (valLabel) valLabel.textContent = '55%';
      }
    }

    // Wire UI controls
    var explodeSlider = document.getElementById('explode-slider');
    var explodeVal = document.getElementById('explode-val');
    if (explodeSlider) {
      explodeSlider.addEventListener('input', function (e) {
        var v = Number(e.target.value) || 0;
        targetExplode = v / 100;
        if (explodeVal) explodeVal.textContent = v + '%';
      });
    }

    var wireBtn = document.getElementById('toggle-wireframe');
    if (wireBtn) {
      wireBtn.addEventListener('click', function () {
        applyWireframe(!wireframeOn);
        wireBtn.classList.toggle('active', wireframeOn);
      });
    }

    var orbitBtn = document.getElementById('toggle-orbit');
    if (orbitBtn) {
      orbitBtn.addEventListener('click', function () {
        controls.autoRotate = !controls.autoRotate;
        orbitBtn.classList.toggle('active', controls.autoRotate);
        orbitBtn.textContent = controls.autoRotate ? 'Auto-Orbit: On' : 'Auto-Orbit: Off';
      });
    }

    var resetBtn = document.getElementById('reset-camera');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        camera.position.set(4.8, 3.6, 5.4);
        controls.target.set(0, 0.3, 0);
        targetExplode = 0;
        if (explodeSlider) explodeSlider.value = '0';
        if (explodeVal) explodeVal.textContent = '0%';
        selectSubsystem('all');
        document.querySelectorAll('[data-subsystem]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-subsystem') === 'all');
        });
      });
    }

    document.querySelectorAll('[data-subsystem]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-subsystem');
        document.querySelectorAll('[data-subsystem]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        selectSubsystem(k);
      });
    });

    var exportBtn = document.getElementById('export-glb');
    if (exportBtn && typeof THREE.GLTFExporter === 'function') {
      exportBtn.addEventListener('click', function () {
        var exporter = new THREE.GLTFExporter();
        exporter.parse(
          rootGroup,
          function (result) {
            var blob = new Blob([result], { type: 'model/gltf-binary' });
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = 'InventraWorks-Core-Assembly.glb';
            a.click();
            setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
          },
          { binary: true }
        );
      });
    }

    // Visibility-aware loop
    var heroVisible = true;
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
      }, { threshold: 0.05 });
      obs.observe(container);
    }

    var clock = new THREE.Clock();
    function tick() {
      requestAnimationFrame(tick);
      if (!heroVisible) return;

      var t = clock.getElapsedTime();
      explodeFactor += (targetExplode - explodeFactor) * 0.1;

      layers.forEach(function (layer) {
        layer.group.position.copy(layer.base).addScaledVector(layer.offset, explodeFactor);
      });

      // Animate telemetry packets & stator
      heroPackets.forEach(function (pkt, idx) {
        var ang = pkt.userData.angle + t * (1.25 + (idx % 2) * 0.35);
        pkt.position.set(
          Math.cos(ang) * pkt.userData.radius,
          pkt.userData.y,
          Math.sin(ang) * pkt.userData.radius
        );
      });
      statorOuter.rotation.z = t * 0.35;
      statorInner.rotation.z = -t * 0.55;
      coreNode.rotation.y = t * 0.9;
      coreNode.rotation.x = Math.sin(t * 0.7) * 0.25;

      controls.update();
      renderer.render(scene, camera);
    }
    tick();

    window.addEventListener('resize', function () {
      var w = container.clientWidth || 620;
      var h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });

    return { scene: scene, rootGroup: rootGroup };
  }

  /* =========================================================
   * INTERACTIVE 3D SYSTEMS GALLERY (4 Switchable Models)
   * ========================================================= */
  function initSystemsGallery() {
    var container = document.getElementById('systems-3d-viewport');
    if (!container || typeof THREE === 'undefined') return null;

    var scene = new THREE.Scene();
    var w = container.clientWidth || 760;
    var h = container.clientHeight || 440;

    var camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(5.2, 3.8, 5.8);

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    scene.environment = createStudioEnvironment(renderer);
    addStudioLights(scene);

    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.0;
    controls.maxDistance = 13.0;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.6;
    controls.target.set(0, 0.7, 0);

    var grid = new THREE.GridHelper(12, 24, 0x334155, 0x171f2c);
    grid.position.y = -0.02;
    scene.add(grid);

    var mats = makeMaterials();
    var models = {};
    var activeKey = 'robot';

    // 1. 6-Axis Industrial Robotic Arm + Conveyor Workpiece
    function buildRobotModel() {
      var group = new THREE.Group();
      var basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.3, 24), mats.darkChassis);
      basePlinth.position.y = 0.15;
      group.add(basePlinth);

      var turret = new THREE.Group();
      turret.position.y = 0.3;
      var turretDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.48, 24), mats.copper);
      turretDrum.position.y = 0.24;
      turret.add(turretDrum);

      var shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(0, 0.56, 0);
      var shoulderJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.68, 20), mats.brushedSteel);
      shoulderJoint.rotation.z = Math.PI / 2;
      shoulderPivot.add(shoulderJoint);

      var upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.65, 0.36), mats.anodizedSlate);
      upperArm.position.y = 0.85;
      shoulderPivot.add(upperArm);

      // Servo trim plates
      var armStrip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 0.12), mats.copper);
      armStrip.position.y = 0.85;
      shoulderPivot.add(armStrip);

      var elbowPivot = new THREE.Group();
      elbowPivot.position.set(0, 1.68, 0);
      var elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.52, 20), mats.brushedSteel);
      elbowJoint.rotation.z = Math.PI / 2;
      elbowPivot.add(elbowJoint);

      var foreArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 0.26), mats.darkChassis);
      foreArm.position.y = 0.68;
      elbowPivot.add(foreArm);

      var wristPivot = new THREE.Group();
      wristPivot.position.set(0, 1.36, 0);
      var wristHub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.22, 18), mats.copper);
      wristPivot.add(wristHub);

      var jawL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.12), mats.brushedSteel);
      jawL.position.set(-0.14, 0.24, 0);
      var jawR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.12), mats.brushedSteel);
      jawR.position.set(0.14, 0.24, 0);
      wristPivot.add(jawL, jawR);

      var gripperTip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), mats.cyanGlow);
      gripperTip.position.set(0, 0.22, 0);
      wristPivot.add(gripperTip);

      elbowPivot.add(wristPivot);
      shoulderPivot.add(elbowPivot);
      turret.add(shoulderPivot);
      group.add(turret);

      // Adjacent conveyor rail & crate
      var rail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 0.9), mats.darkChassis);
      rail.position.set(0.2, 0.1, 1.95);
      group.add(rail);

      var tote = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), mats.amberGlow);
      tote.position.set(0.2, 0.38, 1.95);
      group.add(tote);

      group.userData = {
        animate: function (t) {
          turret.rotation.y = Math.sin(t * 0.65) * 0.85;
          shoulderPivot.rotation.x = 0.35 + Math.sin(t * 0.9) * 0.28;
          elbowPivot.rotation.x = 0.72 + Math.cos(t * 0.9) * 0.32;
          wristPivot.rotation.y = t * 1.4;
          var pinch = 0.11 + (Math.sin(t * 2.2) * 0.5 + 0.5) * 0.06;
          jawL.position.x = -pinch;
          jawR.position.x = pinch;
          tote.position.x = Math.sin(t * 0.65) * 1.1;
        }
      };
      return group;
    }

    // 2. Smart Logistics Sortation & LiDAR Gantry
    function buildSortationModel() {
      var group = new THREE.Group();
      var bed = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 1.5), mats.darkChassis);
      bed.position.y = 0.45;
      group.add(bed);

      for (var r = -2.2; r <= 2.2; r += 0.4) {
        var roller = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.38, 12), mats.brushedSteel);
        roller.rotation.x = Math.PI / 2;
        roller.position.set(r, 0.6, 0);
        group.add(roller);
      }

      // Support legs
      [[-2.1, -0.58], [-2.1, 0.58], [2.1, -0.58], [2.1, 0.58]].forEach(function (pt) {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.14), mats.anodizedSlate);
        leg.position.set(pt[0], 0.22, pt[1]);
        group.add(leg);
      });

      // Overhead LiDAR Gantry Arch
      var postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.75, 0.18), mats.anodizedSlate);
      postL.position.set(0, 1.25, -0.82);
      var postR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.75, 0.18), mats.anodizedSlate);
      postR.position.set(0, 1.25, 0.82);
      var crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 1.88), mats.copper);
      crossBeam.position.set(0, 2.1, 0);
      group.add(postL, postR, crossBeam);

      var scannerPod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.5), mats.darkChassis);
      scannerPod.position.set(0, 1.94, 0);
      group.add(scannerPod);

      var laserMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide
      });
      var laserPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.25), laserMat);
      laserPlane.rotation.y = Math.PI / 2;
      laserPlane.position.set(0, 1.28, 0);
      group.add(laserPlane);

      // Moving RFID parcels
      var parcels = [];
      for (var i = 0; i < 3; i++) {
        var box = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.36, 0.55),
          i === 1 ? mats.copper : mats.anodizedSlate
        );
        var tag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), mats.emeraldGlow);
        tag.position.y = 0.2;
        box.add(tag);
        box.userData = { phase: i / 3 };
        group.add(box);
        parcels.push(box);
      }

      group.userData = {
        animate: function (t) {
          parcels.forEach(function (box) {
            var u = ((t * 0.22 + box.userData.phase) % 1);
            box.position.set(-2.3 + u * 4.6, 0.84, 0);
            var nearScan = Math.abs(box.position.x) < 0.35;
            box.children[0].material = nearScan ? mats.cyanGlow : mats.emeraldGlow;
          });
          laserPlane.material.opacity = 0.2 + Math.sin(t * 6) * 0.08;
        }
      };
      return group;
    }

    // 3. Enterprise ERP / API Integration Fabric
    function buildFabricModel() {
      var group = new THREE.Group();

      // Central Orchestrator Tower
      var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 1.85, 8), mats.darkChassis);
      hub.position.y = 0.95;
      group.add(hub);

      var hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.045, 14, 48), mats.copper);
      hubRing.rotation.x = Math.PI / 2;
      hubRing.position.y = 1.45;
      group.add(hubRing);

      var hubCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.0, 16), mats.cyanGlow);
      hubCore.position.y = 0.98;
      group.add(hubCore);

      // 4 Satellite ERP / CRM / Warehouse / AI Monoliths
      var endpoints = [
        { pos: [-2.1, 0.65, -1.5], colorMat: mats.copper },
        { pos: [2.1, 0.65, -1.5], colorMat: mats.cyanGlow },
        { pos: [-2.1, 0.65, 1.5], colorMat: mats.emeraldGlow },
        { pos: [2.1, 0.65, 1.5], colorMat: mats.amberGlow }
      ];

      var curves = [];
      var packets = [];
      endpoints.forEach(function (ep, idx) {
        var rack = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.25, 0.82), mats.anodizedSlate);
        rack.position.set(ep.pos[0], ep.pos[1], ep.pos[2]);
        group.add(rack);

        var cap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.86), ep.colorMat);
        cap.position.set(ep.pos[0], ep.pos[1] + 0.66, ep.pos[2]);
        group.add(cap);

        var curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(ep.pos[0], 1.15, ep.pos[2]),
          new THREE.Vector3(ep.pos[0] * 0.45, 2.25, ep.pos[2] * 0.45),
          new THREE.Vector3(0, 1.45, 0)
        );
        curves.push(curve);

        var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032, 8, false), mats.brushedSteel);
        group.add(tube);

        var pkt = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), ep.colorMat);
        pkt.userData = { curve: curve, offset: idx * 0.25 };
        group.add(pkt);
        packets.push(pkt);
      });

      group.userData = {
        animate: function (t) {
          hubRing.rotation.z = t * 0.7;
          packets.forEach(function (pkt, idx) {
            var u = (t * 0.48 + pkt.userData.offset) % 1;
            if (idx % 2 === 1) u = 1 - u;
            pkt.position.copy(pkt.userData.curve.getPointAt(u));
          });
        }
      };
      return group;
    }

    // 4. Zero-Trust Edge Autonomous Pipeline Vault
    function buildEdgeModel() {
      var group = new THREE.Group();
      var chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 1.85), mats.darkChassis);
      chassis.position.y = 0.42;
      group.add(chassis);

      // Cooling fin array on top
      for (var x = -1.05; x <= 1.05; x += 0.15) {
        var fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 1.65), mats.brushedSteel);
        fin.position.set(x, 0.88, 0);
        group.add(fin);
      }

      // SFP+ Optical Ports on front
      for (var p = -0.75; p <= 0.75; p += 0.3) {
        var port = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.14), mats.copper);
        port.position.set(p, 0.42, 0.96);
        group.add(port);
        var linkLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.05), mats.emeraldGlow);
        linkLed.position.set(p, 0.54, 0.96);
        group.add(linkLed);
      }

      // Hovering Cryptographic Enclave Rings above unit
      var ringA = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.036, 14, 48), mats.cyanGlow);
      ringA.position.y = 1.82;
      var ringB = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.03, 14, 48), mats.copper);
      ringB.position.y = 1.82;
      var enclaveCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), mats.cyanGlow);
      enclaveCore.position.y = 1.82;
      group.add(ringA, ringB, enclaveCore);

      group.userData = {
        animate: function (t) {
          ringA.rotation.x = t * 0.75;
          ringA.rotation.y = t * 0.45;
          ringB.rotation.y = -t * 0.95;
          ringB.rotation.z = t * 0.5;
          enclaveCore.rotation.y = t * 0.8;
          enclaveCore.position.y = 1.82 + Math.sin(t * 2) * 0.06;
        }
      };
      return group;
    }

    models.robot = buildRobotModel();
    models.sortation = buildSortationModel();
    models.fabric = buildFabricModel();
    models.edge = buildEdgeModel();

    Object.keys(models).forEach(function (key) {
      models[key].visible = key === activeKey;
      scene.add(models[key]);
    });

    var specsMap = {
      robot: ['6-Axis Kinesthetic', '0.02 mm Repeatability', 'OPC-UA / ROS2', '24/7 Pick & Palletize'],
      sortation: ['3D LiDAR + Barcode', '180 Parcels / Min', 'MQTT + WMS Webhook', 'Auto-Diverter Routing'],
      fabric: ['Event-Driven Mesh', 'Sub-10ms Routing', 'SAP / Dynamics / Oracle', 'Idempotent Replay'],
      edge: ['Zero-Trust TLS 1.3', 'Dual SFP+ 10GbE', 'Hardware Key Enclave', 'Offline Fail-Safe']
    };

    function setSystemModel(key) {
      if (!models[key]) return;
      activeKey = key;
      Object.keys(models).forEach(function (k) {
        models[k].visible = k === key;
      });
      var specs = specsMap[key];
      if (specs) {
        for (var i = 0; i < 4; i++) {
          var el = document.getElementById('sys-spec-' + i);
          if (el) el.textContent = specs[i];
        }
      }
      document.querySelectorAll('[data-system-model]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-system-model') === key);
      });
    }

    document.querySelectorAll('[data-system-model]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSystemModel(btn.getAttribute('data-system-model'));
      });
    });

    var galleryVisible = true;
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entries) {
        galleryVisible = entries[0].isIntersecting;
      }, { threshold: 0.05 });
      obs.observe(container);
    }

    var clock = new THREE.Clock();
    function tick() {
      requestAnimationFrame(tick);
      if (!galleryVisible) return;
      var t = clock.getElapsedTime();
      var current = models[activeKey];
      if (current && current.userData && typeof current.userData.animate === 'function') {
        current.userData.animate(t);
      }
      controls.update();
      renderer.render(scene, camera);
    }
    tick();

    window.addEventListener('resize', function () {
      var nw = container.clientWidth || 760;
      var nh = container.clientHeight || 440;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });

    return { setSystemModel: setSystemModel };
  }

  window.Inventra3D = {
    init: function () {
      initHeroViewport();
      initSystemsGallery();
    }
  };
})();
