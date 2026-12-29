/* ============================================================================
   محمّل glTF بسيط (gltf-min.js)
   ----------------------------------------------------------------------------
   بيقرا ملفات GLB (glTF 2.0) من غير أي مكتبة، ويرسمها WebGL1.
   اللي بيدعمه:
     - GLB (JSON + BIN chunks)
     - accessors / bufferViews / stride
     - POSITION / NORMAL / TEXCOORD_0
     - indices (unsigned short / int)
     - مواد: baseColorFactor + baseColorTexture (الصورة جوّه الملف)
     - شجرة nodes (matrix أو translation/rotation/scale)
     - سكينينج (JOINTS_0 / WEIGHTS_0) لحد 12 عظمة في الـshader
     - أنيميشن: translation / rotation / scale، استيفاء خطي
   اللي مش بيدعمه: morph targets، KHR_materials_*، درجات كاميرا، وأكتر من 12 عظمة.

   الاستخدام:
     var loader = new GLTF(gl);
     var model = await loader.load('assets/models/cars/car-kit/sedan.glb');
     loader.draw(model, matrix, { anim: 'walk', time: 1.2 });

   ملاحظة عن المقاييس: كل كيت في باك الأصول ليه مقياسه. سيدان كيت = ×1.8،
   مباني/شوارع كينِي = ×8، كاركترات كينِي المصغّرة = ×2.3.
   ============================================================================ */

function GLTF(gl) {
  this.gl = gl;
  this.progs = null;
  this.tmpMat = new Float32Array(16);
}

/* ------------------------------ ماتريكس ------------------------------ */
function gm_identity(o) {
  o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 0;
  o[4] = 0; o[5] = 1; o[6] = 0; o[7] = 0;
  o[8] = 0; o[9] = 0; o[10] = 1; o[11] = 0;
  o[12] = 0; o[13] = 0; o[14] = 0; o[15] = 1;
  return o;
}
function gm_mul(out, a, b) {
  for (var col = 0; col < 4; col++) {
    for (var row = 0; row < 4; row++) {
      out[col * 4 + row] =
        a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] +
        a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
    }
  }
  return out;
}
function gm_compose(out, t, q, s) {
  var x = q[0], y = q[1], z = q[2], w = q[3];
  var x2 = x + x, y2 = y + y, z2 = z + z;
  var xx = x * x2, xy = x * y2, xz = x * z2;
  var yy = y * y2, yz = y * z2, zz = z * z2;
  var wx = w * x2, wy = w * y2, wz = w * z2;
  var sx = s[0], sy = s[1], sz = s[2];
  out[0] = (1 - (yy + zz)) * sx;
  out[1] = (xy + wz) * sx;
  out[2] = (xz - wy) * sx;
  out[3] = 0;
  out[4] = (xy - wz) * sy;
  out[5] = (1 - (xx + zz)) * sy;
  out[6] = (yz + wx) * sy;
  out[7] = 0;
  out[8] = (xz + wy) * sz;
  out[9] = (yz - wx) * sz;
  out[10] = (1 - (xx + yy)) * sz;
  out[11] = 0;
  out[12] = t[0]; out[13] = t[1]; out[14] = t[2]; out[15] = 1;
  return out;
}
function gm_invert(out, m) {
  var a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  var a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  var a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  var a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
  var b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10;
  var b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
  var b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  var b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
  var b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31;
  var b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) return gm_identity(out);
  det = 1 / det;
  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
}

/* ------------------------------ شيدر ------------------------------ */
var GM_VS = [
  'attribute vec3 aPos;',
  'attribute vec3 aNormal;',
  'attribute vec2 aUV;',
  'attribute vec4 aJoints;',
  'attribute vec4 aWeights;',
  'uniform mat4 uMVP;',
  'uniform mat4 uModel;',
  'uniform mat4 uBones[12];',
  'uniform float uSkinned;',
  'varying vec3 vN;',
  'varying vec2 vUV;',
  'void main() {',
  '  vec4 pos = vec4(aPos, 1.0);',
  '  vec3 nrm = aNormal;',
  '  if (uSkinned > 0.5) {',
  '    mat4 skin = aWeights.x * uBones[int(aJoints.x)] +',
  '                aWeights.y * uBones[int(aJoints.y)] +',
  '                aWeights.z * uBones[int(aJoints.z)] +',
  '                aWeights.w * uBones[int(aJoints.w)];',
  '    pos = skin * pos;',
  '    nrm = mat3(skin) * aNormal;',
  '  }',
  '  vN = mat3(uModel) * nrm;',
  '  vUV = aUV;',
  '  gl_Position = uMVP * (uModel * pos);',
  '}'
].join('\n');

var GM_FS = [
  'precision mediump float;',
  'varying vec3 vN;',
  'varying vec2 vUV;',
  'uniform vec3 uColor;',
  'uniform sampler2D uTex;',
  'uniform float uUseTex;',
  'void main() {',
  '  vec3 base = uColor;',
  '  if (uUseTex > 0.5) base = texture2D(uTex, vUV).rgb;',
  '  vec3 n = normalize(vN);',
  '  vec3 sun = normalize(vec3(0.42, 0.80, -0.44));',
  '  vec3 fill = normalize(vec3(-0.50, 0.35, 0.60));',
  '  float d = max(dot(n, sun), 0.0);',
  '  float f = max(dot(n, fill), 0.0);',
  '  gl_FragColor = vec4(base * (0.62 + 0.50 * d + 0.26 * f), 1.0);',
  '}'
].join('\n');

GLTF.prototype._program = function () {
  if (this.progs) return this.progs;
  var gl = this.gl;
  function sh(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  var p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, GM_VS));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, GM_FS));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  this.progs = {
    p: p,
    aPos: gl.getAttribLocation(p, 'aPos'),
    aNormal: gl.getAttribLocation(p, 'aNormal'),
    aUV: gl.getAttribLocation(p, 'aUV'),
    aJoints: gl.getAttribLocation(p, 'aJoints'),
    aWeights: gl.getAttribLocation(p, 'aWeights'),
    uMVP: gl.getUniformLocation(p, 'uMVP'),
    uModel: gl.getUniformLocation(p, 'uModel'),
    uBones: gl.getUniformLocation(p, 'uBones'),
    uSkinned: gl.getUniformLocation(p, 'uSkinned'),
    uColor: gl.getUniformLocation(p, 'uColor'),
    uTex: gl.getUniformLocation(p, 'uTex'),
    uUseTex: gl.getUniformLocation(p, 'uUseTex')
  };
  return this.progs;
};

/* ------------------------------ قراءة GLB ------------------------------ */
function gm_accessor(json, bin, index) {
  var acc = json.accessors[index];
  var compSize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[acc.componentType];
  var numComp = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type];
  var Ctor = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[acc.componentType];

  var out = new Ctor(acc.count * numComp);
  if (acc.bufferView === undefined) return { data: out, numComp: numComp, count: acc.count, acc: acc };

  var bv = json.bufferViews[acc.bufferView];
  var stride = bv.byteStride || compSize * numComp;
  var base = (bv.byteOffset || 0) + (acc.byteOffset || 0);

  if (stride === compSize * numComp) {
    var view = new Ctor(bin, base, acc.count * numComp);
    out.set(view);
  } else {
    var dv = new DataView(bin);
    var getter = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[acc.componentType];
    for (var i = 0; i < acc.count; i++) {
      for (var c = 0; c < numComp; c++) {
        out[i * numComp + c] = dv[getter](base + i * stride + c * compSize, true);
      }
    }
  }
  return { data: out, numComp: numComp, count: acc.count, acc: acc };
}

GLTF.prototype._texture = function (json, bin, texIndex) {
  var gl = this.gl;
  var tex = json.textures[texIndex];
  var img = json.images[tex.source];
  var bv = json.bufferViews[img.bufferView];

  var glTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, glTex);
  // glTF بيحط أصل الـUV في أعلى الشمال، وWebGL بيقلب الصور، فبنقلبها هنا
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);   // glTF: أصل الـUV فوق على الشمال
  // 1×1 أبيض لحد ما الصورة تحمّل
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));

  var bytes = new Uint8Array(bin, bv.byteOffset || 0, bv.byteLength);
  var blob = new Blob([bytes], { type: img.mimeType || 'image/jpeg' });
  var url = URL.createObjectURL(blob);
  var image = new Image();
  image.onload = function () {
    gl.bindTexture(gl.TEXTURE_2D, glTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    var pot = (image.width & (image.width - 1)) === 0 && (image.height & (image.height - 1)) === 0;
    if (pot) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    URL.revokeObjectURL(url);
  };
  image.onerror = function () { URL.revokeObjectURL(url); };
  image.src = url;
  return glTex;
};

GLTF.prototype.load = function (url) {
  var self = this;
  return fetch(url).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
    return r.arrayBuffer();
  }).then(function (buf) {
    return self._parse(buf, url);
  });
};

GLTF.prototype._parse = function (buf, url) {
  var gl = this.gl;
  var dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('مش GLB: ' + url);
  var off = 12, json = null, bin = null;
  while (off < buf.byteLength) {
    var clen = dv.getUint32(off, true);
    var ctype = dv.getUint32(off + 4, true);
    off += 8;
    if (ctype === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off, clen)));
    else if (ctype === 0x004E4942) bin = buf.slice(off, off + clen);
    off += clen;
  }
  if (!json) throw new Error('مفيش JSON chunk: ' + url);

  var model = {
    url: url,
    json: json,
    nodes: [],
    meshes: [],
    skins: [],
    animations: {},
    textures: []
  };

  // نُسخ الـnodes مع TRS
  var i;
  for (i = 0; i < (json.nodes || []).length; i++) {
    var n = json.nodes[i];
    model.nodes.push({
      name: n.name || ('node' + i),
      children: n.children || [],
      t: n.translation ? n.translation.slice() : [0, 0, 0],
      r: n.rotation ? n.rotation.slice() : [0, 0, 0, 1],
      s: n.scale ? n.scale.slice() : [1, 1, 1],
      matrix: n.matrix ? new Float32Array(n.matrix) : null,
      mesh: (n.mesh !== undefined) ? n.mesh : -1,
      skin: (n.skin !== undefined) ? n.skin : -1,
      world: new Float32Array(16),
      parent: -1
    });
  }
  for (i = 0; i < model.nodes.length; i++) {
    var kids = model.nodes[i].children;
    for (var k = 0; k < kids.length; k++) model.nodes[kids[k]].parent = i;
  }

  // الصور/التكستشر
  for (i = 0; i < (json.textures || []).length; i++) {
    model.textures.push(this._texture(json, bin, i));
  }

  // المواد
  model.materials = (json.materials || []).map(function (m) {
    var pbr = m.pbrMetallicRoughness || {};
    return {
      color: pbr.baseColorFactor ? pbr.baseColorFactor.slice(0, 3) : [1, 1, 1],
      tex: (pbr.baseColorTexture && pbr.baseColorTexture.index !== undefined) ? pbr.baseColorTexture.index : -1
    };
  });

  // الميشات
  for (i = 0; i < (json.meshes || []).length; i++) {
    var mesh = json.meshes[i];
    var prims = [];
    for (var p = 0; p < mesh.primitives.length; p++) {
      var prim = mesh.primitives[p];
      var attrs = prim.attributes;
      var pos = gm_accessor(json, bin, attrs.POSITION);
      var nrm = attrs.NORMAL !== undefined ? gm_accessor(json, bin, attrs.NORMAL) : null;
      var uv = attrs.TEXCOORD_0 !== undefined ? gm_accessor(json, bin, attrs.TEXCOORD_0) : null;
      var jnt = attrs.JOINTS_0 !== undefined ? gm_accessor(json, bin, attrs.JOINTS_0) : null;
      var wgt = attrs.WEIGHTS_0 !== undefined ? gm_accessor(json, bin, attrs.WEIGHTS_0) : null;
      var idx = prim.indices !== undefined ? gm_accessor(json, bin, prim.indices) : null;

      var g = {
        count: idx ? idx.count : pos.count,
        pos: pos.data,
        nrm: nrm ? nrm.data : null,
        uv: uv ? uv.data : null,
        joints: jnt ? jnt.data : null,
        weights: wgt ? wgt.data : null,
        idx: idx ? idx.data : null,
        material: prim.material !== undefined ? prim.material : -1,
        vbo: {}, indexBuffer: null, indexType: gl.UNSIGNED_SHORT
      };

      g.vbo.pos = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.pos);
      gl.bufferData(gl.ARRAY_BUFFER, g.pos, gl.STATIC_DRAW);

      if (g.nrm) {
        g.vbo.nrm = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.nrm);
        gl.bufferData(gl.ARRAY_BUFFER, g.nrm, gl.STATIC_DRAW);
      }
      if (g.uv) {
        g.vbo.uv = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.uv);
        gl.bufferData(gl.ARRAY_BUFFER, g.uv, gl.STATIC_DRAW);
      }
      if (g.joints) {
        g.jointType = (g.joints instanceof Uint16Array) ? gl.UNSIGNED_SHORT : gl.UNSIGNED_BYTE;
        g.vbo.joints = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.joints);
        gl.bufferData(gl.ARRAY_BUFFER, g.joints, gl.STATIC_DRAW);
      }
      if (g.weights) {
        g.vbo.weights = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.weights);
        gl.bufferData(gl.ARRAY_BUFFER, g.weights, gl.STATIC_DRAW);
      }
      if (g.idx) {
        // WebGL1 مابيدعمش Uint32 إلا بامتداد، فبنحوّل لـUint16 لو الأرقام صغيرة
        if (g.idx instanceof Uint8Array) {
          g.idx = new Uint16Array(g.idx);   // WebGL مابيرسمش indices بـUint8
        }
        if (g.idx instanceof Uint32Array) {
          var maxIdx = 0;
          for (var mi = 0; mi < g.idx.length; mi++) if (g.idx[mi] > maxIdx) maxIdx = g.idx[mi];
          if (maxIdx < 65536) {
            g.idx = new Uint16Array(g.idx);
          } else if (!gl.getExtension('OES_element_index_uint')) {
            throw new Error('الموديل فيه أكتر من 65535 رأس ومحتاج OES_element_index_uint');
          }
        }
        g.indexBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.indexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW);
        g.indexType = (g.idx instanceof Uint32Array) ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      }
      prims.push(g);
    }
    model.meshes.push(prims);
  }

  // السكينات
  for (i = 0; i < (json.skins || []).length; i++) {
    var skin = json.skins[i];
    var ibm = skin.inverseBindMatrices !== undefined ? gm_accessor(json, bin, skin.inverseBindMatrices).data : null;
    model.skins.push({
      joints: skin.joints.slice(),
      ibm: ibm,
      boneIndex: {}   // nodeIndex -> bone slot
    });
    for (var b = 0; b < skin.joints.length; b++) model.skins[i].boneIndex[skin.joints[b]] = b;
  }

  // الأنيميشن
  for (i = 0; i < (json.animations || []).length; i++) {
    var anim = json.animations[i];
    var channels = [];
    for (var c = 0; c < anim.channels.length; c++) {
      var ch = anim.channels[c];
      var smp = anim.samplers[ch.sampler];
      var times = gm_accessor(json, bin, smp.input).data;
      var values = gm_accessor(json, bin, smp.output).data;
      channels.push({
        node: ch.target.node,
        path: ch.target.path,
        times: times,
        values: values,
        numComp: (ch.target.path === 'rotation') ? 4 : 3
      });
    }
    model.animations[anim.name || ('anim' + i)] = channels;
  }

  return model;
};

/* ------------------------- الأنيميشن والشجرة ------------------------- */
GLTF.prototype._applyAnim = function (model, name, time) {
  var chans = model.animations[name];
  if (!chans) return false;

  // رجّع كل الـnodes لأصلها قبل ما نطبّق الأنيميشن
  for (var i = 0; i < model.nodes.length; i++) {
    var n = model.nodes[i];
    if (!n._rest) n._rest = { t: n.t.slice(), r: n.r.slice(), s: n.s.slice() };
    n.t = n._rest.t.slice();
    n.r = n._rest.r.slice();
    n.s = n._rest.s.slice();
  }

  for (var c = 0; c < chans.length; c++) {
    var ch = chans[c];
    var node = model.nodes[ch.node];
    if (!node) continue;
    var times = ch.times;
    var n = ch.numComp;

    // دور على الفريمين اللي حوالين الوقت ده
    var t0 = 0, t1 = times.length - 1;
    if (time <= times[0]) { t0 = 0; t1 = 0; }
    else if (time >= times[times.length - 1]) { t0 = times.length - 1; t1 = t0; }
    else {
      var lo = 0, hi = times.length - 1;
      while (hi - lo > 1) {
        var mid = (lo + hi) >> 1;
        if (times[mid] <= time) lo = mid; else hi = mid;
      }
      t0 = lo; t1 = hi;
    }

    var a = t0 * n, b = t1 * n;
    var f = (t1 === t0) ? 0 : (time - times[t0]) / (times[t1] - times[t0]);
    var out = new Array(n);
    for (var k = 0; k < n; k++) out[k] = ch.values[a + k] + (ch.values[b + k] - ch.values[a + k]) * f;

    if (ch.path === 'rotation') {
      // slerp تقريبي (nlerp) للكواتيرنيون
      var d = out[0] * ch.values[a] + out[1] * ch.values[a + 1] + out[2] * ch.values[a + 2] + out[3] * ch.values[a + 3];
      if (d < 0) { for (k = 0; k < 4; k++) out[k] = -out[k]; }
      var len = Math.sqrt(out[0] * out[0] + out[1] * out[1] + out[2] * out[2] + out[3] * out[3]) || 1;
      node.r = [out[0] / len, out[1] / len, out[2] / len, out[3] / len];
    } else if (ch.path === 'translation') {
      node.t = out;
    } else if (ch.path === 'scale') {
      node.s = out;
    }
  }
  return true;
};

GLTF.prototype._worldMatrices = function (model) {
  for (var i = 0; i < model.nodes.length; i++) {
    var n = model.nodes[i];
    if (n.matrix) {
      n.local = n.matrix;
    } else {
      if (!n.local) n.local = new Float32Array(16);
      gm_compose(n.local, n.t, n.r, n.s);
    }
    if (n.parent < 0) {
      n.world.set(n.local);
    } else {
      gm_mul(n.world, model.nodes[n.parent].world, n.local);
    }
  }
};

/* ------------------------------ الرسم ------------------------------ */
/* draw(model, options)
   options: {
     matrix: mat4 في العالم,  anim: 'walk', time: 1.2,
     scale: 1, offset: [x,y,z], yaw: radians
   }
*/
GLTF.prototype.draw = function (model, viewProj, options) {
  var gl = this.gl;
  var prog = this._program();
  gl.useProgram(prog.p);

  options = options || {};
  var anim = options.anim || null;
  var time = options.time || 0;

  if (anim && model.animations[anim]) this._applyAnim(model, anim, time);
  this._worldMatrices(model);

  // مصفوفة التحويل اللي الكائن بيتحط بيها في العالم
  var world = new Float32Array(16);
  var trs = new Float32Array(16);
  var yawQ = [0, Math.sin((options.yaw || 0) / 2), 0, Math.cos((options.yaw || 0) / 2)];   // دوران حول Y
  var sc = options.scale === undefined ? 1 : options.scale;
  var off = options.offset || [0, 0, 0];
  gm_compose(world, off, yawQ, [sc, sc, sc]);

  var mvp = new Float32Array(16);
  var modelMat = new Float32Array(16);

  // ارسم كل node فيه ميش
  for (var i = 0; i < model.nodes.length; i++) {
    var node = model.nodes[i];
    if (node.mesh < 0) continue;

    gm_mul(modelMat, world, node.world);
    gm_mul(mvp, viewProj, modelMat);
    gl.uniformMatrix4fv(prog.uMVP, false, mvp);
    gl.uniformMatrix4fv(prog.uModel, false, modelMat);

    // السكينينج
    var skinned = 0;
    if (node.skin >= 0 && model.skins[node.skin]) {
      var skin = model.skins[node.skin];
      var bones = new Float32Array(16 * 12);
      var invNodeWorld = gm_invert(new Float32Array(16), node.world);
      var tmp = new Float32Array(16);
      for (var b = 0; b < skin.joints.length && b < 12; b++) {
        var jointNode = model.nodes[skin.joints[b]];
        gm_mul(tmp, invNodeWorld, jointNode.world);
        if (skin.ibm) {
          var ibm = new Float32Array(16);
          for (var q = 0; q < 16; q++) ibm[q] = skin.ibm[b * 16 + q];
          gm_mul(tmp, tmp, ibm);
        }
        for (var q2 = 0; q2 < 16; q2++) bones[b * 16 + q2] = tmp[q2];
      }
      gl.uniformMatrix4fv(prog.uBones, false, bones);
      skinned = 1;
    }
    gl.uniform1f(prog.uSkinned, skinned);

    var prims = model.meshes[node.mesh];
    for (var p = 0; p < prims.length; p++) {
      var g = prims[p];
      var mat = g.material >= 0 ? model.materials[g.material] : { color: [1, 1, 1], tex: -1 };

      gl.uniform3fv(prog.uColor, mat.color);
      if (mat.tex >= 0 && model.textures[mat.tex]) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, model.textures[mat.tex]);
        gl.uniform1i(prog.uTex, 0);
        gl.uniform1f(prog.uUseTex, 1);
      } else {
        gl.uniform1f(prog.uUseTex, 0);
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.pos);
      gl.enableVertexAttribArray(prog.aPos);
      gl.vertexAttribPointer(prog.aPos, 3, gl.FLOAT, false, 0, 0);

      if (g.vbo.nrm) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.nrm);
        gl.enableVertexAttribArray(prog.aNormal);
        gl.vertexAttribPointer(prog.aNormal, 3, gl.FLOAT, false, 0, 0);
      } else {
        gl.disableVertexAttribArray(prog.aNormal);
        gl.vertexAttrib3f(prog.aNormal, 0, 1, 0);
      }

      if (g.vbo.uv) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.uv);
        gl.enableVertexAttribArray(prog.aUV);
        gl.vertexAttribPointer(prog.aUV, 2, gl.FLOAT, false, 0, 0);
      } else {
        gl.disableVertexAttribArray(prog.aUV);
        gl.vertexAttrib2f(prog.aUV, 0, 0);
      }

      if (g.vbo.joints && g.vbo.weights && skinned) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.joints);
        gl.enableVertexAttribArray(prog.aJoints);
        gl.vertexAttribPointer(prog.aJoints, 4, g.jointType || gl.UNSIGNED_BYTE, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo.weights);
        gl.enableVertexAttribArray(prog.aWeights);
        gl.vertexAttribPointer(prog.aWeights, 4, gl.FLOAT, false, 0, 0);
      } else {
        gl.disableVertexAttribArray(prog.aJoints);
        gl.disableVertexAttribArray(prog.aWeights);
        gl.vertexAttrib4f(prog.aJoints, 0, 0, 0, 0);
        gl.vertexAttrib4f(prog.aWeights, 1, 0, 0, 0);
      }

      if (g.indexBuffer) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.indexBuffer);
        gl.drawElements(gl.TRIANGLES, g.count, g.indexType, 0);
      } else {
        gl.drawArrays(gl.TRIANGLES, 0, g.count);
      }
    }
  }
};

/* أبعاد الموديل في وحداته الأصلية (عشان تحسب المضاعف) */
GLTF.prototype.bounds = function (model) {
  var min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (var i = 0; i < model.json.accessors.length; i++) {
    var acc = model.json.accessors[i];
    if (!acc.min || acc.min.length !== 3) continue;
    for (var k = 0; k < 3; k++) {
      if (acc.min[k] < min[k]) min[k] = acc.min[k];
      if (acc.max[k] > max[k]) max[k] = acc.max[k];
    }
  }
  return { min: min, max: max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] };
};
