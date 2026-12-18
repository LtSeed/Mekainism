// The interactive drivetrain and the camera for the short film share this geometry.
(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  const { sin, cos, hypot } = Math;
  const silver = 0, steel = 1, graphite = 2, orange = 3, black = 4, chrome = 5, gold = 6;
  const polar = (r, a, z) => [r * cos(a), r * sin(a), z];
  function around(n, fn) {
    for (let i = 0; i < n; i++) fn(i * TAU / n, i);
  }

  // Unwrap surfaces along their sharp edges. Retain the feature lines separately
  // so the drawing mode doesn't expose triangulation or the curved face tessellation.
  class Surface {
    points = [];
    faces = [];
    edges = [];

    vertex(p, n, mat) {
      this.points.push(...p, ...n, mat);
    }

    // Join two loops of equal length with ruled faces.
    strip(a, b, material, smooth = true, edge = true, ribs = 0) {
      const length = a.length - 1;
      const normals = [];
      for (let i = 0; i < length; i++) {
        const [x,y,z] = a[i+1].map((v,j) => v - a[i][j]);
        const [u,v,w] = b[i].map((t,j) => t - a[i][j]);
        const n = [y*w-z*v, z*u-x*w, x*v-y*u];
        const l = hypot(...n) || 1;
        normals.push(n.map(t => t/l));
      }
      const normal = i => smooth ? normals[i % length].map((v,j) =>
        v + normals[(i + length-1) % length][j]) : normals[i];
      for (let i = 0; i < length; i++) {
        const k = this.points.length / 7;
        const n = normal(i), m = smooth ? normal(i+1) : n;
        this.vertex(a[i], n, material);
        this.vertex(a[i+1], m, material);
        this.vertex(b[i], n, material);
        this.vertex(b[i+1], m, material);
        this.faces.push(k,k+1,k+2,k+2,k+1,k+3);
        if (edge) this.edges.push(k,k+1);
        if (ribs && i % ribs === 0) this.edges.push(k,k+2);
      }
    }

    // Profiles are (radius, axial position[, material for outgoing face]).
    turn(mat, profile, x = 0, y = 0, count = 128) {
      const loops = profile.map(([r,z]) => Array.from({length:count+1}, (_,i) =>
        [x + r*cos(TAU*i/count), y + r*sin(TAU*i/count), z]));
      for (let j = 0; j < profile.length; j++) {
        this.strip(loops[j],loops[(j+1)%loops.length],profile[j][2] ?? mat,
          count > 8,true,count <= 8 ? 1 : count/4);
      }
    }

    ring(mat, inner, outer, z, width, bevel, x = 0, y = 0, count = 128) {
      const h = z+width, d = bevel;
      this.turn(mat, [[inner,z+d],[inner+d,z],[outer-d,z],[outer,z+d],
        [outer,h-d],[outer-d,h],[inner+d,h],[inner,h-d]], x,y,count);
    }

    // The web consists of annular sectors, each surrounding a chamfered through hole.
    web(mat, ri, ro, z, h, n, radius, pitch) {
      around(n, angle => {
        const angles = [];
        const outer = [];
        const append = (r,a) => {
          const x = r*cos(a), y = r*sin(a);
          angles.push(Math.atan2(y,x-pitch) + angle);
          outer.push(polar(r, a+angle, z));
        };
        const half = Math.PI/n;
        for (let i=0;i<20;i++) append(ro,half*(i/10-1));
        for (let i=0;i<12;i++) append(ro-(ro-ri)*i/12,half);
        for (let i=0;i<20;i++) append(ri,half*(1-i/10));
        for (let i=0;i<=12;i++) append(ri+(ro-ri)*i/12,-half);
        const rim = (r,d) => angles.map(a =>
          [pitch*cos(angle)+r*cos(a),pitch*sin(angle)+r*sin(a),d]);
        const front = rim(radius+.48,z+h), back = rim(radius+.48,z);
        const inside = rim(radius,z+.48), exit = rim(radius,z+h-.48);
        this.strip(back,outer,mat,true);
        this.strip(inside,back,mat);
        this.strip(exit,inside,steel);
        this.strip(front,exit,mat);
        this.strip(front,outer.map(([x,y])=>[x,y,z+h]),mat);
      });
    }
  }

  function rotor(teeth, holes) {
    const mesh = new Surface();
    const flank = [[0,39],[.10,39],[.145,39.24],[.20,41.1],[.255,42.55],
      [.33,44],[.36,44.18],[.64,44.18],[.67,44],[.745,42.55],
      [.80,41.1],[.855,39.24],[.90,39]];
    function loop(z, inset, root) {
      const points = [];
      around(teeth,a=>{
        for (const [t,r] of flank) points.push(polar(root || r-inset,a+t*TAU/teeth+z*.0085,z));
      });
      return [...points,points[0]];
    }
    let previous = loop(-8,0,35);
    for (const [z,d,root] of [[-8,.48],[-7.48,0],[-4,0],[0,0],[4,0],[7.48,0],[8,.48],[8,0,35]]) {
      const row = loop(z,d,root);
      const sharp = Math.abs(z) >= 7.48;
      mesh.strip(previous,row,orange,false,sharp,sharp ? 0 : 1);
      previous = row;
    }
    mesh.turn(orange,[[35,-8],[35,8],[34.2,7.2],[34.2,5],[33.6,4.4],
      [33.6,-4.4],[34.2,-5],[34.2,-7.2]]);
    mesh.web(orange,15.4,33.6,-4.4,8.8,holes,Math.min(7,53/holes),24.5);
    mesh.turn(orange,[[15.4,4.4],[14.8,5],[14.8,9.6],[14.4,10],[11,10],
      [10,9],[10,-9],[11,-10],[14.4,-10],[14.8,-9.6],[14.8,-5],[15.4,-4.4]]);
    mesh.ring(steel,10,12.6,9.96,.72,.16);
    return mesh;
  }

  function flange() {
    const part = new Surface();
    part.turn(graphite,[[17,-35],[38,-35],[39,-34],[39,-31],[37,-30.4],
      [37,-21],[39,-20],[39,-19],[40.5,-18.5],[40.5,-13],[39.5,-12],
      [30,-12],[29,-13],[29,-15],[27,-15],[27,-16],[18,-16],[17,-17]]);
    for (let i=0;i<4;i++) part.ring(i===3 ? orange : steel,36.9,39,-30+i*2.3,1.28,.25);
    part.ring(silver,29.5,40.45,-12.95,1.7,.45);
    part.ring(black,19,28.9,-15.2,1,.28);
    part.ring(steel,10,19,-29,16,.84);
    part.ring(chrome,11,17,-13.2,.7,.2);
    around(12, a=>{
      const [x,y] = polar(35,a,0);
      part.ring(black,2.7,3.84,-11.25,.45,.12,x,y,36);
      part.ring(steel,1.48,3.23,-11.27,2.32,.32,x,y,36);
      part.turn(black,[[.01,-10.3],[1.82,-10.3],[1.82,-8.93],[.01,-8.93]],x,y,6);
      part.ring(graphite,1.52,1.86,-9.1,.23,.06,x,y,6);
    });
    return part;
  }

  function races() {
    const ring = new Surface(), center = new Surface(), balls = new Surface();
    ring.turn(silver,[[24,12],[28.3,12],[29,12.7],[29,24.3],[28.3,25],
      [24.5,25],[24,24.5],[24,21.4],[25,20],[25,17],[24,15.6]]);
    ring.ring(graphite,25.1,25.45,24.97,.1,.03);
    ring.ring(steel,27.85,28.1,24.97,.1,.03);
    center.ring(silver,10,15,12,13,.56);
    center.ring(steel,13.5,14,24.98,.1,.04);
    balls.ring(gold,15.3,23.8,15.2,1.3,.38);
    around(12, a=>{
      const [x,y] = polar(19.5,a,0);
      const latitudes = Array.from({length:25},(_,i) =>
        [4.5*sin(Math.PI*(i+.001)/24.002),18.5+4.5*cos(Math.PI*(i+.001)/24.002)]);
      const start = balls.points.length;
      balls.turn(chrome,latitudes,x,y,32);
      for (let i=start;i<balls.points.length;i+=7) {
        balls.points[i+3] = balls.points[i]-x;
        balls.points[i+4] = balls.points[i+1]-y;
        balls.points[i+5] = balls.points[i+2]-18.5;
      }
      const [u,v] = polar(19.5,a+TAU/24,0);
      balls.ring(gold,.15,1.75,16.5,4.8,.28,u,v,18);
      balls.ring(steel,.05,.78,21.26,.2,.06,u,v,14);
    });
    return [ring,center,balls];
  }

  function spindle() {
    const shaft = new Surface();
    shaft.turn(silver,[[.01,-34],[9.3,-34],[10,-33.3],[10,25],[14,25],[14.6,25.6],
      [14.6,28.5],[14.1,29],[10.4,29],[10,29.4],[10,32],[9.6,32.4],
      [9.6,34],[10,34.4],[10,49],[9,50],[4,50],[3.4,49.4,black],[3.4,39,black],[.01,39]]);
    shaft.ring(black,9.55,9.72,32.5,1.4,.08);
    shaft.ring(steel,6.9,7.15,49.97,.1,.03);
    around(8,a=>{
      const [x,y] = polar(12.3,a,0);
      shaft.ring(black,.01,1.03,28.98,.1,.03,x,y,18);
    });
    return shaft;
  }
const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in float material;
    uniform mat3 view;
    uniform mat3 spin;
    uniform float shift, span, aspect;
    uniform vec2 pan;
    out vec3 vNormal, local, eye;
    flat out int id;
    void main(){
      local = position;
      eye = view * (spin * position + vec3(0.,0.,shift));
      vNormal = view * spin * normal;
      id = int(material);
      gl_Position = vec4((eye.xy-pan) * vec2(1., aspect) * 2./span, -eye.z/160., 1.);
    }`;

  const surface = `#version 300 es
    precision highp float;
    in vec3 local, vNormal, eye;
    flat in int id;
    uniform int mode;
    out vec4 color;

    float hash(vec2 p) {
      vec3 s = fract(p.xyx * vec3(.1031,.1030,.0973));
      s += dot(s,s.yzx+33.33);
      return fract((s.x+s.y)*s.z);
    }
    float strip(float z, float w, float soft) {
      return 1. - smoothstep(w, w+soft, abs(z));
    }
    void main() {
      vec3 n = normalize(vNormal);
      if (n.z < 0.) n = -n;
      float r = length(local.xy);
      vec2 radial = local.xy/max(.001,r);
      // Angular sheen of the turned faces, plus fine circular machining marks.
      float grain = hash(gl_FragCoord.xy) - .5;
      float lathe = hash(vec2(floor(18.*r),floor(3.*local.z))) - .5;
      vec3 v = normalize(vec3(-eye.xy*.0028,1.));
      vec3 refl = reflect(-v,n);
      float brush = abs(dot(radial,vec2(.91,.415)));
      float shine = pow(brush,8.)*.43 + pow(brush,70.)*.34 + pow(1.-brush,3.)*.18;
      float rough = id==5 ? .025 : .11;
      float panels = .92*strip(refl.y-.72,.12,rough+.13)
        + .78*strip(refl.y+.63,.035,rough)
        + .65*strip(refl.x+.77,.04,rough)
        + .72*strip(refl.x-.6,.14,rough)
        + .42*strip(refl.y-.23,.045,rough);
      float fill = .49 + .42*n.y - .14*n.x;
      float spec = panels*.68 + shine*.87;
      float rim = pow(1.-n.z,4.);
      float l = .085 + fill*.52 + spec*.76 + rim*.32;
      vec3 metal = vec3(.95,.98,1.04);
      vec3 tint = metal*l;
      if(id==1) tint *= .63;
      if(id==2) tint *= .38;
      if(id==3) {
        tint = vec3(1.,.289,.018)*(.54+.68*fill+.46*spec)
             + vec3(.54,.42,.38)*(max(0.,l-.78)+rim*.48);
      }
      if(id==4) tint = vec3(.026+.13*l);
      if(id==5) tint = metal*(.105+.53*fill+panels*.86+rim*.43);
      if(id==0 && r > 29.8 && r < 32. && abs(local.z+11.25)<.02) {
        float tick = atan(local.y,local.x)*38.197;
        if (fract(tick)<.16 && (r<30.8 || fract(tick*.1)<.1)) tint *= .38;
      }
      if(id==6) tint = vec3(1.,.61,.26)*l;
      tint += (grain*.063 + lathe*.047) * (id==4 ? .3 : 1.);
      if(mode==1) tint = vec3(.055,.066,.079)+tint*.1;
      if(mode==2) tint = id==3 ? vec3(1.,.46,.13) : vec3(.73,.80,.88);
      color = vec4(tint,1.);
    }`;

  const quad = `#version 300 es
    out vec2 uv;
    void main(){
      uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
      gl_Position = vec4(uv*2.-1.,0.,1.);
    }`;
  const shade = `#version 300 es
    precision highp float;
    uniform highp sampler2D scene, depth;
    uniform float span;
    in vec2 uv;
    out vec4 color;
    void main(){
      color = texture(scene,uv);
      if(color.a==0.) return;
      float z = texture(depth,uv).r;
      vec2 texel = 1./vec2(textureSize(scene,0));
      vec2 axis = vec2(1.,0.);
      float block = 0.;
      // Depth in model units. Reject distant foreground surfaces across an air gap.
      for(int i=0; i<24; i++){
        float s = (float(i)+1.)/24.;
        vec2 off = axis * (1.+s*s*9./(span*texel.x));
        float delta = (z-texture(depth,uv+texel*off).r)*320.;
        block += smoothstep(.15+s,1.+2.*s,delta)*(1.-smoothstep(8.,26.,delta));
        axis = mat2(-.7374,.6755,-.6755,-.7374)*axis;
      }
      color.rgb *= max(.34,1.-block*.061);
    }`;

  function program(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [kind, src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    return p;
  }

  function upload(gl, mesh, offset, rate) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const data = gl.createBuffer(), indices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,data);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.points),gl.STATIC_DRAW);
    for (let i=0;i<3;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2 ? 1 : 3,gl.FLOAT,false,28,i*12);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(mesh.faces.concat(mesh.edges)),gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, offset, rate, faces:mesh.faces.length, lines:mesh.edges.length,
      dispose() {
        gl.deleteBuffer(data);
        gl.deleteBuffer(indices);
        gl.deleteVertexArray(vao);
      }
    };
  }

  function target(gl, slot, attachment) {
    gl.activeTexture(gl.TEXTURE0 + slot);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,t,0);
    return (w,h) => {
      gl.activeTexture(gl.TEXTURE0 + slot);
      if (slot === 0) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      else gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    };
  }

  class Drive {
    constructor(gl) {
      this.gl = gl;
      this.part = program(gl,vertex,surface);
      this.post = program(gl,quad,shade);
      gl.useProgram(this.post);
      gl.uniform1i(gl.getUniformLocation(this.post,'depth'),1);
      this.fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);
      this.color = target(gl,0,gl.COLOR_ATTACHMENT0);
      this.depth = target(gl,1,gl.DEPTH_ATTACHMENT);
      const [outer,inner,cage] = races();
      this.parts = {
        housing: upload(gl,flange(),-46,0),
        rim: upload(gl,outer,28,0),
        race: upload(gl,inner,28,1),
        balls: upload(gl,cage,28,.5*(1-4.5/19.5)),
        shaft: upload(gl,spindle(),57,1)
      };
    }

    draw({yaw=.91, roll=.47, spin=0, spread=1, wire=false, teeth=32, holes=6,
      span, pan=[0,8*spread], only} = {}) {
      const gl = this.gl, w = gl.canvas.width, h = gl.canvas.height;
      if (teeth!==this.teeth || holes!==this.holes) {
        this.parts.gear?.dispose();
        this.parts.gear = upload(gl,rotor(teeth,holes),0,1);
        this.teeth = teeth;
        this.holes = holes;
      }
      if (w!==this.w || h!==this.h) {
        this.color(w,h);
        this.depth(w,h);
        this.w=w;
        this.h=h;
      }
      gl.viewport(0,0,w,h);
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(this.part);
      const loc = name=>gl.getUniformLocation(this.part,name);
      const a = cos(yaw), b = sin(yaw), c = cos(roll), d = sin(roll);
      const view = [a*c,a*d,b,-d,c,0,-b*c,-b*d,a];
      const width = span ?? Math.max(122+62*spread,(103+27*spread)*w/h);
      gl.uniformMatrix3fv(loc('view'),false,view);
      gl.uniform1f(loc('aspect'),w/h);
      gl.uniform1f(loc('span'),width);
      gl.uniform2fv(loc('pan'),pan);
      for (const mode of wire ? [1,2] : [0]) {
        if (mode===1) {
          gl.enable(gl.POLYGON_OFFSET_FILL);
          gl.polygonOffset(1,1);
        } else gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.uniform1i(loc('mode'),mode);
        for (const [key,part] of Object.entries(this.parts)) {
          if (only && !only.includes(key)) continue;
          const t = spin*part.rate;
          gl.uniformMatrix3fv(loc('spin'),false,[cos(t),sin(t),0,-sin(t),cos(t),0,0,0,1]);
          gl.uniform1f(loc('shift'),part.offset*spread);
          gl.bindVertexArray(part.vao);
          if (mode===2) gl.drawElements(gl.LINES,part.lines,gl.UNSIGNED_INT,part.faces*4);
          else gl.drawElements(gl.TRIANGLES,part.faces,gl.UNSIGNED_INT,0);
        }
      }
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(this.post);
      gl.uniform1f(gl.getUniformLocation(this.post,'span'),width);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  }
  window.Drive = Drive;
})();
