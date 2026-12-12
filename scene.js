// Kolam Katak, adegan clay stop-motion versi kita.
// Pola diadaptasi dari skill Claymation (MIT, fournar in): bentuk lunak
// berbenjol, material matte waxy, gerak on-twos 12 pose/detik, boil,
// set meja miniatur, cahaya hangat, lensa makro lembut.
// Kode ditulis ulang sendiri, tidak memakai berkas repo.
(function () {
  var LOOP = 10; // detik

  // ---------- tekstur sidik jari prosedural buat bump ----------
  function fingerprintTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 900; i++) {
      var x = rnd() * 256, y = rnd() * 256, r = 4 + rnd() * 16;
      var v = 108 + Math.floor(rnd() * 40);
      var grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(' + v + ',' + v + ',' + v + ',0.55)');
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    // lengkung sidik jari halus
    g.strokeStyle = 'rgba(100,100,100,0.35)'; g.lineWidth = 1.4;
    for (var j = 0; j < 26; j++) {
      var cx = rnd() * 256, cy = rnd() * 256;
      for (var k = 1; k < 5; k++) {
        g.beginPath(); g.arc(cx, cy, k * 3.2, rnd() * 3, rnd() * 3 + 2.4); g.stroke();
      }
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }
  var bumpTex = fingerprintTexture();

  function clay(color, opts) {
    opts = opts || {};
    var m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).convertSRGBToLinear(),
      roughness: opts.rough !== undefined ? opts.rough : 0.96,
      metalness: 0,
      bumpMap: bumpTex,
      bumpScale: (opts.bump !== undefined ? opts.bump : 0.55) * 0.035,
      transparent: !!opts.transparent,
      opacity: opts.opacity !== undefined ? opts.opacity : 1
    });
    return m;
  }
  function bead(color) {
    return new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.18, metalness: 0 });
  }

  // ---------- benjolkan geometri biar tidak mulus CG ----------
  function lump(geo, amp, freq, seed) {
    var pos = geo.attributes.position;
    var v = new THREE.Vector3();
    for (var i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      var n = Math.sin(v.x * freq + seed) * Math.sin(v.y * freq * 1.3 + seed * 2.1) *
              Math.sin(v.z * freq * 0.9 + seed * 0.7);
      var n2 = Math.sin(v.x * freq * 2.7 + seed * 3.3) * Math.cos(v.z * freq * 2.3 + seed);
      var len = v.length() || 1;
      var d = 1 + (n * 0.75 + n2 * 0.35) * amp;
      pos.setXYZ(i, v.x * d, v.y * d, v.z * d);
    }
    geo.computeVertexNormals();
    return geo;
  }

  var boilTargets = [];
  function piece(geo, mat, x, y, z, sx, sy, sz, amp, seed) {
    if (amp) lump(geo, amp, 2.6, seed || 1);
    var m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.scale.set(sx || 1, sy || 1, sz || 1);
    m.castShadow = true; m.receiveShadow = true;
    m.userData.base = { x: m.position.x, y: m.position.y, z: m.position.z, rz: 0, rx: 0 };
    boilTargets.push(m);
    return m;
  }
  function ball(r, w, h) { return new THREE.SphereGeometry(r, w || 26, h || 19); }

  // ---------- panggung ----------
  var renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  document.getElementById('stage').appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf3e3c2);
  scene.fog = new THREE.Fog(0xf3e3c2, 11, 22);

  var camera = new THREE.PerspectiveCamera(38, 9 / 16, 0.25, 60);
  camera.position.set(0.4, 4.85, 9.3);
  camera.lookAt(0, 0.35, 0);

  var hemi = new THREE.HemisphereLight(0xfff2d8, 0x8fae6a, 0.5);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xffe3b0, 1.05);
  sun.position.set(4.5, 7, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -6; sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -4;
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  var fill = new THREE.DirectionalLight(0xcfe4ff, 0.32);
  fill.position.set(-5, 3, 5);
  scene.add(fill);

  var world = new THREE.Group();
  scene.add(world);

  // latar bukit jauh, pucat
  var hillMat = clay(0xa9c97e, { bump: 0.3 });
  var hillMat2 = clay(0x93bd68, { bump: 0.3 });
  world.add(piece(ball(3.4), hillMat, -3.4, -0.9, -5.2, 1.25, 0.62, 0.8, 0.02, 3));
  world.add(piece(ball(3.0), hillMat2, 3.6, -1.0, -5.6, 1.3, 0.6, 0.8, 0.02, 5));
  world.add(piece(ball(2.4), hillMat, 0.2, -1.15, -6.4, 1.5, 0.62, 0.8, 0.02, 8));
  // pohon bola jauh
  [[-4.4, 1.15, -4.6], [4.6, 1.3, -4.8], [2.9, 0.95, -5.4]].forEach(function (p, i) {
    world.add(piece(ball(0.42), clay(0x7fae56), p[0], p[1], p[2], 1, 0.92, 1, 0.05, 11 + i));
    world.add(piece(new THREE.CylinderGeometry(0.07, 0.1, 0.9, 10), clay(0x8a5a33), p[0], p[1] - 0.62, p[2], 1, 1, 1, 0.04, 21 + i));
  });

  // tanah meja
  var ground = piece(new THREE.CylinderGeometry(8.6, 8.9, 0.55, 56), clay(0x86b95c, { bump: 0.4 }), 0, -0.62, 0.4, 1, 1, 1, 0.012, 4);
  world.add(ground);

  // kolam: bingkai tanah cokelat + air biru
  var rim = piece(new THREE.TorusGeometry(2.95, 0.34, 20, 64), clay(0x9a6335), 0, -0.18, 0.55, 1, 0.62, 0.82, 0.035, 6);
  rim.rotation.x = Math.PI / 2;
  world.add(rim);
  var water = piece(new THREE.CylinderGeometry(2.95, 2.95, 0.16, 56), clay(0x5fb2d9, { rough: 0.55, bump: 0.25 }), 0, -0.24, 0.55, 1, 1, 0.82, 0.006, 9);
  water.castShadow = false;
  world.add(water);
  // kilau air, gumpalan putih pipih
  [[-1.5, 0.4, 0.5], [1.7, -0.5, 0.34], [0.4, 1.15, 0.28]].forEach(function (p, i) {
    var s = piece(ball(0.3), clay(0xdff2f8, { rough: 0.5, bump: 0.15 }), p[0], -0.145, 0.55 + p[1], p[2] * 2.2, 0.08, p[2], 0.03, 31 + i);
    s.castShadow = false;
    world.add(s);
  });

  // daun teratai
  function pad(x, z, r, rot) {
    var geo = new THREE.CylinderGeometry(r, r * 0.94, 0.09, 36, 1, false, 0.35, Math.PI * 2 - 0.7);
    var m = piece(geo, clay(0x63b04a), x, -0.13, z, 1, 1, 1, 0.02, x * 3 + z);
    m.rotation.y = rot;
    m.userData.baseY = -0.13;
    m.userData.phase = x * 1.7 + z * 2.3;
    world.add(m);
    return m;
  }
  var padFrog = pad(-1.15, 0.95, 0.92, 2.6);
  var padLotus = pad(0.85, 0.05, 0.78, -0.7);
  var pads = [padFrog, padLotus, pad(1.75, 1.35, 0.66, 1.2), pad(-0.25, 1.85, 0.58, 4.0), pad(-2.0, -0.35, 0.5, 0.4)];

  // bunga lotus
  var lotus = new THREE.Group();
  lotus.position.set(0.85, -0.02, 0.05);
  var petalMat = clay(0xf2a7c3);
  var petalMat2 = clay(0xf7c3d4);
  for (var i = 0; i < 8; i++) {
    var a = (i / 8) * Math.PI * 2;
    var petal = piece(ball(0.2), i % 2 ? petalMat : petalMat2,
      Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2, 0.62, 1.25, 0.34, 0.05, 40 + i);
    petal.userData.noBoilRot = true; petal.rotation.z = Math.cos(a) * 0.55;
    petal.rotation.x = -Math.sin(a) * 0.55;
    lotus.add(petal);
  }
  lotus.add(piece(ball(0.13), clay(0xf6c945), 0, 0.13, 0, 1, 0.85, 1, 0.05, 49));
  world.add(lotus);

  // batu dan rumput tepi
  [[-2.9, 1.9, 0.34], [2.95, 1.7, 0.42], [2.5, -1.15, 0.3], [-2.7, -1.0, 0.26]].forEach(function (p, i) {
    world.add(piece(ball(p[2]), clay(0xb9b3a4), p[0], -0.28, p[1], 1.15, 0.72, 0.95, 0.07, 51 + i));
  });
  function grass(x, z, h, lean, seed) {
    var geo = new THREE.ConeGeometry(0.085, h, 9, 5);
    geo.translate(0, h / 2, 0);
    var m = piece(geo, clay(seed % 2 ? 0x5da244 : 0x74bc52), x, -0.36, z, 1, 1, 0.55, 0.06, seed);
    m.rotation.z = lean;
    m.userData.base.rz = lean;
    m.userData.sway = seed * 1.37;
    world.add(m);
    return m;
  }
  var grasses = [];
  var gseed = 60;
  [[-3.2, 2.3], [-2.9, 2.55], [3.25, 2.2], [2.95, 2.6], [-3.45, 0.6], [3.5, 0.4], [-2.4, -1.55], [2.35, -1.6], [-1.2, -1.95], [1.35, -1.9], [-3.1, -0.9], [3.15, -0.8]].forEach(function (p) {
    grasses.push(grass(p[0], p[1], 0.75 + (gseed % 5) * 0.14, ((gseed % 7) - 3) * 0.06, gseed++));
    grasses.push(grass(p[0] + 0.22, p[1] + 0.12, 0.55 + (gseed % 4) * 0.12, ((gseed % 5) - 2) * 0.08, gseed++));
  });
  // cattail
  function cattail(x, z, h) {
    var grp = new THREE.Group(); grp.position.set(x, -0.36, z);
    var stem = piece(new THREE.CylinderGeometry(0.035, 0.05, h, 8), clay(0x5da244), 0, h / 2, 0, 1, 1, 1, 0.04, x * 7);
    var head = piece(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.11, 0.42, 6, 12) : ball(0.16), clay(0x9a5a2e), 0, h + 0.18, 0, 1, 1, 1, 0.05, x * 9);
    grp.add(stem); grp.add(head);
    grp.userData.sway = x * 2.1 + z;
    world.add(grp);
    return grp;
  }
  var cattails = [cattail(-2.55, -1.35, 1.9), cattail(2.7, -1.45, 2.15), cattail(-3.3, -0.2, 1.6), cattail(3.35, -0.35, 1.75)];

  // bunga kecil tepi
  function daisy(x, z) {
    var grp = new THREE.Group(); grp.position.set(x, -0.34, z);
    grp.add(piece(new THREE.CylinderGeometry(0.03, 0.04, 0.42, 8), clay(0x5da244), 0, 0.21, 0, 1, 1, 1, 0.04, x * 5));
    for (var i = 0; i < 6; i++) {
      var a = i / 6 * Math.PI * 2;
      grp.add(piece(ball(0.085), clay(0xfff6e8), Math.cos(a) * 0.13, 0.46, Math.sin(a) * 0.13, 1.25, 0.4, 0.8, 0.05, 80 + i));
    }
    grp.add(piece(ball(0.08), clay(0xf6c945), 0, 0.49, 0, 1, 0.6, 1, 0.05, 88));
    world.add(grp);
    return grp;
  }
  daisy(-3.05, 2.75); daisy(3.1, 2.85);

  // ---------- katak ----------
  var frog = new THREE.Group();
  frog.position.set(-1.05, -0.06, 0.95); frog.scale.setScalar(0.94);
  var frogMat = clay(0x58b368);
  var frogDark = clay(0x449653);
  var body = piece(ball(0.52), frogMat, 0, 0.42, 0, 1.02, 0.92, 0.9, 0.035, 101);
  frog.add(body);
  var belly = piece(ball(0.4), clay(0xf3e6bd), 0, 0.34, 0.3, 0.78, 0.85, 0.55, 0.03, 102);
  frog.add(belly);
  var head = new THREE.Group(); head.position.set(0, 0.82, 0.05);
  head.add(piece(ball(0.42), frogMat, 0, 0, 0, 1.12, 0.82, 0.9, 0.035, 103));
  // mata
  var eyes = [];
  [-0.21, 0.21].forEach(function (ex, i) {
    var eg = new THREE.Group(); eg.position.set(ex, 0.3, 0.24);
    eg.add(piece(ball(0.155), clay(0xffffff, { rough: 0.5, bump: 0.2 }), 0, 0, 0, 1, 1.08, 1, 0.02, 104 + i));
    var pupil = piece(ball(0.075), bead(0x22201c), 0, 0.02, 0.115, 1, 1.1, 0.7, 0, 0);
    eg.add(pupil);
    var spark = piece(ball(0.028), bead(0xffffff), 0.035, 0.07, 0.16, 1, 1, 0.6, 0, 0);
    spark.castShadow = false;
    eg.add(spark);
    head.add(eg); eyes.push(eg);
  });
  // pipi dan mulut
  [-0.34, 0.34].forEach(function (cx, i) {
    head.add(piece(ball(0.09), clay(0xf49bb4), cx, -0.13, 0.3, 1, 0.75, 0.45, 0.04, 106 + i));
  });
  var mouth = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 24, Math.PI * 0.85), clay(0x2f6b3a, { bump: 0.1 }));
  mouth.position.set(0, -0.1, 0.36);
  mouth.rotation.z = Math.PI * 1.07;
  mouth.rotation.x = -0.25;
  head.add(mouth);
  frog.add(head);
  // kaki
  [-0.5, 0.5].forEach(function (lx, i) {
    frog.add(piece(ball(0.3), frogDark, lx, 0.22, -0.08, 0.75, 0.95, 1.15, 0.04, 108 + i));
    var foot = piece(ball(0.2), frogMat, lx * 0.92, 0.05, 0.38, 1.15, 0.38, 1.35, 0.04, 110 + i);
    frog.add(foot);
    for (var tI = -1; tI <= 1; tI++) {
      frog.add(piece(ball(0.065), frogMat, lx * 0.92 + tI * 0.13, 0.05, 0.62, 1, 0.7, 1.2, 0.04, 112 + i * 3 + tI));
    }
    // tangan
    frog.add(piece(ball(0.13), frogMat, lx * 0.62, 0.28, 0.4, 0.8, 1.25, 0.8, 0.04, 118 + i));
    frog.add(piece(ball(0.11), frogMat, lx * 0.62, 0.05, 0.48, 1.2, 0.4, 1.2, 0.04, 120 + i));
  });
  frog.rotation.y = 0.38;
  world.add(frog);

  // riak air
  var ripples = [];
  for (var rI = 0; rI < 3; rI++) {
    var rip = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 8, 48),
      new THREE.MeshStandardMaterial({ color: 0xeaf7fc, roughness: 0.4, transparent: true, opacity: 0.7 }));
    rip.rotation.x = Math.PI / 2;
    rip.position.set(-1.15, -0.13, 0.95);
    rip.castShadow = false; rip.receiveShadow = false;
    world.add(rip); ripples.push(rip);
  }

  // capung
  var dragon = new THREE.Group();
  var dbody = piece(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.055, 0.5, 6, 10) : ball(0.09), clay(0x3f8fd2), 0, 0, 0, 1, 1, 1, 0.03, 130);
  dbody.userData.noBoilRot = true; dbody.rotation.z = Math.PI / 2;
  dragon.add(dbody);
  dragon.add(piece(ball(0.1), clay(0x2f6fb2), 0.36, 0.03, 0, 1, 0.9, 1.15, 0.03, 131));
  [-0.07, 0.07].forEach(function (ez, i) {
    dragon.add(piece(ball(0.05), bead(0x22201c), 0.43, 0.08, ez, 1, 1, 1, 0, 0));
  });
  var wings = [];
  [[0.08, 1], [0.08, -1], [-0.12, 1], [-0.12, -1]].forEach(function (w, i) {
    var wing = new THREE.Mesh(ball(0.3),
      new THREE.MeshStandardMaterial({ color: 0xdff2ff, roughness: 0.25, transparent: true, opacity: 0.55 }));
    wing.scale.set(0.42, 0.05, 1.05);
    wing.position.set(w[0], 0.07, w[1] * 0.3);
    wing.rotation.y = w[1] * 0.35;
    wing.castShadow = false;
    dragon.add(wing); wings.push(wing);
  });
  world.add(dragon);


  // matahari dan awan tanah liat
  var claySun = piece(ball(0.62), clay(0xf6c945), -2.55, 2.95, -5.8, 1, 1, 0.55, 0.04, 201);
  world.add(claySun);
  for (var rI2 = 0; rI2 < 8; rI2++) {
    var ra = rI2 / 8 * Math.PI * 2;
    var ray = piece(ball(0.16), clay(0xf2b544), -2.55 + Math.cos(ra) * 0.85, 2.95 + Math.sin(ra) * 0.85, -5.8, 1.6, 0.55, 0.5, 0.05, 202 + rI2);
    ray.userData.noBoilRot = true; ray.rotation.z = ra;
    world.add(ray);
  }
  function cloud(x, y, z, sc) {
    var grp = new THREE.Group(); grp.position.set(x, y, z); grp.scale.setScalar(sc);
    [[0,0,0,0.5],[0.55,-0.08,0,0.38],[-0.55,-0.1,0,0.36],[0.2,0.22,0,0.4]].forEach(function (b, i) {
      grp.add(piece(ball(b[3]), clay(0xfff8ec, { bump: 0.25 }), b[0], b[1], b[2], 1.25, 0.72, 0.7, 0.04, 210 + i + x));
    });
    grp.userData.drift = x;
    world.add(grp);
    return grp;
  }
  var clouds = [cloud(2.35, 3.25, -6.0, 1.1), cloud(-0.2, 3.7, -6.4, 0.8), cloud(4.0, 2.55, -5.6, 0.65)];
  // rumput depan besar di sudut bawah, rasa lensa makro
  [[-3.4, 3.6, 1.7], [-2.9, 3.9, 1.35], [3.45, 3.7, 1.8], [2.95, 4.0, 1.4]].forEach(function (p, i) {
    grasses.push(grass(p[0], p[1], p[2], (i % 2 ? -1 : 1) * 0.14, 220 + i));
  });

  // ---------- animasi on-twos + boil ----------
  function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  function pose(tRaw) {
    var frame = Math.floor(tRaw * 12);          // on twos: 12 pose per detik
    var t = (frame / 12) % LOOP;
    var ft = frame % (LOOP * 12);

    // boil: permukaan bergeser halus tiap pose, seolah disentuh tangan
    for (var i = 0; i < boilTargets.length; i++) {
      var m = boilTargets[i], b = m.userData.base;
      if (!b) continue;
      var j = 0.006;
      m.position.x = b.x + (hash(ft * 3.1 + i * 17.7) - 0.5) * j;
      m.position.z = b.z + (hash(ft * 4.3 + i * 29.3) - 0.5) * j;
      if (m !== frog && !m.userData.noBoilRot) m.rotation.z = (b.rz || 0) + (hash(ft * 5.7 + i * 11.1) - 0.5) * 0.012;
    }
    bumpTex.offset.set(hash(ft * 1.3) * 0.035, hash(ft * 2.9) * 0.02);

    // katak bernapas, berkedip, menoleh, melompat kecil sekali
    var breathe = Math.sin(t / LOOP * Math.PI * 2 * 5) * 0.022;
    var hop = 0, squash = 0;
    var ht = (t - 6.2) / 1.1;                    // lompat di detik 6,2
    if (ht > 0 && ht < 1) {
      hop = Math.sin(ht * Math.PI) * 0.55;
      squash = Math.sin(ht * Math.PI * 2) * 0.12;
    }
    var antic = smooth(5.85, 6.2, t) * (1 - smooth(6.2, 6.45, t)) * 0.1;
    frog.position.y = -0.06 + hop + Math.sin(t / LOOP * Math.PI * 2 * 5) * 0.008;
    frog.scale.set(0.94 * (1 + squash * 0.6 + antic), 0.94 * (1 - squash - antic + breathe), 0.94 * (1 + squash * 0.6 + antic));
    frog.rotation.y = 0.38 + Math.sin(t / LOOP * Math.PI * 2 * 1) * 0.16;
    head.rotation.z = Math.sin(t / LOOP * Math.PI * 2 * 2 + 1) * 0.07;
    head.rotation.y = Math.sin(t / LOOP * Math.PI * 2 * 1 + 2.2) * 0.22;
    var blink = 1;
    [2.1, 4.7, 8.3].forEach(function (bt) {
      var d = Math.abs(t - bt);
      if (d < 0.14) blink = Math.min(blink, 0.12 + d / 0.14 * 0.88);
    });
    eyes.forEach(function (e) { e.scale.y = blink; });

    // daun dan lotus bergoyang
    pads.forEach(function (p) {
      p.position.y = p.userData.baseY + Math.sin(t / LOOP * Math.PI * 2 * 2 + p.userData.phase) * 0.022;
      p.rotation.x = Math.sin(t / LOOP * Math.PI * 2 * 2 + p.userData.phase + 1) * 0.03;
      p.rotation.z = Math.cos(t / LOOP * Math.PI * 2 * 2 + p.userData.phase) * 0.03;
    });
    lotus.position.y = -0.02 + Math.sin(t / LOOP * Math.PI * 2 * 2 + padLotus.userData.phase) * 0.022;
    lotus.rotation.z = Math.sin(t / LOOP * Math.PI * 2 * 2 + 0.6) * 0.05;
    lotus.rotation.x = Math.cos(t / LOOP * Math.PI * 2 * 2) * 0.04;

    // riak membesar lalu hilang, tiga gelombang bergantian
    ripples.forEach(function (rip, i) {
      var ph = ((t / 2.5) + i / 3) % 1;
      var s = 0.75 + ph * 1.5;
      rip.scale.set(s, s * 0.82, 1);
      rip.material.opacity = 0.75 * (1 - ph);
    });

    // rumput dan cattail bergoyang pelan
    grasses.forEach(function (g) {
      g.rotation.z = g.userData.base.rz + Math.sin(t / LOOP * Math.PI * 2 * 3 + g.userData.sway) * 0.045;
    });
    cattails.forEach(function (c) {
      c.rotation.z = Math.sin(t / LOOP * Math.PI * 2 * 2 + c.userData.sway) * 0.035;
      c.rotation.x = Math.cos(t / LOOP * Math.PI * 2 * 2 + c.userData.sway) * 0.02;
    });

    // capung mengelilingi kolam, sayap bergetar on-twos
    var da = t / LOOP * Math.PI * 2;
    dragon.position.set(Math.cos(da) * 2.1, 1.55 + Math.sin(da * 3) * 0.28, 0.55 + Math.sin(da) * 1.35);
    dragon.rotation.y = -da - Math.PI / 2 + Math.PI;
    dragon.rotation.z = Math.sin(da * 2) * 0.18;
    var flap = (frame % 2 === 0) ? 0.5 : -0.15;
    wings.forEach(function (w, i) { w.rotation.x = (i % 2 === 0 ? 1 : -1) * flap; });

    clouds.forEach(function (c, i) {
      c.position.x = c.userData.drift + Math.sin(t / LOOP * Math.PI * 2 + i * 2.1) * 0.35;
    });
    claySun.rotation.z = Math.sin(t / LOOP * Math.PI * 2) * 0.05;

    // kamera bernapas sangat pelan, tetap on-twos
    camera.position.x = 0.4 + Math.sin(t / LOOP * Math.PI * 2) * 0.22;
    camera.position.y = 4.85 + Math.cos(t / LOOP * Math.PI * 2) * 0.14;
    camera.lookAt(0, 0.35, 0);
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    camera.aspect = w / h;
    // jaga komposisi vertikal: layar lebar mundur sedikit
    camera.position.z = camera.aspect > 0.75 ? 12.5 : 9.3;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  var start = performance.now();
  function tick(now) {
    if (window.__frozen) return;
    pose(((now - start) / 1000) % LOOP);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // buat render frame-akurat dari luar
  window.__pose = function (t) { window.__frozen = true; pose(t); renderer.render(scene, camera); };
  window.__ready = true;
})();
