import{am as E,V as y,a as p,ac as d,ah as b,c as w,D as P,A as m,aQ as h,M as T,aP as z,g as _,aG as R}from"./three.core-DTcvnwAT.js";import{P as k,a as F,S as g}from"./three.module-DZOuKD7G.js";const N="modulepreload",A=function(e){return"/perennial/v/2026-12-11-3/"+e},x={},U=function(o,t,a){let i=Promise.resolve();if(t&&t.length>0){let S=function(n){return Promise.all(n.map(u=>Promise.resolve(u).then(v=>({status:"fulfilled",value:v}),v=>({status:"rejected",reason:v}))))};document.getElementsByTagName("link");const r=document.querySelector("meta[property=csp-nonce]"),l=r?.nonce||r?.getAttribute("nonce");i=S(t.map(n=>{if(n=A(n),n in x)return;x[n]=!0;const u=n.endsWith(".css"),v=u?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${n}"]${v}`))return;const c=document.createElement("link");if(c.rel=u?"stylesheet":N,u||(c.as="script"),c.crossOrigin="",c.href=n,l&&c.setAttribute("nonce",l),document.head.appendChild(c),u)return new Promise((C,M)=>{c.addEventListener("load",C),c.addEventListener("error",()=>M(new Error(`Unable to preload CSS for ${n}`)))})}))}function s(r){const l=new Event("vite:preloadError",{cancelable:!0});if(l.payload=r,window.dispatchEvent(l),!l.defaultPrevented)throw r}return i.then(r=>{for(const l of r||[])l.status==="rejected"&&s(l.reason);return o().catch(s)})};function D({WATER:e,PROBE:o,POOL_R:t}){const a={uniforms:{color:{value:new p(13621460)},envCube:{value:null},uTime:{value:0},uDeep:{value:new p(e.floor)},uAbsorb:{value:new y(...e.absorb)},uNight:{value:0},probePos:{value:o.pos},boxMin:{value:o.boxMin},boxMax:{value:o.boxMax},uCandles:{value:Array.from({length:96},()=>new E)},uCount:{value:0},uHalo:{value:.15}},vertexShader:`
      varying vec3 vWorld; varying vec2 vLocal;
      void main() {
        vLocal = position.xy;
        vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,fragmentShader:`
      uniform samplerCube envCube; uniform float uTime; uniform vec3 uDeep; uniform vec3 color; uniform vec3 uAbsorb; uniform float uNight;
      uniform vec3 probePos, boxMin, boxMax;
      uniform vec4 uCandles[96]; uniform int uCount; uniform float uHalo;
      varying vec3 vWorld; varying vec2 vLocal;
      void main() {
        vec2 p = vLocal; float t = uTime;
        vec2 n = vec2(
          sin(p.x * 3.1 + t * 1.1) + sin(p.y * 2.3 - t * 0.8 + p.x * 1.3) + 0.5 * sin(length(p - vec2(1.0, -0.6)) * 9.0 - t * 2.4),
          cos(p.y * 2.7 + t * 1.0) + sin((p.x + p.y) * 1.9 + t * 1.5) + 0.5 * cos(length(p + vec2(0.8, 1.2)) * 8.0 - t * 2.0)
        );
        vec3 N = normalize(vec3(n.x * 0.002, 1.0, n.y * 0.002));   // still water: a breath of movement, not waves
        vec3 V = normalize(cameraPosition - vWorld);
        vec3 R = reflect(-V, N);
        R.y = max(R.y, 1e-3);
        vec3 tMax = max((boxMax - vWorld) / R, (boxMin - vWorld) / R);   // box projection: where the ray meets the courtyard
        vec3 hit = vWorld + R * min(min(tMax.x, tMax.y), tMax.z);
        vec3 refl = textureCube(envCube, hit - probePos).rgb;
        // Candles stand on the rim, too close for the box projection (it would paint them onto the walls):
        // their reflections are drawn here instead, as flame and halo around each flame's mirror image,
        // by how close the reflected ray passes the flame.
        for (int i = 0; i < 96; i++) {
          if (i >= uCount) break;
          vec4 c = uCandles[i];
          float k = 1.0 + sin(uTime * 13.0 + c.w) * 0.08 + sin(uTime * 23.7 + c.w * 2.0) * 0.05;
          vec3 m = c.xyz - vWorld; float along = dot(m, R);
          if (along <= 0.0) continue;
          vec3 off = m - R * along; off.y /= 2.2 * k;              // the flame is tall and thin
          float d = length(off);
          refl += vec3(6.0, 3.2, 1.1) * exp(-d * d / 0.0011)         // flame core
                + vec3(1.0, 0.69, 0.44) * uHalo * 0.6 / (1.0 + d * d / 0.012);   // soft halo
        }
        float cosI = clamp(dot(N, V), 0.0, 1.0);
        float F0 = mix(${(((e.ior-1)/(e.ior+1))**2).toFixed(4)}, ${e.nightF0.toFixed(3)}, uNight);
        float fres = F0 + (1.0 - F0) * pow(1.0 - cosI, 5.0);
        float cosT = sqrt(1.0 - (1.0 - cosI * cosI) / ${(e.ior*e.ior).toFixed(4)});   // refracted ray, Snell
        vec3 through = uDeep * exp(-uAbsorb * (2.0 * ${e.depth.toFixed(2)} / cosT));        // down to the floor and back up
        float edge = smoothstep(${t.toFixed(1)} - 0.6, ${t.toFixed(1)}, length(p));
        vec3 col = refl * color * fres + through * (1.0 - fres);
        col *= 1.0 - edge * 0.35;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`};return new d({...a,uniforms:b.clone(a.uniforms)})}function B(){const e={value:0},o=new w({vertexColors:!0,roughness:.75,side:P});return o.onBeforeCompile=t=>{t.uniforms.uTime=e,t.vertexShader=`uniform float uTime;
`+t.vertexShader.replace("#include <begin_vertex>",`
      vec3 transformed = vec3(position);
      vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float h = position.y * position.y;
      float gust = sin(ip.x * 0.08 + uTime * 0.9) * 0.5 + 0.5;
      float sway = sin(uTime * 1.7 + ip.x * 0.7 + ip.z * 0.5) * (0.12 + gust * 0.22)
                 + sin(uTime * 3.1 + ip.z * 1.3) * 0.04;
      transformed.x += sway * h;
      transformed.z += cos(uTime * 1.3 + ip.x * 0.4) * 0.06 * h;
    `)},{material:o,time:e}}function L({geometry:e}){const o=new d({transparent:!0,depthWrite:!1,blending:m,uniforms:{uTime:{value:0},uNight:{value:0},uPR:{value:Math.min(devicePixelRatio,1.5)}},vertexShader:`
      attribute float seed; uniform float uTime; uniform float uNight; uniform float uPR;
      varying float vA; varying float vN;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.21 + seed) * 0.9 + sin(uTime * 0.53 + seed * 3.0) * 0.25;
        p.y += sin(uTime * 0.33 + seed * 1.7) * 0.5;
        p.z += cos(uTime * 0.19 + seed * 2.3) * 0.9;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float blink = mix(1.0, smoothstep(0.8, 1.0, sin(uTime * 0.9 + seed * 5.0) * 0.5 + 0.5) * step(0.8, fract(seed * 7.13)), uNight);
        vA = blink; vN = uNight;
        gl_PointSize = mix(1.4, 2.6, uNight) * uPR * (28.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      varying float vA; varying float vN;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        vec3 day = vec3(1.0, 0.85, 0.6) * 0.35;
        vec3 night = vec3(0.9, 1.0, 0.45) * 2.2;
        gl_FragColor = vec4(mix(day, night, vN) * a * vA, a * vA);
      }`});return{object:new h(e,o),material:o}}function V({geometry:e}){const o=new d({transparent:!0,depthWrite:!1,blending:m,fog:!1,uniforms:{uNight:{value:0},uTime:{value:0}},vertexShader:`attribute float size; varying float vS; uniform float uTime;
      void main(){ vS = size; vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = 1.0 + size * 3.0; gl_Position = projectionMatrix * mv; }`,fragmentShader:`uniform float uNight; varying float vS;
      void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d);
      gl_FragColor = vec4(vec3(0.9,0.93,1.0) * (0.6 + vS * 3.0), a * uNight); }`});return{object:new h(e,o),material:o}}function G({geometry:e}){const o=new d({transparent:!0,depthWrite:!1,blending:m,vertexShader:`attribute float age; varying float vA; void main(){ vA = 1.0 - age;
      vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = (3.0 + 4.0*vA) * (14.0 / -mv.z); gl_Position = projectionMatrix*mv; }`,fragmentShader:`varying float vA; void main(){ float d = length(gl_PointCoord-0.5);
      float a = smoothstep(0.5,0.0,d) * vA * vA; gl_FragColor = vec4(vec3(3.0,2.0,1.0)*a, a); }`});return{object:new h(e,o),material:o}}function j({glowWhite:e,glowRed:o,emissiveIntensity:t}){const a=new w({vertexColors:!0,roughness:.85,emissive:16777215,emissiveIntensity:t});return a.onBeforeCompile=i=>{i.uniforms.glowWhite={value:e},i.uniforms.glowRed={value:o},i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
attribute float glow;
varying float vGlow;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vGlow = glow;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
varying float vGlow;
uniform vec3 glowWhite;
uniform vec3 glowRed;`).replace("#include <emissivemap_fragment>",`
        // red paper (low green in the vertex colour) glows deep red; white paper glows warm
        float isRed = step(vColor.g, 0.4);
        totalEmissiveRadiance *= mix(glowWhite, glowRed, isRed) * vGlow;`)},a}class f extends T{constructor(){const o=f.SkyShader,t=new d({name:o.name,uniforms:b.clone(o.uniforms),vertexShader:o.vertexShader,fragmentShader:o.fragmentShader,side:z,depthWrite:!1});super(new _(1,1,1),t),this.isSky=!0}}f.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new y},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0}},vertexShader:`
		uniform vec3 sunPosition;
		uniform float rayleigh;
		uniform float turbidity;
		uniform float mieCoefficient;

		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying float vSunfade;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		// constants for atmospheric scattering
		const float e = 2.71828182845904523536028747135266249775724709369995957;
		const float pi = 3.141592653589793238462643383279502884197169;

		// wavelength of used primaries, according to preetham
		const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
		// this pre-calculation replaces older TotalRayleigh(vec3 lambda) function:
		// (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
		const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

		// mie stuff
		// K coefficient for the primaries
		const float v = 4.0;
		const vec3 K = vec3( 0.686, 0.678, 0.666 );
		// MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
		const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );

		// earth shadow hack
		// cutoffAngle = pi / 1.95;
		const float cutoffAngle = 1.6110731556870734;
		const float steepness = 1.5;
		const float EE = 1000.0;

		float sunIntensity( float zenithAngleCos ) {
			zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
			return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
		}

		vec3 totalMie( float T ) {
			float c = ( 0.2 * T ) * 10E-18;
			return 0.434 * c * MieConst;
		}

		void main() {

			vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
			vWorldPosition = worldPosition.xyz;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			gl_Position.z = gl_Position.w; // set z to camera.far

			vSunDirection = normalize( sunPosition );

			vSunE = sunIntensity( vSunDirection.y );

			vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );

			float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );

			// extinction (absorption + out scattering)
			// rayleigh coefficients
			vBetaR = totalRayleigh * rayleighCoefficient;

			// mie coefficients
			vBetaM = totalMie( turbidity ) * mieCoefficient;

		}`,fragmentShader:`
		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		uniform float mieDirectionalG;
		uniform float cloudScale;
		uniform float cloudSpeed;
		uniform float cloudCoverage;
		uniform float cloudDensity;
		uniform float cloudElevation;
		uniform float showSunDisc;
		uniform float time;

		// gradient at a lattice corner; sinless hash so every GPU produces the same clouds
		vec2 gradient( vec2 i ) {
			vec3 p = fract( i.xyx * vec3( 0.1031, 0.1030, 0.0973 ) );
			p += dot( p, p.yzx + 33.33 );
			return fract( ( p.xx + p.yz ) * p.zy ) * 2.0 - 1.0;
		}

		// 2D gradient noise: isotropic lobes like Perlin at value-noise cost
		float noise( vec2 p ) {
			vec2 i = floor( p );
			vec2 f = fract( p );
			vec2 u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); // quintic fade
			float a = dot( gradient( i ), f );
			float b = dot( gradient( i + vec2( 1.0, 0.0 ) ), f - vec2( 1.0, 0.0 ) );
			float c = dot( gradient( i + vec2( 0.0, 1.0 ) ), f - vec2( 0.0, 1.0 ) );
			float d = dot( gradient( i + vec2( 1.0, 1.0 ) ), f - vec2( 1.0, 1.0 ) );
			return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y ) * 1.6; // ~[-1,1]
		}

		// fbm; per-octave drift makes clouds billow instead of scrolling as a rigid stamp
		float fbm( vec2 p, float drift ) {
			float result = 0.0;
			float amplitude = 1.0;
			for ( int i = 0; i < 4; i ++ ) {
				result += amplitude * noise( p );
				amplitude *= 0.5;
				p = p * 2.0 + drift;
			}
			return result;
		}

		// constants for atmospheric scattering
		const float pi = 3.141592653589793238462643383279502884197169;

		const float n = 1.0003; // refractive index of air
		const float N = 2.545E25; // number of molecules per unit volume for air at 288.15K and 1013mb (sea level -45 celsius)

		// optical length at zenith for molecules
		const float rayleighZenithLength = 8.4E3;
		const float mieZenithLength = 1.25E3;
		// 66 arc seconds -> degrees, and the cosine of that
		const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;

		// 3.0 / ( 16.0 * pi )
		const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
		// 1.0 / ( 4.0 * pi )
		const float ONE_OVER_FOURPI = 0.07957747154594767;

		float rayleighPhase( float cosTheta ) {
			return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
		}

		float hgPhase( float cosTheta, float g ) {
			float g2 = pow( g, 2.0 );
			float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
			return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
		}

		void main() {

			vec3 direction = normalize( vWorldPosition - cameraPosition );

			// optical length
			// cutoff angle at 90 to avoid singularity in next formula.
			float zenithAngle = acos( max( 0.0, direction.y ) );
			float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
			float sR = rayleighZenithLength * inverse;
			float sM = mieZenithLength * inverse;

			// combined extinction factor
			vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );

			// in scattering
			float cosTheta = dot( direction, vSunDirection );

			float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
			vec3 betaRTheta = vBetaR * rPhase;

			float mPhase = hgPhase( cosTheta, mieDirectionalG );
			vec3 betaMTheta = vBetaM * mPhase;

			vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
			Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - vSunDirection.y, 5.0 ), 0.0, 1.0 ) );

			// nightsky
			float theta = acos( direction.y ); // elevation --> y-axis, [-pi/2, pi/2]
			float phi = atan( direction.z, direction.x ); // azimuth --> x-axis [-pi/2, pi/2]
			vec2 uv = vec2( phi, theta ) / vec2( 2.0 * pi, pi ) + vec2( 0.5, 0.0 );
			vec3 L0 = vec3( 0.1 ) * Fex;

			// composition + solar disc
			float sundisc = clamp( ( cosTheta - sunAngularDiameterCos ) * 50000.0, 0.0, 1.0 ) * showSunDisc;
			vec3 sundiscColor = ( 760.0 * sundisc ) * min( vSunE * Fex, 80.0 );

			vec3 texColor = ( Lin + L0 ) * 0.04 + sundiscColor + vec3( 0.0, 0.0003, 0.00075 );

			// Clouds
			if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {

				// Project to cloud plane (higher elevation = clouds appear lower/closer)
				float elevation = mix( 1.0, 0.1, cloudElevation );
				vec2 cloudUV = direction.xz / ( direction.y * elevation );
				cloudUV *= cloudScale;
				cloudUV += time * cloudSpeed;

				// Cloud density field
				float evolve = time * cloudSpeed * 300.0;
				float cloudNoise = clamp( fbm( cloudUV * 1000.0, evolve ) * 0.7 + 0.5, 0.0, 1.0 );

				// Large-scale coverage variation: clear gaps next to dense banks
				float region = noise( cloudUV * 300.0 ) * 0.37 + 0.5;
				float cov = clamp( cloudCoverage + ( region - 0.5 ) * 0.6, 0.0, 1.0 );

				// Carve clouds where noise rises above the coverage level
				float threshold = 1.0 - cov;
				float cloudMask = smoothstep( threshold, threshold + 0.3, cloudNoise );

				// Fade clouds near horizon (adjusted by elevation)
				float horizonFade = smoothstep( 0.0, 0.03 + 0.06 * cloudElevation, direction.y );
				cloudMask *= horizonFade;

				// Cloud lighting from the sky's own radiance
				float dayFactor = smoothstep( -0.08, 0.3, vSunDirection.y );
				vec3 sunColor = vSunE * Fex * 0.22 * 0.04; // 0.22 ~ albedo/pi, 0.04 = exposure; the aerial composite adds the eye-leg extinction
				vec3 skyAmbient = Lin * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

				// Beer-powder self-shadow from the sampled density
				float depth = max( 0.0, cloudNoise - threshold );
				float beer = exp( depth * -4.0 );
				float powder = 1.0 - beer * beer; // beer*beer == exp(-8*depth)
				float shade = mix( 0.45, 1.0, clamp( beer * powder * 2.6, 0.0, 1.0 ) ); // 2.6 = 1/0.385, normalizes beer*powder peak to 1

				// Henyey-Greenstein forward lobe ( g = 0.7 ): silver lining on rims toward the sun
				float silver = clamp( 0.51 / pow( 1.49 - cosTheta * 1.4, 1.5 ), 0.0, 3.0 ); // 0.51=1-g^2, 1.49=1+g^2, 1.4=2g
				float edge = cloudMask * ( 1.0 - cloudMask ) * 4.0;

				vec3 cloudColor = skyAmbient + sunColor * shade;
				cloudColor += sunColor * silver * edge * 0.6;
				cloudColor *= max( dayFactor, 0.03 );

				// Cloud opacity via Beer's law: density sets how solid the clouds get
				float alpha = ( 1.0 - exp( depth * cloudDensity * -12.0 ) ) * horizonFade;

				// Occlude the sun disc/glow behind opaque cloud
				texColor -= L0 * 0.04 * alpha;

				// Composite through the atmosphere so distant clouds dissolve into haze
				vec3 cloudAerial = mix( texColor, cloudColor, Fex );
				texColor = mix( texColor, cloudAerial, alpha );

			}

			gl_FragColor = vec4( texColor, 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};const W={"pool-water":{base:D,xr:!0,cost:"one fullscreen-ish pass over the pool; probe faces in garden.js"},grass:{base:B,xr:!0,cost:"vertex work per blade (GRASS_LOD thins it)"},motes:{base:L,xr:!0,cost:"1,600 points"},"night-stars":{base:V,xr:!0,cost:"3,000 points"},"avatar-trail":{base:G,xr:!0,cost:"120 points"},"advent-star":{base:j,xr:!0,cost:"one patched standard material"},sky:{base:()=>new f,xr:!0,cost:"one sky dome; also drawn into the environment map"}},O={tier:"scalable",nodes:null,use(e){this.nodes=e},make(e,o){const t=W[e];if(!t)throw new Error(`look: no effect "${e}"`);const a=this.nodes?this.nodes[e]:t.base;if(!a)throw new Error(`look: no node version of "${e}"`);const s=(this.tier==="high"&&t.high||a)(o),r=s.material||s;return r.userData.look=e,s}},H={backend:"webgl",PMREMGenerator:k,CubeRenderTarget:F};function K(e){const o=e.has("toe")?+e.get("toe"):.5,t=e.has("lift")?+e.get("lift"):1;return{toe:o,knee:.03,liftRGB:[.0011,.0015,.0024].map(a=>a*t)}}function q(e,o){const t={toe:o.has("toe")?+o.get("toe"):.5,lift:o.has("lift")?+o.get("lift"):1},a=.03,i=[.0011,.0015,.0024];g.tonemapping_pars_fragment=g.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }",`
vec3 CustomToneMapping( vec3 color ) {
  vec3 x = color * toneMappingExposure / 0.6;
  vec3 c = ACESFilmicToneMapping( color );
  c += ${t.toe.toFixed(4)} * x / ( 1.0 + x / ${a.toFixed(4)} );
  c += vec3( ${i.map(s=>(s*t.lift).toFixed(5)).join(", ")} ) * ( 1.0 - c );
  return c;
}`),e.toneMapping=R,e.toneMappingExposure=.5}export{K as T,U as _,H as f,q as i,O as l};
