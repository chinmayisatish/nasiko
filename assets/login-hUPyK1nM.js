import{r as e}from"./rolldown-runtime-XKyaHtl9.js";import{t}from"./zod-erXNQRkc.js";import{At as n,Ct as r,D as i,E as a,St as o,_t as s,bt as c,c as l,ct as u,ft as d,gt as f,ht as p,j as m,lt as h,mt as g,pt as _,r as v,st as y,u as b,ut as x,wt as S,zt as C}from"./index-BSaDStDL.js";import{t as ee}from"./arrow-right-FyZBZjrf.js";import{t as w}from"./circle-alert-C0VwmimZ.js";import{n as te,t as ne}from"./eye-BHJtzT_w.js";import{t as re}from"./useLocation-7sJdfX-4.js";import{t as ie}from"./useNavigate-DPrpe281.js";import{t as T}from"./react-BZk3575t.js";import{o as ae}from"./index.esm-CpVa4tdy.js";import{M as E}from"./api-8L8n-fAl.js";import{h as D,p as O,u as k,y as A}from"./search-nOrJNfBw.js";import{t as j}from"./button-BhJJGdKA.js";import{a as oe,i as M,o as N,t as se}from"./field-TCFsIQnj.js";import{t as ce}from"./input-BFBy7R3P.js";import{i as le,n as ue,r as de,t as fe}from"./input-group-BXXSfmAc.js";import{t as pe}from"./spinner-BNnbKZ0O.js";import{t as P}from"./copy-BsZOai3L.js";import{t as me}from"./compiler-runtime-QZYO18c0.js";import{r as F,t as I,u as he}from"./client-XpI9jxK9.js";import{t as L}from"./jsx-runtime-LKYXHABd.js";import{t as R}from"./use-reduced-motion-DnjqIYFb.js";import{t as z}from"./motion-DabVWVC6.js";import{t as B}from"./NasikoMark-Dfouid86.js";import{i as V,t as ge}from"./auth-DOTegRJ2.js";var H=e(T(),1),U=me(),W=`/__nasiko/local/reset`,G=D({desktop:O(!0),resettable:k()});async function K(){try{let e=G.safeParse(await F(`${W}/state`));return e.success&&e.data.resettable}catch{return!1}}var q=null;function J(){return q??=K(),q}var Y=L();function X(){let e=(0,U.c)(1);if(!(0,H.use)(J()))return null;let t;return e[0]===Symbol.for(`react.memo_cache_sentinel`)?(t=(0,Y.jsxs)(`p`,{className:`mt-4 text-center text-sm text-muted-foreground`,children:[(0,Y.jsx)(`a`,{href:W,className:`font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground`,children:P.forgotPassword.link}),` `,P.forgotPassword.lead]}),e[0]=t):t=e[0],t}function _e(){let e=(0,U.c)(1),t;return e[0]===Symbol.for(`react.memo_cache_sentinel`)?(t=(0,Y.jsx)(H.Suspense,{fallback:null,children:(0,Y.jsx)(X,{})}),e[0]=t):t=e[0],t}var Z=52,Q=48,ve=14,ye=`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`,be=`
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPtr;
uniform float uOn;
uniform float uFlute;
uniform float uSwing[${Q}];

// The palette (2026-11-10 board): Black #151515, Espresso #2A1A1A, Gold #C1993C, and lighter and darker golds and
// browns made from them. Nothing else: no off-white or grey (user request 2026-11-12).
const vec3 BLACK = vec3(0.082, 0.082, 0.082);
const vec3 ESPRESSO = vec3(0.165, 0.102, 0.102);
const vec3 GOLD = vec3(0.757, 0.600, 0.235);
const vec3 BAND = mix(BLACK, ESPRESSO, 0.4) * 0.85;
const vec3 LIT = vec3(0.88, 0.73, 0.40);
const vec3 TOP = vec3(0.384, 0.272, 0.133);
const vec3 CRESCENT = vec3(0.80, 0.58, 0.18);
const vec3 GROUND = vec3(0.42, 0.22, 0.11);
const vec3 FOOT = mix(ESPRESSO, BLACK, 0.4);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// A soft ellipse at c, radii r, turned by a (radians): 1 at its centre, falling off like a gaussian.
float blob(vec2 p, vec2 c, vec2 r, float a) {
  vec2 d = p - c;
  d = vec2(cos(a) * d.x + sin(a) * d.y, -sin(a) * d.x + cos(a) * d.y) / r;
  return exp(-dot(d, d));
}

vec3 field(vec2 p) {
  float t = uTime;
  vec2 m = vec2(sin(t * 0.9), cos(t * 0.7)) * 0.03; // the slow drift
  vec3 c = GROUND;
  c = mix(c, CRESCENT, blob(p, vec2(0.58, 0.64) + m, vec2(0.58, 0.19), -0.5));
  c = mix(c, CRESCENT, blob(p, vec2(0.96, 0.44) - m, vec2(0.16, 0.22), 0.0) * 0.8);
  c = mix(c, LIT, blob(p, vec2(0.66, 0.39) + m * 1.4, vec2(0.42, 0.19), -0.5));
  // Above the band: the dim top, lit toward the top right.
  float b = p.y + 0.4 * p.x + 0.025 * sin(p.x * 5.0 + t * 1.3) - m.y;
  c = mix(c, TOP, 1.0 - smoothstep(0.2, 0.36, b));
  c = mix(c, LIT * 0.85, blob(p, vec2(0.92, 0.16) - m, vec2(0.3, 0.13), -0.5) * (1.0 - smoothstep(0.32, 0.44, b)));
  // The dark band itself, widest and darkest toward the left.
  c = mix(c, BAND, exp(-pow((b - 0.42) / (0.085 + 0.03 * (1.0 - p.x)), 2.0)));
  // Dark flanks and foot.
  c = mix(c, FOOT, smoothstep(0.82, 1.08, p.x) * smoothstep(0.2, 0.75, p.y) * 0.9);
  c = mix(c, FOOT, smoothstep(0.8, 1.1, p.y) * 0.6);
  return mix(c, FOOT, smoothstep(0.12, -0.04, p.x) * 0.55);
}

// A flute's swing (a constant-index loop: GLSL ES 1.0 fragment shaders can't index a uniform array directly).
float swingAt(float c) {
  float s = 0.0;
  for (int i = 0; i < ${Q}; i++) {
    if (float(i) == c) s = uSwing[i];
  }
  return s;
}

// Where flute c's left seam sits once it has swung: the glass slat itself moves.
float seamAt(float c) { return c * uFlute + swingAt(c) * ${ve.toFixed(1)}; }

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.y = 1.0 - uv.y;
  float aspect = uRes.x / uRes.y;
  float x = gl_FragCoord.x;
  // Which slat this pixel is behind, with every seam where its swing has moved it.
  float col = floor(x / uFlute);
  float seam = seamAt(col);
  if (x < seam) {
    col -= 1.0;
    seam = seamAt(col);
  } else if (x >= seamAt(col + 1.0)) {
    col += 1.0;
    seam = seamAt(col);
  }
  float width = seamAt(col + 1.0) - seam;
  float swing = swingAt(col);
  float px = x - seam;
  float f = px / width;
  // How near the pointer this flute is: a wide oval, so a few flutes either side join in.
  vec2 d = vec2((seam + width * 0.5) / uRes.x - uPtr.x, uv.y - uPtr.y);
  d.x *= aspect;
  float near = exp(-dot(d, d) / 0.03) * uOn;
  // Each flute shows a squeezed strip of what lies behind it, more so near the pointer or mid-swing. A swinging slat
  // carries its strip with it, the same distance its seams move, so glass and picture move as one.
  float bend = 0.012 + 0.11 * near + 0.08 * abs(swing);
  float drip = exp(-px / 2.5) * (0.05 + 0.05 * hash(vec2(col, 1.0)));
  vec2 s = vec2((x - swing * ${ve.toFixed(1)}) / uRes.x - (f - 0.5) * bend, uv.y - drip);
  vec3 c = field(s);
  // The seam: a thin shadow and a faint sheen just inside it.
  c *= mix(0.8, 1.0, smoothstep(0.0, 1.6, px));
  c += GOLD * 0.04 * exp(-pow((px - 2.2) / 1.2, 2.0));
  c += (hash(gl_FragCoord.xy + 0.5) - 0.5) * 0.05;
  gl_FragColor = vec4(c, 1.0);
}
`;function xe(e){let t=e.createProgram();if(!t)return null;for(let[n,r]of[[e.VERTEX_SHADER,ye],[e.FRAGMENT_SHADER,be]]){let i=e.createShader(n);if(!i)return null;e.shaderSource(i,r),e.compileShader(i),e.attachShader(t,i),e.deleteShader(i)}return e.linkProgram(t),e.getProgramParameter(t,e.LINK_STATUS)?t:null}function Se(e,t){let n=e.getContext(`webgl`,{antialias:!1,premultipliedAlpha:!1});if(!n)return;let r=xe(n);if(!r)return;n.useProgram(r);let i=n.createBuffer();n.bindBuffer(n.ARRAY_BUFFER,i),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW);let a=n.getAttribLocation(r,`aPos`);n.enableVertexAttribArray(a),n.vertexAttribPointer(a,2,n.FLOAT,!1,0,0);let o={res:n.getUniformLocation(r,`uRes`),time:n.getUniformLocation(r,`uTime`),ptr:n.getUniformLocation(r,`uPtr`),on:n.getUniformLocation(r,`uOn`),flute:n.getUniformLocation(r,`uFlute`),swing:n.getUniformLocation(r,`uSwing`)},s={x:.5,y:.5,on:0},c={x:.5,y:.5,on:0},l=new Float32Array(Q),u=new Float32Array(Q),d=null,f=0,p=0,m=0,h=0,g=0,_=()=>{let t=e.getBoundingClientRect();e.width=Math.max(1,Math.round(t.width)),e.height=Math.max(1,Math.round(t.height)),n.viewport(0,0,e.width,e.height)},v=t=>{let n=Math.min(Q,Math.ceil(e.width/Z));for(let e=0;e<n;e++){let r=l[e]??0,i=l[e-1]??r,a=e<n-1?l[e+1]??r:r;u[e]=(u[e]??0)+(-55*r-3.2*(u[e]??0)+30*(i+a-2*r))*t}for(let e=0;e<n;e++)l[e]=Math.max(-1.4,Math.min(1.4,(l[e]??0)+(u[e]??0)*t))},y=r=>{if(!t){g+=r*.05;for(let e=r;e>0;e-=1/120)v(Math.min(e,1/120))}let i=t?1:1-Math.exp(-r*10);c.x+=(s.x-c.x)*i,c.y+=(s.y-c.y)*i,c.on+=(s.on-c.on)*(t?1:1-Math.exp(-r*4)),e.width<2||(n.uniform2f(o.res,e.width,e.height),n.uniform1f(o.time,g),n.uniform2f(o.ptr,c.x,c.y),n.uniform1f(o.on,c.on),n.uniform1f(o.flute,Z),n.uniform1fv(o.swing,l),n.drawArrays(n.TRIANGLES,0,3))},b=e=>{let t=h?Math.min((e-h)/1e3,.05):0;h=e,y(t),m=requestAnimationFrame(b)},x=n=>{let r=e.getBoundingClientRect();if(!r.width)return;let i=(n.clientX-r.left)/r.width,a=(n.clientY-r.top)/r.height,o=i>=0&&a>=0&&i<=1&&a<=1;o&&c.on<.01&&(c.x=i,c.y=a),s.x=i,s.y=a,s.on=+!!o;let l=i*r.width,m=Math.floor(l/Z);if(o&&!t&&d!==null&&m!==d){let e=Math.abs(l-f)/Math.max(8,n.timeStamp-p),t=Math.sign(m-d),r=t*2.6*Math.min(1,.25+e/1.5);for(let e=d+t;e!==m+t;e+=t)e>=0&&e<Q&&(u[e]=(u[e]??0)+r*4)}d=o?m:null,f=l,p=n.timeStamp,t&&y(0)},S=()=>{s.on=0,d=null,t&&y(0)};_(),y(0),t||(m=requestAnimationFrame(b));let C=typeof ResizeObserver>`u`?null:new ResizeObserver(()=>{_(),y(0)});return C?.observe(e),window.addEventListener(`pointermove`,x,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,S),()=>{cancelAnimationFrame(m),C?.disconnect(),window.removeEventListener(`pointermove`,x),document.documentElement.removeEventListener(`pointerleave`,S),n.deleteBuffer(i),n.deleteProgram(r)}}var $=P.login.showcaseWords;function Ce(){let e=(0,U.c)(15),t=R(),n=(0,H.useRef)(null),r,i;e[0]===t?(r=e[1],i=e[2]):(r=()=>n.current?Se(n.current,!!t):void 0,i=[t],e[0]=t,e[1]=r,e[2]=i),(0,H.useEffect)(r,i);let[a,o]=(0,H.useState)(0),s,c;e[3]===t?(s=e[4],c=e[5]):(s=()=>{if(t)return;let e=setInterval(()=>o(we),z.wordHold);return()=>clearInterval(e)},c=[t],e[3]=t,e[4]=s,e[5]=c),(0,H.useEffect)(s,c);let l=$[a]??$[0],u,d,f;e[6]===Symbol.for(`react.memo_cache_sentinel`)?(u=(0,Y.jsx)(`canvas`,{ref:n,className:`absolute inset-0 size-full`}),d=(0,Y.jsx)(`div`,{className:`absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#151515]/75 via-[#151515]/30 to-transparent`}),f=(0,Y.jsx)(B,{className:`relative h-[clamp(20px,1.7vw,30px)] w-auto self-start text-white`}),e[6]=u,e[7]=d,e[8]=f):(u=e[6],d=e[7],f=e[8]);let p;e[9]===Symbol.for(`react.memo_cache_sentinel`)?(p=(0,Y.jsx)(`br`,{}),e[9]=p):p=e[9];let m;e[10]===l?m=e[11]:(m=(0,Y.jsxs)(`p`,{className:`text-[clamp(36px,3.6vw,68px)] leading-[1.1] font-medium tracking-[-0.025em]`,children:[P.login.showcaseLead,p,P.login.showcaseFor,` `,(0,Y.jsx)(`span`,{className:`inline-block min-h-[1.12em] animate-word-in motion-reduce:animate-none`,children:l},l)]}),e[10]=l,e[11]=m);let h;e[12]===Symbol.for(`react.memo_cache_sentinel`)?(h=(0,Y.jsx)(`p`,{className:`max-w-[42ch] text-[clamp(16px,1.35vw,24px)] leading-[1.35] text-white/90`,children:P.login.showcaseLine}),e[12]=h):h=e[12];let g;return e[13]===m?g=e[14]:(g=(0,Y.jsxs)(`div`,{"aria-hidden":!0,"data-testid":`login-showcase`,className:`pointer-events-none relative hidden min-h-[max(640px,100svh)] flex-col justify-between overflow-hidden bg-[#151515] p-[clamp(32px,4vw,72px)] text-white [--logo:#fff] md:flex`,children:[u,d,f,(0,Y.jsxs)(`div`,{className:`relative flex flex-col gap-[clamp(16px,1.8vw,28px)]`,children:[m,h]})]}),e[13]=m,e[14]=g),g}function we(e){return(e+1)%$.length}var Te=D({username:A().check(E(1,P.login.usernameRequired)),password:A().check(E(1,P.login.passwordRequired))});function Ee(){let{redirect:e,expired:i,signout:a,password:m,signin:h}=y.useSearch(),w=ie(),T=C(),{loginMethods:E,passwordSignIn:D}=n(),O=re({select:e=>e.hash}),k=h===`external`?new URLSearchParams(O.replace(/^#/,``)).get(`error`)??void 0:void 0,[A,me]=(0,H.useState)(h===`external`&&!k),L=(0,H.useRef)(!1);(0,H.useEffect)(()=>{if(!A||L.current)return;L.current=!0;let t=r();(async()=>{try{if(o()===!0&&!t)throw Error(`not started in this tab`);await g(),await S(async()=>{let e=await F(`/api/me`,{timeout:u});f(),s(),p({type:`signed-in`,sub:e.sub}),De(e.username)}),await x(T),await w({to:V(e),replace:!0})}catch{me(!1)}})()},[A,w,T,e]);let R=`/login?${new URLSearchParams({signin:`external`,...e?{redirect:V(e)}:{}})}`,z=ae({resolver:t(Te),defaultValues:v.mode===`mock`?{username:`admin`,password:`mock`}:{username:``,password:``}}),{errors:U,isSubmitting:W}=z.formState;(0,H.useEffect)(()=>(b(l),()=>b(null)),[]);let[G,K]=(0,H.useState)(!1),[q,J]=(0,H.useState)(!1),X=e=>z.setError(`root.server`,{message:e}),Z=async({username:t,password:n})=>{if(q)return;let r=!1;try{await g(),await d(),await _(),await S(async()=>{let e=await ge(t,n,u).catch(e=>{throw r=he(e),e});f(),s(),p({type:`signed-in`,sub:e.user_id}),De(e.username)}),await x(T),await w({to:V(e)})}catch(e){e instanceof I&&e.status===401?X(P.login.wrongCredentials):e instanceof I&&e.status===429?X(P.login.rateLimited):r?X(P.login.timedOut):e instanceof I&&e.isServerUnreachable?X(P.login.unreachable):X(P.login.failed)}};return(0,Y.jsxs)(`main`,{className:`relative isolate grid min-h-svh overflow-hidden bg-background p-4 md:grid-cols-2 md:p-0`,children:[(0,Y.jsx)(Ce,{}),(0,Y.jsx)(`div`,{className:`relative flex flex-col px-4 py-7 md:px-8`,children:(0,Y.jsx)(`div`,{className:`flex flex-1 items-center justify-center py-8`,children:(0,Y.jsxs)(`div`,{className:`flex w-full max-w-115 flex-col gap-3`,children:[a===`failed`&&o()!==!1?(0,Y.jsx)(Oe,{disabled:W,onBusy:J,onDone:()=>void w({to:`/login`,search:{redirect:e,expired:i},replace:!0})}):null,(0,Y.jsx)(B,{className:`h-6 w-auto self-start text-foreground md:sr-only`}),(0,Y.jsx)(`h1`,{className:`mt-4 text-[40px] leading-[1.1] font-semibold tracking-[-0.035em]`,children:P.login.title}),(0,Y.jsx)(`p`,{className:`mt-1 text-[15.5px] leading-[1.55] text-pretty text-muted-foreground`,children:m?P.login.passwordChanged:i?P.login.expired:P.login.tagline}),D?(0,Y.jsx)(`form`,{className:`mt-3`,onSubmit:e=>void z.handleSubmit(Z)(e),children:(0,Y.jsxs)(oe,{className:`gap-5.5`,children:[(0,Y.jsxs)(se,{"data-invalid":!!U.username,className:`gap-2`,children:[(0,Y.jsx)(N,{htmlFor:`login-username`,className:`text-[13.5px]`,children:P.login.username}),(0,Y.jsx)(ce,{id:`login-username`,autoComplete:`username`,placeholder:P.login.usernamePlaceholder,required:!0,className:`h-12.5 rounded-[10px] bg-background px-3.5`,"aria-invalid":!!U.username,...z.register(`username`)}),(0,Y.jsx)(M,{errors:[U.username],className:`text-xs`})]}),(0,Y.jsxs)(se,{"data-invalid":!!U.password,className:`gap-2`,children:[(0,Y.jsx)(N,{htmlFor:`login-password`,className:`text-[13.5px]`,children:P.login.password}),(0,Y.jsxs)(fe,{className:`h-12.5 rounded-[10px] bg-background`,children:[(0,Y.jsx)(le,{id:`login-password`,type:G?`text`:`password`,autoComplete:`current-password`,placeholder:P.login.passwordPlaceholder,required:!0,"aria-invalid":!!U.password,...z.register(`password`)}),(0,Y.jsx)(ue,{align:`inline-end`,children:(0,Y.jsx)(de,{size:`icon-sm`,"aria-label":P.login.showPassword,"aria-pressed":G,"aria-controls":`login-password`,onClick:()=>K(e=>!e),children:G?(0,Y.jsx)(te,{"aria-hidden":!0}):(0,Y.jsx)(ne,{"aria-hidden":!0})})})]}),(0,Y.jsx)(M,{errors:[U.password],className:`text-xs`})]}),(0,Y.jsx)(M,{errors:[U.root?.server],className:`text-xs`}),(0,Y.jsxs)(j,{type:`submit`,size:`lg`,className:`h-13 rounded-[10px] text-[15px]`,disabled:W||q||A,children:[W||A?(0,Y.jsx)(pe,{"aria-hidden":!0}):null,W||A?P.login.submitting:P.login.submit,W||A?null:(0,Y.jsx)(ee,{"aria-hidden":!0})]})]})}):null,D?(0,Y.jsx)(_e,{}):null,E?(0,Y.jsx)(E,{returnTo:R,onStart:c,error:k}):null]})})})]})}function De(e){F(`/api/users/me`).catch(()=>({email:null,display_name:null})).then(t=>m(t.email??e,t.display_name))}function Oe({disabled:e,onBusy:t,onDone:n}){let[r,c]=(0,H.useState)(`idle`),l=async()=>{c(`busy`),t(!0);let e=`logout-failed`;try{e=await S(async()=>{if(o()===!1)return`already`;let e=await h();return e===`signed-out`&&(s(),p({type:`signed-out`,failed:!1})),e})}catch{}finally{t(!1)}e===`logout-failed`?c(`failed`):n()};return(0,Y.jsxs)(a,{role:`status`,className:`border-warning/50 p-4 [&>svg]:text-warning`,children:[(0,Y.jsx)(w,{"aria-hidden":!0}),(0,Y.jsxs)(i,{className:`text-foreground`,children:[(0,Y.jsx)(`p`,{children:P.login.signOutFailed}),r===`failed`?(0,Y.jsx)(`p`,{className:`text-muted-foreground`,children:P.login.tryAgainFailed}):null,(0,Y.jsx)(j,{variant:`outline`,size:`sm`,className:`mt-2`,disabled:e||r===`busy`,onClick:()=>void l(),children:r===`busy`?P.login.tryingAgain:P.login.tryAgain})]})]})}export{Ee as component};