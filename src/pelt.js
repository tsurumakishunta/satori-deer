import * as T from 'three';

// Model space uses atlas units. Skin at the poll follows the head, the shoulder
// falls off to a fixed spine, and breathing only expands the rib cage.
const vertexShader = `
  attribute vec3 tint;
  uniform mat3 neckTurn;
  uniform vec3 pivot;
  uniform float breath, blink, bite, grind, stance;
  uniform int part;
  varying vec3 n, eye, c, rest;
  varying vec2 st;
  void main(){
    vec3 p=position, N=normal;
    if(part==0){
      if(p.x<0.)p.x+=stance*sign(p.z)*(1.-smoothstep(16.,453.,p.y));
      float k=smoothstep(481.,739.,p.y)*(1.-smoothstep(-395.,-154.,p.x));
      p=mix(p,pivot+neckTurn*(p-pivot),k);
      N=mix(N,neckTurn*N,k);
      float ribs=smoothstep(318.,511.,p.y)*(1.-smoothstep(165.,339.,abs(p.x+30.)));
      p.z+=breath*ribs*p.z*.021;
      p.y+=breath*ribs*.011*(p.y-604.);
    }
    if(part==1){
      vec2 lids=uv-vec2(334.,466.);
      lids.y+=.235*lids.x;
      float opening=1.-smoothstep(20.,60.,abs(lids.x));
      float lid=opening*(1.-smoothstep(25.,62.,abs(lids.y)))*blink;
      p.y+=lid*(lids.y-7.);
      p.z*=1.-.034*lid;
      float line=uv.y-747.+.31*(uv.x-144.);
      float jaw=smoothstep(-4.,10.,line)*(1.-smoothstep(160.,330.,uv.x))*smoothstep(53.,99.,uv.x);
      p.y-=jaw*bite*22.;
      p.x+=jaw*bite*4.;
      p.z+=jaw*grind*13.;
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    eye=-mv.xyz;
    n=normalMatrix*N;
    c=tint;
    st=uv;
    rest=position;
    gl_Position=projectionMatrix*mv;
  }`;

const fragmentShader = `
  varying vec3 n,eye,c,rest;
  varying vec2 st;
  uniform sampler2D coat, head;
  uniform float halo,blink;
  uniform vec3 dye;
  uniform float variation;
  uniform int part;
  const vec2 size=vec2(1536.,1024.);
  float grain(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  vec3 faceMap(vec2 p){return texture2D(head,p/size).rgb;}
  void main(){
    vec3 N=normalize(n);
    #ifndef FIBER
    if(!gl_FrontFacing) N=-N;
    #endif
    vec3 V=normalize(eye);
    vec3 base=c;
    float damp=0.;
    if(part==0 || part==5){
      // Restrict the individual pattern shift to the spotted part of the flanks.
      vec2 spots=st;
      float flank=smoothstep(510.,685.,st.x)*(1.-smoothstep(1080.,1200.,st.x))
        *smoothstep(285.,351.,st.y)*(1.-smoothstep(457.,539.,st.y));
      spots+=variation*flank*vec2(37.+10.*sin(st.y*.026),13.*sin(st.x*.023));
      base*=texture2D(coat,spots/size).rgb;
      if(part==0){
        float throat=smoothstep(608.,772.,rest.y)*(1.-smoothstep(-389.,-315.,rest.x));
        vec2 sideNeck=vec2(551.+(rest.x+464.)*1.72+(rest.y-755.)*.62,817.+(755.-rest.y)*1.34);
        sideNeck.x=clamp(sideNeck.x,465.,703.);
        sideNeck.y=min(994.,sideNeck.y);
        base=mix(base,faceMap(sideNeck)*c*vec3(.96,.93,.91),throat);
        float chest=(1.-smoothstep(33.,80.,abs(rest.z)))*(1.-smoothstep(-443.,-286.,rest.x))*smoothstep(494.,678.,rest.y);
        vec2 uvChest=vec2(1173.+rest.z*1.72,804.+(765.-rest.y)*.65);
        base=mix(base,c*faceMap(uvChest),chest*.87);
        // The pale rump extends either side of the short tail, with a dark border.
        float rump=smoothstep(321.,395.,rest.x);
        float rumpDistance=length(vec2(rest.z/104.,(rest.y-577.)/118.));
        rumpDistance+=.046*(grain(floor(st*.51))-.5);
        vec2 pale=vec2(1254.+rest.z*.135,372.-(rest.y-577.)*.32);
        vec3 ivory=texture2D(coat,pale/size).rgb*c;
        base*=1.-.46*rump*(1.-smoothstep(1.,1.19,rumpDistance));
        base=mix(base,ivory,rump*(1.-smoothstep(.84,1.,rumpDistance)));
      }
    }else if(part==1){
      // Project the frontal nose and forehead into the side view. Restrict each
      // orbital region to a single UV chart so the eyes stay registered.
      float x=rest.x+488.,y=500.-rest.y,z=abs(rest.z);
      float pad=1.-smoothstep(52.,97.,x);
      float nose=pad*(1.-smoothstep(44.,66.,z));
      float brow=(1.-smoothstep(54.,111.,z))*(1.-smoothstep(441.,525.,y));
      float fore=(1.-smoothstep(67.,129.,z))*smoothstep(155.,315.,x);
      float bridge=(1.-smoothstep(27.,62.,z))*(1.-smoothstep(624.,723.,y))*(1.-smoothstep(257.,392.,x));
      float front=max(bridge,max(nose,max(brow,fore*.76)));
      vec2 frontUv=vec2(1172.+z,236.+(y-252.)*.92);
      frontUv.y=mix(frontUv.y,656.+(y-723.)*.98,pad);
      frontUv.y-=bridge*22.;
      frontUv.y=max(249.,frontUv.y);
      frontUv.x=min(frontUv.x,1275.);
      vec3 side=faceMap(st);
      base*=mix(side,faceMap(frontUv),front);
      vec2 socket=(st-vec2(335.,465.))/vec2(34.,22.);
      socket.y+=socket.x*.35;
      float wet=(1.-smoothstep(.68,1.,length(socket)))*(1.-blink);
      damp=max(wet,nose*.41);
      float reflection=1.-smoothstep(.07,.26,length(socket+vec2(.36,.41)));
      base+=vec3(.39,.48,.62)*reflection*wet;
    }else if(part==2){
      base*=faceMap(st);
    }else if(part==3){
      float g=grain(floor(st*1.25));
      float grooves=sin(st.y*.98+sin(st.x*.055))*.063+sin(st.y*.28-st.x*.036)*.043;
      base*=1.+(g-.5)*.15+grooves;
    }
    if(part<=2 || part==5)base*=dye;
    // Soft dusk light, amber edge from the halo, cooler sky light on the back.
    vec3 L=normalize(vec3(-.65,.64,.64));
    vec3 B=normalize(vec3(.86,.43,-.38));
    float d=clamp(.41+dot(N,L)*.68,0.,1.);
    float rim=pow(1.-clamp(dot(N,V),0.,1.),3.3);
    vec3 lit=mix(vec3(.403,.405,.562),vec3(1.17,1.105,1.),d);
    vec3 light=base*lit+vec3(.032,.044,.088)*(1.-.68*d);
    light+=vec3(.20,.23,.42)*pow(max(dot(N,B),0.),4.)*(.56+.36*base);
    vec3 key=vec3(1.,.72,.39);
    light+=key*pow(max(dot(N,normalize(vec3(-.82,.58,-.27))),0.),7.)*(.227+.24*halo);
    vec3 edge=mix(key,vec3(.52,.63,1.),smoothstep(-.28,.55,N.x));
    float edgeLight=part==3?.81:1.;
    light+=edge*rim*(.14+halo*.38)*(.8+.6*N.y)*edgeLight;
    light+=damp*pow(max(dot(N,normalize(V+L)),0.),36.)*vec3(.25,.24,.25);
    #ifdef FIBER
    light+=edge*(.058+.12*halo)*pow(1.-clamp(abs(dot(N,V)),0.,1.),2.);
    #endif
    light+=key*halo*.042;
    if(part==0) light*=mix(vec3(.62,.66,.85),vec3(1.),smoothstep(20.,351.,rest.y));
    gl_FragColor=vec4(light,1.);
  }`;

const loader = new T.TextureLoader();
function atlas(src) {
  const tex = loader.load(src);
  tex.flipY = false;
  tex.anisotropy = 4;
  return { value: tex };
}
const coat = atlas(SIKA_COAT),
  head = atlas(SIKA_HEAD);
export function pelage(kind, pivot) {
  const shared = {
    head,
    coat,
    variation: { value: kind - 1 },
    dye: {
      value: new T.Vector3(
        ...[
          [1.03, 1.04, 1.02],
          [1, 0.96, 0.93],
          [0.925, 0.95, 0.98],
        ][kind]
      ),
    },
    stance: { value: [73, 58, 37][kind] },
    neckTurn: { value: new T.Matrix3() },
    pivot: { value: pivot },
    halo: { value: 0 },
    blink: { value: 0 },
    breath: { value: 0 },
    bite: { value: 0 },
    grind: { value: 0 },
  };
  function material(part) {
    return new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      uniforms: { ...shared, part: { value: part } },
    });
  }
  return {
    controls: shared,
    body: material(0),
    face: material(1),
    ear: material(2),
    antler: material(3),
    hoof: material(4),
    tail: material(5),
  };
}
