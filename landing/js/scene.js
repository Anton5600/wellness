/*
 * Внутренний компас — 3D-сцена лендинга.
 *
 * Один WebGL-объект живёт на fixation-слое под контентом и путешествует между
 * секциями: сфера «состояния» превращается в тор-«поток», меняет палитру под
 * выбранную эмоцию и дышит вместе с практикой. Никаких внешних библиотек.
 */
(function () {
  'use strict';

  var canvas = document.getElementById('scene');
  if (!canvas) return;
  var layer = canvas.parentElement;

  var SCENES = [
    {
      id: 'hero',
      target: '.hero__visual .orb-target',
      morph: 0.0,
      noise: 0.08,
      tilt: 0.16,
      particles: 0.86,
      glow: 0.3,
      colors: ['#b9e0a6', '#f2b58f', '#8e79e5']
    },
    {
      id: 'emotions',
      target: '.emotion-wheel .orb-target',
      morph: 0.05,
      noise: 0.085,
      tilt: 0.12,
      particles: 0.8,
      glow: 0.34,
      colors: ['#f4c56d', '#ee8f70', '#a48ee8']
    },
    {
      id: 'ritual',
      target: '.phone-stage .orb-target',
      morph: 0.86,
      noise: 0.045,
      tilt: 0.95,
      particles: 0.9,
      glow: 0.3,
      colors: ['#8bd4bf', '#bca4ee', '#efc985']
    },
    {
      id: 'insights',
      target: '.insight-chart .orb-target',
      morph: 1.0,
      noise: 0.035,
      tilt: 1.05,
      particles: 0.95,
      glow: 0.27,
      colors: ['#79bdd2', '#a99bea', '#eaa78e']
    },
    {
      id: 'practices',
      target: '.breath .orb-target',
      morph: 0.18,
      noise: 0.07,
      tilt: 0.2,
      particles: 0.78,
      glow: 0.38,
      colors: ['#ef9ca0', '#f2bc78', '#937de0']
    },
    {
      id: 'outro',
      target: '.outro__visual .orb-target',
      morph: 0.0,
      noise: 0.08,
      tilt: 0.16,
      particles: 0.86,
      glow: 0.3,
      colors: ['#b8dca1', '#efb385', '#917de1']
    }
  ];

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function smooth(t) {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  }
  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255
    ];
  }

  /* ------------------------------------------------------------------ */
  /* Матрицы                                                             */
  /* ------------------------------------------------------------------ */

  var M = {
    perspective: function (fovy, aspect, near, far) {
      var f = 1 / Math.tan(fovy / 2);
      var nf = 1 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
      ]);
    },
    translate: function (x, y, z) {
      return new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        x, y, z, 1
      ]);
    },
    scale: function (s) {
      return new Float32Array([
        s, 0, 0, 0,
        0, s, 0, 0,
        0, 0, s, 0,
        0, 0, 0, 1
      ]);
    },
    rotateX: function (a) {
      var c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([
        1, 0, 0, 0,
        0, c, s, 0,
        0, -s, c, 0,
        0, 0, 0, 1
      ]);
    },
    rotateY: function (a) {
      var c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([
        c, 0, -s, 0,
        0, 1, 0, 0,
        s, 0, c, 0,
        0, 0, 0, 1
      ]);
    },
    rotateZ: function (a) {
      var c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([
        c, s, 0, 0,
        -s, c, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
      ]);
    },
    multiply: function (a, b) {
      var o = new Float32Array(16);
      for (var c = 0; c < 4; c++) {
        for (var r = 0; r < 4; r++) {
          o[c * 4 + r] =
            a[r] * b[c * 4] +
            a[4 + r] * b[c * 4 + 1] +
            a[8 + r] * b[c * 4 + 2] +
            a[12 + r] * b[c * 4 + 3];
        }
      }
      return o;
    }
  };

  /* ------------------------------------------------------------------ */
  /* Шейдеры                                                             */
  /* ------------------------------------------------------------------ */

  var NOISE_GLSL = [
    'vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }',
    'vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }',
    'vec4 permute(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }',
    'vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }',
    'float snoise(vec3 v){',
    '  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);',
    '  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);',
    '  vec3 i = floor(v + dot(v, C.yyy));',
    '  vec3 x0 = v - i + dot(i, C.xxx);',
    '  vec3 g = step(x0.yzx, x0.xyz);',
    '  vec3 l = 1.0 - g;',
    '  vec3 i1 = min(g.xyz, l.zxy);',
    '  vec3 i2 = max(g.xyz, l.zxy);',
    '  vec3 x1 = x0 - i1 + C.xxx;',
    '  vec3 x2 = x0 - i2 + C.yyy;',
    '  vec3 x3 = x0 - D.yyy;',
    '  i = mod289(i);',
    '  vec4 p = permute(permute(permute(',
    '    i.z + vec4(0.0, i1.z, i2.z, 1.0))',
    '    + i.y + vec4(0.0, i1.y, i2.y, 1.0))',
    '    + i.x + vec4(0.0, i1.x, i2.x, 1.0));',
    '  float n_ = 0.142857142857;',
    '  vec3 ns = n_ * D.wyz - D.xzx;',
    '  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);',
    '  vec4 x_ = floor(j * ns.z);',
    '  vec4 y_ = floor(j - 7.0 * x_);',
    '  vec4 x = x_ * ns.x + ns.yyyy;',
    '  vec4 y = y_ * ns.x + ns.yyyy;',
    '  vec4 h = 1.0 - abs(x) - abs(y);',
    '  vec4 b0 = vec4(x.xy, y.xy);',
    '  vec4 b1 = vec4(x.zw, y.zw);',
    '  vec4 s0 = floor(b0) * 2.0 + 1.0;',
    '  vec4 s1 = floor(b1) * 2.0 + 1.0;',
    '  vec4 sh = -step(h, vec4(0.0));',
    '  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;',
    '  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;',
    '  vec3 p0 = vec3(a0.xy, h.x);',
    '  vec3 p1 = vec3(a0.zw, h.y);',
    '  vec3 p2 = vec3(a1.xy, h.z);',
    '  vec3 p3 = vec3(a1.zw, h.w);',
    '  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));',
    '  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;',
    '  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);',
    '  m = m * m;',
    '  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));',
    '}'
  ].join('\n');

  var MESH_VERT = [
    'precision highp float;',
    'attribute vec2 aUv;',
    'uniform mat4 uModel;',
    'uniform mat4 uViewProj;',
    'uniform float uTime;',
    'uniform float uMorph;',
    'uniform float uNoise;',
    'varying vec3 vNormal;',
    'varying vec3 vWorldPos;',
    'varying vec2 vUv;',
    NOISE_GLSL,
    'const float PI = 3.14159265359;',
    'vec3 spherePos(vec2 uv){',
    '  float theta = uv.x * 2.0 * PI;',
    '  float phi = (uv.y - 0.5) * PI;',
    '  float c = cos(phi);',
    '  return vec3(c * cos(theta), sin(phi), c * sin(theta));',
    '}',
    'vec3 torusPos(vec2 uv){',
    '  float a = uv.x * 2.0 * PI;',
    '  float b = uv.y * 2.0 * PI;',
    '  float R = 0.78;',
    '  float r = 0.22;',
    '  return vec3((R + r * cos(b)) * cos(a), r * sin(b), (R + r * cos(b)) * sin(a));',
    '}',
    'vec3 torusNormal(vec2 uv){',
    '  float a = uv.x * 2.0 * PI;',
    '  float b = uv.y * 2.0 * PI;',
    '  return vec3(cos(b) * cos(a), sin(b), cos(b) * sin(a));',
    '}',
    'void main(){',
    '  float m = smoothstep(0.0, 1.0, uMorph);',
    '  vec3 ps = spherePos(aUv);',
    '  vec3 pt = torusPos(aUv);',
    '  vec3 ns = normalize(ps);',
    '  vec3 nt = torusNormal(aUv);',
    '  vec3 p = mix(ps, pt, m);',
    '  vec3 n = normalize(mix(ns, nt, m));',
    '  vec3 np = normalize(p + vec3(0.0001));',
    '  float n1 = snoise(np * 1.5 + vec3(0.0, uTime * 0.18, uTime * 0.05));',
    '  float n2 = snoise(np * 3.3 + vec3(uTime * 0.12, -uTime * 0.09, 0.0));',
    '  float flow = sin((aUv.x * 6.28318 * 3.0 + aUv.y * 6.28318 * 2.0) + uTime * 0.8 + n1 * 1.6);',
    '  float disp = (n1 * 0.62 + n2 * 0.3 + flow * 0.14) * uNoise;',
    '  p += n * disp;',
    '  vec4 world = uModel * vec4(p, 1.0);',
    '  vWorldPos = world.xyz;',
    '  vNormal = normalize(mat3(uModel) * n);',
    '  vUv = aUv;',
    '  gl_Position = uViewProj * world;',
    '}'
  ].join('\n');

  var MESH_FRAG = [
    'precision highp float;',
    'uniform vec3 uColorA;',
    'uniform vec3 uColorB;',
    'uniform vec3 uColorC;',
    'uniform vec3 uCameraPos;',
    'uniform float uTime;',
    'varying vec3 vNormal;',
    'varying vec3 vWorldPos;',
    'varying vec2 vUv;',
    'void main(){',
    '  vec3 n = normalize(vNormal);',
    '  vec3 v = normalize(uCameraPos - vWorldPos);',
    '  float ndv = clamp(dot(n, v), 0.0, 1.0);',
    '  float fres = pow(1.0 - ndv, 2.6);',
    '  float band = 0.5 + 0.5 * sin(',
    '    n.y * 2.7 + n.x * 1.3 +',
    '    vUv.x * 6.28318 * 2.0 + vUv.y * 6.28318 * 1.5 +',
    '    uTime * 0.32',
    '  );',
    '  vec3 base = mix(uColorA, uColorB, smoothstep(0.12, 0.88, band));',
    '  vec3 lightDir = normalize(vec3(-0.72, 0.52, 0.44));',
    '  float diff = clamp(dot(n, lightDir), 0.0, 1.0);',
    '  float diffuse = smoothstep(0.0, 0.86, diff);',
    '  vec3 col = mix(base * 0.18, base * 0.98, diffuse);',
    '  col += base * 0.055;',
    '  float bounce = clamp(dot(n, normalize(vec3(0.55, -0.45, 0.5))), 0.0, 1.0);',
    '  col += uColorC * bounce * 0.18;',
    '  col += mix(uColorB, uColorC, 0.6) * fres * 0.64;',
    '  vec3 h = normalize(v + lightDir);',
    '  float spec = pow(max(dot(n, h), 0.0), 72.0);',
    '  col += vec3(1.0, 0.95, 0.88) * spec * 0.45;',
    '  float sheen = pow(max(dot(n, normalize(vec3(0.45, -0.25, 0.85))), 0.0), 9.0);',
    '  col += uColorB * sheen * 0.06;',
    '  float under = smoothstep(-0.9, 0.4, n.y + n.x * 0.2);',
    '  col *= mix(0.82, 1.0, under);',
    '  float luma = dot(col, vec3(0.299, 0.587, 0.114));',
    '  col = mix(vec3(luma), col, 1.16);',
    '  float maxc = max(col.r, max(col.g, col.b));',
    '  col /= 1.0 + max(0.0, maxc - 0.78) * 0.85;',
    '  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.014;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  var PARTICLE_VERT = [
    'precision highp float;',
    'attribute vec3 aPosA;',
    'attribute vec3 aPosB;',
    'attribute vec3 aRand;',
    'uniform mat4 uModel;',
    'uniform mat4 uViewProj;',
    'uniform float uTime;',
    'uniform float uMorph;',
    'uniform float uPointScale;',
    'uniform vec3 uColorA;',
    'uniform vec3 uColorB;',
    'uniform vec3 uColorC;',
    'varying float vAlpha;',
    'varying vec3 vColor;',
    'mat3 rotY(float a){ float c = cos(a); float s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }',
    'mat3 rotX(float a){ float c = cos(a); float s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }',
    'void main(){',
    '  float t = uTime;',
    '  vec3 pa = rotY(t * 0.035 + aRand.x * 2.0) * aPosA;',
    '  pa = rotX(0.22 + sin(t * 0.16 + aRand.y * 6.283)) * pa;',
    '  pa += 0.07 * vec3(',
    '    sin(t * 0.31 + aRand.y * 6.283),',
    '    cos(t * 0.27 + aRand.z * 6.283),',
    '    sin(t * 0.23 + aRand.x * 6.283)',
    '  );',
    '  vec3 pb = rotX(0.28 + sin(t * 0.1 + aRand.y * 6.283) * 0.12) * aPosB;',
    '  pb = rotY(t * (0.05 + 0.06 * aRand.y) + aRand.x * 3.0) * pb;',
    '  pb += 0.04 * vec3(',
    '    sin(t * 0.4 + aRand.x * 6.283),',
    '    cos(t * 0.36 + aRand.z * 6.283),',
    '    sin(t * 0.33 + aRand.y * 6.283)',
    '  );',
    '  float m = smoothstep(0.0, 1.0, clamp(uMorph * 1.4 - aRand.z * 0.35, 0.0, 1.0));',
    '  vec3 p = mix(pa, pb, m);',
    '  vec4 world = uModel * vec4(p, 1.0);',
    '  gl_Position = uViewProj * world;',
    '  float twinkle = 0.62 + 0.38 * sin(t * 1.15 + aRand.x * 17.0 + aRand.y * 3.0);',
    '  gl_PointSize = clamp(uPointScale * (0.55 + 1.5 * aRand.y) * twinkle / max(0.7, gl_Position.w), 1.0, 22.0);',
    '  vAlpha = (0.22 + 0.62 * aRand.x) * twinkle;',
    '  vColor = mix(uColorA, uColorC, smoothstep(0.0, 1.0, aRand.y));',
    '  vColor = mix(vColor, uColorB, 0.35 * aRand.z);',
    '  vColor = mix(vColor, vec3(1.0, 0.96, 0.88), 0.22);',
    '}'
  ].join('\n');

  var PARTICLE_FRAG = [
    'precision highp float;',
    'uniform float uParticleAlpha;',
    'varying float vAlpha;',
    'varying vec3 vColor;',
    'void main(){',
    '  vec2 uv = gl_PointCoord - 0.5;',
    '  float d = length(uv);',
    '  if (d > 0.5) discard;',
    '  float soft = smoothstep(0.5, 0.08, d);',
    '  float core = smoothstep(0.28, 0.0, d);',
    '  gl_FragColor = vec4(vColor * (0.75 + core * 0.5), vAlpha * uParticleAlpha * soft);',
    '}'
  ].join('\n');

  var GLOW_VERT = [
    'precision highp float;',
    'attribute vec2 aQuad;',
    'uniform mat4 uViewProj;',
    'uniform vec3 uCenter;',
    'uniform float uRadius;',
    'varying vec2 vUv;',
    'void main(){',
    '  vUv = aQuad;',
    '  vec3 world = uCenter + vec3(aQuad.x, aQuad.y, 0.0) * uRadius * 1.9;',
    '  gl_Position = uViewProj * vec4(world, 1.0);',
    '}'
  ].join('\n');

  var GLOW_FRAG = [
    'precision highp float;',
    'uniform vec3 uColorA;',
    'uniform vec3 uColorB;',
    'uniform vec3 uColorC;',
    'uniform float uGlow;',
    'varying vec2 vUv;',
    'void main(){',
    '  float d = length(vUv);',
    '  float falloff = pow(clamp(1.0 - d, 0.0, 1.0), 2.6);',
    '  vec3 col = mix(uColorB, uColorC, smoothstep(0.0, 0.9, d));',
    '  gl_FragColor = vec4(col * 0.9, falloff * uGlow);',
    '}'
  ].join('\n');

  /* ------------------------------------------------------------------ */
  /* WebGL                                                               */
  /* ------------------------------------------------------------------ */

  var gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: 'high-performance'
  }) || canvas.getContext('experimental-webgl', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true
  });

  if (!gl) {
    fallback('WebGL недоступен');
    return;
  }

  function fallback(reason) {
    layer.classList.add('is-fallback');
    if (reason && window.console && console.warn) {
      console.warn('[CompassScene] ' + reason);
    }
    window.CompassScene = {
      setMood: function () {},
      setBreath: function () {},
      refresh: function () {},
      debug: function () { return null; }
    };
  }

  function compile(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error('Shader compile error: ' + log);
    }
    return shader;
  }

  function program(vertSource, fragSource, attribs) {
    var vs = compile(gl.VERTEX_SHADER, vertSource);
    var fs = compile(gl.FRAGMENT_SHADER, fragSource);
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    Object.keys(attribs || {}).forEach(function (name) {
      gl.bindAttribLocation(prog, attribs[name], name);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('Program link error: ' + gl.getProgramInfoLog(prog));
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return prog;
  }

  function uniforms(prog, names) {
    var out = {};
    names.forEach(function (name) {
      out[name] = gl.getUniformLocation(prog, name);
    });
    return out;
  }

  var programs = {};
  try {
    programs.mesh = program(MESH_VERT, MESH_FRAG, { aUv: 0 });
    programs.particles = program(PARTICLE_VERT, PARTICLE_FRAG, { aPosA: 0, aPosB: 1, aRand: 2 });
    programs.glow = program(GLOW_VERT, GLOW_FRAG, { aQuad: 0 });
  } catch (error) {
    fallback(error && error.message ? error.message : 'Ошибка шейдеров');
    return;
  }

  var meshU = uniforms(programs.mesh, ['uModel', 'uViewProj', 'uTime', 'uMorph', 'uNoise', 'uColorA', 'uColorB', 'uColorC', 'uCameraPos']);
  var particleU = uniforms(programs.particles, ['uModel', 'uViewProj', 'uTime', 'uMorph', 'uPointScale', 'uColorA', 'uColorB', 'uColorC', 'uParticleAlpha']);
  var glowU = uniforms(programs.glow, ['uViewProj', 'uCenter', 'uRadius', 'uColorA', 'uColorB', 'uColorC', 'uGlow']);

  /* Геометрия сферы/тора: общая UV-сетка, форма считается в вершинном шейдере. */
  var SEG_U = 150;
  var SEG_V = 96;
  var uvData = new Float32Array((SEG_U + 1) * (SEG_V + 1) * 2);
  var indexData = new Uint16Array(SEG_U * SEG_V * 6);
  (function buildGrid() {
    var n = 0;
    for (var j = 0; j <= SEG_V; j++) {
      for (var i = 0; i <= SEG_U; i++) {
        uvData[n++] = i / SEG_U;
        uvData[n++] = j / SEG_V;
      }
    }
    var k = 0;
    for (var y = 0; y < SEG_V; y++) {
      for (var x = 0; x < SEG_U; x++) {
        var a = y * (SEG_U + 1) + x;
        var b = a + 1;
        var c = a + SEG_U + 1;
        var d = c + 1;
        indexData[k++] = a;
        indexData[k++] = c;
        indexData[k++] = b;
        indexData[k++] = b;
        indexData[k++] = c;
        indexData[k++] = d;
      }
    }
  })();

  var meshUvBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, meshUvBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, uvData, gl.STATIC_DRAW);
  var meshIndexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, meshIndexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indexData, gl.STATIC_DRAW);

  /* Облако частиц: сфера-«аура» и тор-«поток». */
  var PARTICLE_COUNT = 860;
  var particleA = new Float32Array(PARTICLE_COUNT * 3);
  var particleB = new Float32Array(PARTICLE_COUNT * 3);
  var particleRand = new Float32Array(PARTICLE_COUNT * 3);
  (function buildParticles() {
    var seed = 20261221;
    function rnd() {
      seed |= 0;
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    for (var i = 0; i < PARTICLE_COUNT; i++) {
      var o = i * 3;

      var theta = rnd() * Math.PI * 2;
      var u = rnd() * 2 - 1;
      var s = Math.sqrt(1 - u * u);
      var radA = 1.28 + Math.pow(rnd(), 1.7) * 1.18;
      particleA[o] = Math.cos(theta) * s * radA;
      particleA[o + 1] = u * radA * 0.86;
      particleA[o + 2] = Math.sin(theta) * s * radA;

      var bigA = rnd() * Math.PI * 2;
      var bigR = 0.9 + rnd() * 0.52;
      var tubeR = 0.12 + rnd() * 0.52;
      var tubeAngle = rnd() * Math.PI * 2;
      var ringR = bigR + tubeR * Math.cos(tubeAngle);
      particleB[o] = ringR * Math.cos(bigA);
      particleB[o + 1] = tubeR * Math.sin(tubeAngle) * 1.2;
      particleB[o + 2] = ringR * Math.sin(bigA);

      particleRand[o] = rnd();
      particleRand[o + 1] = rnd();
      particleRand[o + 2] = rnd();
    }
  })();

  function makeBuffer(data) {
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buf;
  }
  var particleABuf = makeBuffer(particleA);
  var particleBBuf = makeBuffer(particleB);
  var particleRandBuf = makeBuffer(particleRand);

  var quadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  /* ------------------------------------------------------------------ */
  /* Состояние и раскладка                                               */
  /* ------------------------------------------------------------------ */

  var states = SCENES.map(function (scene) {
    var section = document.querySelector('[data-scene="' + scene.id + '"]');
    return {
      id: scene.id,
      section: section,
      targetEl: section ? section.querySelector(scene.target) : null,
      morph: scene.morph,
      noise: scene.noise,
      tilt: scene.tilt,
      particles: scene.particles,
      glow: scene.glow,
      colors: scene.colors.map(hexToRgb)
    };
  });

  var vw = 0, vh = 0, aspect = 1, dpr = 1;
  var centers = [];
  var maxScroll = 0;
  var tanHalf = Math.tan((36 * Math.PI / 180) / 2);
  var DIST = 5.8;
  var cameraPos = new Float32Array([0, 0, DIST]);
  var viewProj = new Float32Array(16);

  var pointerTargetX = 0, pointerTargetY = 0;
  var pointerX = 0, pointerY = 0;
  var breathTarget = 0;
  var dirty = true;
  var cur = null;
  var moodColors = null;

  function measure() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    aspect = vw / vh;
    maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    centers = [];
    for (var i = 0; i < states.length; i++) {
      var section = states[i].section;
      var c = 0;
      if (section) {
        var rect = section.getBoundingClientRect();
        var top = rect.top + window.scrollY;
        c = top + rect.height / 2 - vh / 2;
      }
      if (i === 0) c = 0;
      c = clamp(c, 0, maxScroll);
      if (i > 0) c = Math.max(c, centers[i - 1] + 1);
      if (c > maxScroll) c = maxScroll;
      centers.push(c);
    }
  }

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    aspect = vw / vh;
    dpr = Math.min(window.devicePixelRatio || 1, vw < 800 ? 1.5 : 1.75);
    var pixels = vw * vh * dpr * dpr;
    var maxPixels = 4.6e6;
    if (pixels > maxPixels) {
      dpr *= Math.sqrt(maxPixels / pixels);
    }
    var w = Math.max(1, Math.round(vw * dpr));
    var h = Math.max(1, Math.round(vh * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    measure();
    dirty = true;
  }

  function targetFor(scene) {
    if (scene.targetEl) {
      var rect = scene.targetEl.getBoundingClientRect();
      if (rect.width > 0.5) {
        return {
          x: clamp((rect.left + rect.width / 2) / vw, -0.35, 1.35),
          y: clamp((rect.top + rect.height / 2) / vh, -0.35, 1.35),
          diameter: rect.width
        };
      }
    }
    return { x: 0.5, y: 0.5, diameter: Math.min(vw, vh) * 0.45 };
  }

  function sample() {
    var y = window.scrollY;
    var n = states.length;
    var last = n - 1;
    var i = 0;
    if (n === 1 || y >= centers[last]) {
      i = Math.max(0, last - 1);
    } else if (y > centers[0]) {
      for (var k = 0; k < last; k++) {
        if (y >= centers[k] && y < centers[k + 1]) {
          i = k;
          break;
        }
      }
    }
    var t = 0;
    if (n > 1) {
      var span = centers[i + 1] - centers[i];
      t = span > 0.0001 ? smooth((y - centers[i]) / span) : (y >= centers[i + 1] ? 1 : 0);
      if (y >= centers[last]) t = 1;
    }
    var a = states[i];
    var b = states[Math.min(i + 1, last)];
    var pa = targetFor(a);
    var pb = targetFor(b);
    var moodWeight = 0;
    if (a.id === 'emotions') moodWeight += 1 - t;
    if (b.id === 'emotions') moodWeight += t;

    var colors = [];
    for (var c = 0; c < 3; c++) {
      colors[c] = [
        lerp(a.colors[c][0], b.colors[c][0], t),
        lerp(a.colors[c][1], b.colors[c][1], t),
        lerp(a.colors[c][2], b.colors[c][2], t)
      ];
      if (moodColors && moodWeight > 0) {
        colors[c][0] = lerp(colors[c][0], moodColors[c][0], moodWeight * 0.94);
        colors[c][1] = lerp(colors[c][1], moodColors[c][1], moodWeight * 0.94);
        colors[c][2] = lerp(colors[c][2], moodColors[c][2], moodWeight * 0.94);
      }
    }

    return {
      x: lerp(pa.x, pb.x, t),
      y: lerp(pa.y, pb.y, t),
      diameter: lerp(pa.diameter, pb.diameter, t),
      morph: lerp(a.morph, b.morph, t),
      noise: lerp(a.noise, b.noise, t),
      tilt: lerp(a.tilt, b.tilt, t),
      particles: lerp(a.particles, b.particles, t),
      glow: lerp(a.glow, b.glow, t),
      colors: colors
    };
  }

  function initCurrent() {
    var t = sample();
    cur = {
      x: t.x,
      y: t.y,
      diameter: t.diameter,
      morph: t.morph,
      noise: t.noise,
      tilt: t.tilt,
      particles: t.particles,
      glow: t.glow,
      colors: t.colors.map(function (c) { return c.slice(); }),
      breath: 0
    };
  }

  function update(dt, reduced) {
    var t = sample();
    if (!cur) initCurrent();
    var k = reduced ? 1 : 1 - Math.exp(-dt * 5.4);
    var kSlow = reduced ? 1 : 1 - Math.exp(-dt * 3.6);

    cur.x = lerp(cur.x, t.x, k);
    cur.y = lerp(cur.y, t.y, k);
    cur.diameter = lerp(cur.diameter, t.diameter, k);
    cur.morph = lerp(cur.morph, t.morph, k);
    cur.noise = lerp(cur.noise, t.noise, k);
    cur.tilt = lerp(cur.tilt, t.tilt, k);
    cur.particles = lerp(cur.particles, t.particles, kSlow);
    cur.glow = lerp(cur.glow, t.glow, kSlow);
    for (var c = 0; c < 3; c++) {
      cur.colors[c][0] = lerp(cur.colors[c][0], t.colors[c][0], kSlow);
      cur.colors[c][1] = lerp(cur.colors[c][1], t.colors[c][1], kSlow);
      cur.colors[c][2] = lerp(cur.colors[c][2], t.colors[c][2], kSlow);
    }
    cur.breath = lerp(cur.breath, breathTarget, reduced ? 1 : 1 - Math.exp(-dt * 9));
  }

  function draw(time, reduced) {
    if (!cur) return;
    var scalePulse = 1 + Math.sin(time * 0.85) * 0.012;
    if (reduced) scalePulse = 1;
    scalePulse += cur.breath * 0.115;
    var worldRadius = (cur.diameter / vh) * DIST * tanHalf;
    var baseRadius = worldRadius;
    worldRadius *= scalePulse;

    var ndcX = cur.x * 2 - 1;
    var ndcY = 1 - cur.y * 2;
    var worldX = ndcX * aspect * DIST * tanHalf;
    var worldY = ndcY * DIST * tanHalf;

    var angleY = (reduced ? 0.7 : time * 0.13) + pointerX * 0.26;
    var angleX = cur.tilt + (reduced ? 0 : Math.sin(time * 0.22) * 0.05 + pointerY * 0.17);
    var angleZ = reduced ? 0 : Math.sin(time * 0.17) * 0.04;

    var model = M.translate(worldX, worldY, 0);
    model = M.multiply(model, M.rotateX(angleX));
    model = M.multiply(model, M.rotateY(angleY));
    model = M.multiply(model, M.rotateZ(angleZ));
    model = M.multiply(model, M.scale(worldRadius));

    var projection = M.perspective((36 * Math.PI) / 180, aspect, 0.1, 100);
    viewProj = M.multiply(projection, M.translate(0, 0, -DIST));

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    var cA = cur.colors[0], cB = cur.colors[1], cC = cur.colors[2];

    /* Мягкое свечение позади объекта. */
    gl.useProgram(programs.glow);
    gl.depthMask(false);
    gl.disable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(glowU.uViewProj, false, viewProj);
    gl.uniform3f(glowU.uCenter, worldX, worldY, 0);
    gl.uniform1f(glowU.uRadius, baseRadius * scalePulse);
    gl.uniform3fv(glowU.uColorA, cA);
    gl.uniform3fv(glowU.uColorB, cB);
    gl.uniform3fv(glowU.uColorC, cC);
    gl.uniform1f(glowU.uGlow, cur.glow + cur.breath * 0.05);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(0);

    /* Основная форма. */
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.useProgram(programs.mesh);
    gl.bindBuffer(gl.ARRAY_BUFFER, meshUvBuffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, meshIndexBuffer);
    gl.uniformMatrix4fv(meshU.uModel, false, model);
    gl.uniformMatrix4fv(meshU.uViewProj, false, viewProj);
    gl.uniform1f(meshU.uTime, time);
    gl.uniform1f(meshU.uMorph, cur.morph);
    gl.uniform1f(meshU.uNoise, cur.noise);
    gl.uniform3fv(meshU.uColorA, cA);
    gl.uniform3fv(meshU.uColorB, cB);
    gl.uniform3fv(meshU.uColorC, cC);
    gl.uniform3fv(meshU.uCameraPos, cameraPos);
    gl.drawElements(gl.TRIANGLES, indexData.length, gl.UNSIGNED_SHORT, 0);
    gl.disableVertexAttribArray(0);

    /* Частицы вокруг формы. */
    gl.depthMask(false);
    gl.useProgram(programs.particles);
    gl.bindBuffer(gl.ARRAY_BUFFER, particleABuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, particleBBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, particleRandBuf);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(particleU.uModel, false, model);
    gl.uniformMatrix4fv(particleU.uViewProj, false, viewProj);
    gl.uniform1f(particleU.uTime, time);
    gl.uniform1f(particleU.uMorph, cur.morph);
    gl.uniform1f(particleU.uPointScale, Math.max(15, Math.min(vw, vh) * 0.026) * dpr);
    gl.uniform3fv(particleU.uColorA, cA);
    gl.uniform3fv(particleU.uColorB, cB);
    gl.uniform3fv(particleU.uColorC, cC);
    gl.uniform1f(particleU.uParticleAlpha, cur.particles);
    gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);
    gl.disableVertexAttribArray(0);
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
    gl.depthMask(true);
  }

  /* ------------------------------------------------------------------ */
  /* Цикл                                                                */
  /* ------------------------------------------------------------------ */

  var raf = 0;
  var lastFrame = performance.now();
  var startedAt = performance.now();

  function frame(now) {
    raf = requestAnimationFrame(frame);
    var reduced = reduceMotion.matches;
    if (reduced && !dirty) return;

    var dt = clamp((now - lastFrame) / 1000, 0.001, 0.05);
    lastFrame = now;
    var time = reduced ? 2.4 : (now - startedAt) / 1000;

    var targetPX = pointerTargetX;
    var targetPY = pointerTargetY;
    if (reduced) {
      pointerX = 0;
      pointerY = 0;
    } else {
      var p = 1 - Math.exp(-dt * 4.2);
      pointerX += (targetPX - pointerX) * p;
      pointerY += (targetPY - pointerY) * p;
    }

    update(dt, reduced);
    draw(time, reduced);
    dirty = false;
  }

  function setDirty() {
    dirty = true;
  }

  window.addEventListener('scroll', setDirty, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('orientationchange', resize);

  window.addEventListener('pointermove', function (event) {
    if (reduceMotion.matches) return;
    if (event.pointerType === 'touch') return;
    pointerTargetX = clamp((event.clientX / vw) * 2 - 1, -1, 1);
    pointerTargetY = clamp((event.clientY / vh) * 2 - 1, -1, 1);
  }, { passive: true });
  window.addEventListener('pointerleave', function () {
    pointerTargetX = 0;
    pointerTargetY = 0;
  });

  document.addEventListener('visibilitychange', function () {
    lastFrame = performance.now();
    dirty = true;
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      measure();
      dirty = true;
    }).catch(function () {});
  }
  window.addEventListener('load', function () {
    measure();
    dirty = true;
  });

  if ('ResizeObserver' in window) {
    var roRaf = 0;
    var ro = new ResizeObserver(function () {
      if (roRaf) return;
      roRaf = requestAnimationFrame(function () {
        roRaf = 0;
        measure();
        dirty = true;
      });
    });
    ro.observe(document.body);
  }

  resize();
  initCurrent();
  raf = requestAnimationFrame(frame);

  window.CompassScene = {
    setMood: function (palette) {
      if (!palette || palette.length < 3) return;
      moodColors = palette.map(hexToRgb);
      dirty = true;
    },
    setBreath: function (wave) {
      breathTarget = clamp(Number(wave) || 0, 0, 1);
      dirty = true;
    },
    refresh: function () {
      resize();
      gl.disable(gl.DEPTH_TEST);
    },
    debug: function () {
      return {
        scrollY: window.scrollY,
        scrollCenters: centers.slice(),
        state: cur ? {
          x: cur.x,
          y: cur.y,
          diameter: cur.diameter,
          morph: cur.morph,
          tilt: cur.tilt,
          colors: cur.colors.map(function (c) { return c.slice(); })
        } : null,
        viewport: { width: vw, height: vh, dpr: dpr }
      };
    }
  };
})();
