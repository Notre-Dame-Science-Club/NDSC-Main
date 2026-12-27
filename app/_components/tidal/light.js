export const accretion = /* glsl */ `varying vec2 tex;
uniform float aspect,age,pass,dia,depart,velocity,pixel,palette;
uniform vec2 aim,tilt;
const float PI=3.14159265;
const float tau=6.283185307;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float h(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);
}
float ridges(vec2 p){
 float nod=0.;float a=.48;
 for(int j=0;j<5;j++){nod+=a*n(p);a*=.55;p=vec2(1.89*p.x-.17*p.y,.21*p.x+2.08*p.y)+9.7;}
 return nod;
}
float sq(float x){return x*x;}
float ss(float x,float v){return exp(-abs(x)*v);}
float star(vec2 p,float z){
 vec2 j=p*z,i=floor(j),f=fract(j)-.5;
 float k=h(i);f+=vec2(h(i+3.),h(i+7.))*.68-.34;
 return smoothstep(.89,1.,k)*exp(-dot(f,f)*460.)*(.66+.34*sin(k*1540.+age*1.1));
}
// Trace a ray in inverse radius. b and radius use the Schwarzschild radius as the unit.
vec2 crossPlane(float b,float psi){
 float u=0.,d=1./max(.29,b),stepSize=psi/14.;
 for(int j=0;j<14;j++){
  d+=.5*stepSize*u*(1.5*u-1.);u=clamp(u+stepSize*d,-1.,1.3);d+=.5*stepSize*u*(1.5*u-1.);
 }
 float primary=u;
 if(b>2.48&&b<4.8){
  stepSize=PI/16.;
  for(int j=0;j<16;j++){
   d+=.5*stepSize*u*(1.5*u-1.);u=clamp(u+stepSize*d,-1.,1.3);d+=.5*stepSize*u*(1.5*u-1.);
  }
 }else u=-1.;
 return vec2(primary,u);
}
vec3 gas(float inv,float phi,float dop,float echo){
 if(inv<.013||inv>.375)return vec3(0.);
 float R=1./inv;float r=log(R/3.);
 float at=age*1.26+pass*.42;
 // Crossfade two short-lived patches of differentially rotating gas.
 float q0=pow(3.*inv,1.5),t0=mod(at,5.)-2.5,t1=mod(at+2.5,5.)-2.5;
 float theta=phi-r*1.94;
 vec2 d0=vec2(cos(theta-t0*q0),sin(theta-t0*q0)),d1=vec2(cos(theta-t1*q0),sin(theta-t1*q0));
 float w=sq(cos(t0*.62831853));
 float rad=r*28.;
 float grain=mix(ridges(d1*vec2(2.9,3.9)+vec2(rad,rad*.2)+floor((at+2.5)*.2)*61.),ridges(d0*vec2(2.9,3.9)+vec2(rad,rad*.2)+floor(at*.2)*57.),w);
 float trail=n(vec2(r*78.+grain*2.4+cos(3.*phi-at*q0*.41),sin(phi*4.-at*.25)+2.*r));
 float filaments=n(vec2(r*237.+grain*4.+trail*2.4,grain*4.+r*13.));
 float gasDensity=pow(max(.04,grain),2.65)*3.9;
 float white=mix(n(d1*2.6+r*2.8+floor((at+2.5)*.2)*17.),n(d0*2.6+r*2.8+floor(at*.2)*27.),w);float fine=n(vec2(sin(theta),cos(theta))*2.8+vec2(239.*r,27.*grain))*.14+.92;float light=fine*(.23+2.33*white*white)*gasDensity*(.26+1.75*trail*trail)*(.54+filaments)+.03;
 float hot=smoothstep(2.89,3.5,R)*pow(3./R,2.35)*(1.-smoothstep(25.,72.,R));
 float D=clamp(1.+dop*sqrt(inv)*.91,.42,1.52);
 vec3 tint=mix(vec3(.59,.105,.018),vec3(1.,.485,.16),smoothstep(.02,.32,inv));
 tint=mix(tint,vec3(1.,.86,.64),smoothstep(.14,.36,inv)*(.35+.44*D));
 float f=hot*(light*2.35+.25)*D*D*D*(1.-.4*echo);
 return tint*f;
}
vec3 horizon(vec2 p,float turn,float radius){
 float inc=mix(.142+.021*sin(age*.54)+tilt.y*.21,1.567,turn);
 float bank=mix(.167+.035*sin(age*.32)+tilt.x*.31,.68,turn);
 vec2 v=rot(-bank)*p/radius;
 float x=v.x,y=v.y,r=max(length(v),.0001),u=y/r;
 float b=r*2.598076;
 float c=cos(inc),s=sin(inc);
 float psi=atan(s,-u*c);
 float phi=atan(y,x*s);
 vec2 z=crossPlane(b,psi);
 float dop=-x/max(.0001,length(vec2(x,y/s)))*c;
 vec3 outL=gas(z.x,phi,dop,0.);
 if(z.y>0.)outL+=gas(z.y,phi+PI,-dop,1.);
 float inside=smoothstep(.97,1.05,r);
 float hotEdge=1.-.40*clamp(x,-1.,1.);
 float halo=ss(r-1.,3.5)*.048+ss(r-1.,18.)*.14+ss(r-1.,86.)*.4+ss(r-1.,315.)*1.7;
 vec3 burn=vec3(1.,.49,.155);
 float stream=n(vec2((x*.34-age*.093),y*46.))*.72+.65;
 float upper=.85+.25*sin(phi*4.-age*1.44)+.2*cos(11.*phi+age*2.);
 outL+=burn*hotEdge*halo*upper*smoothstep(-.45,.4,(y+.36));
 float streak=(ss(y+.46,3.9)*.136+ss(y+.5,12.)*.08+ss(y+.57,1.28)*.047)*exp(-abs(x)*.38);
 outL+=streak*burn*stream*hotEdge*(1.-turn);
 outL+=burn*(.045+.08*turn)*ss(r-1.48,2.15)*hotEdge*inside;
 // luminous matter seen edge-on and a soft scatter into the vacuum
 float scatter=ss(r-1.37,1.26)*(.060+.033*upper);
 outL+=vec3(1.,.37,.092)*scatter*(1.-.4*turn)*inside;
 return outL;
}
vec3 helix(vec2 q,float f,float R){
 float r=max(.0002,length(q)),a=atan(q.y,q.x);
 float ring=dia*.5;
 float turn=smoothstep(1.4,3.15,f);
 float settle=smoothstep(3.,4.87,f);
 float dist=r/ring;
 float speed=age*.33+f*1.14;
 float T=a-1.75*log(.06+dist)+speed;
 float emerge=(1.-smoothstep(4.5,5.65,f));
 float z=log(.012+dist);
 vec2 radial=vec2(z*9.+age*1.65+f*8.,sin(3.*T)*1.6);
 float textureField=ridges(radial);
 float rim=ss(r-R,34.)*.165+ss(r-R,128.)*.47+ss(r-R,720.)*1.84;
 float sweep=.64+.34*sin(3.*a+speed*3.)+.16*sin(7.*a-speed*2.);
 vec3 light=mix(vec3(.46,.55,1.),vec3(1.,.435,.114),.53+.44*cos(a*3.+age*.9-2.*z));
 vec3 halo=light*rim*sweep*(1.-.91*settle);
 float depth=ss(z-.05,1.04)*smoothstep(.065,.35,dist);
 float warp=n(vec2(4.*cos(T),sin(T)*4.)+z*1.8);
 float lines=abs(sin((z*68.+7.*textureField-12.*age)+f*14.));
 float arc=sq(.5+.5*cos(3.*T))*ss(z,1.05);
 halo+=light*(.11+arc*.6)*depth*pow(textureField,2.4)*(.34+1.74*pow(lines,6.))*(1.-settle);
 halo+=light*(.14+textureField*.33)*arc*(1.-settle);
 float angle=a-1.5707963+(1.-settle)*(z*1.03-.64*sin(age*.172)+1.33);
 float rose=.637*max(.0,cos(3.*angle));
 float wire=abs(dist-rose);
 halo+=vec3(1.,.29,.075)*(.5*ss(wire,18.)+ss(wire,176.)*.68)*smoothstep(.04,.21,dist)*(.58+.46*warp)*smoothstep(2.7,3.8,f)*emerge;
 float pulse=.76+.22*cos(a*3.+age*1.7);
 halo+=light*(.021*ss(dist-1.,2.)+.095*ss(dist-1.098-.033*sin(3.*a+age),83.))*pulse*settle;
 return halo;
}

// Approach the pole. The beam and the light echo share the same axis as the gas disc.
vec3 plume(vec2 p, float axis, float flare){
 float zoom = .85 + .24 * sin(pass*1.9) + .05*tilt.y;
 vec2 q=p/zoom;
 vec2 v=rot(-.99-.22*tilt.x-.12*sin(age*.33))*q;
 float x=abs(v.x), r=max(.0001,length(q)), a=atan(q.y,q.x);
 float jetTime=age*.90+pass*2.1;
 float jetWidth=.004+.084*x;
 float off=v.y+(.053*sin(14.*x-jetTime)+.011*cos(37.*x-jetTime*1.7))*v.x;
 float lane=off/jetWidth;
 float gas=n(vec2(x*21.-jetTime*4.,lane*.56))+.36*n(vec2(x*48.-jetTime*9.,lane*2.4));
 float jet=.14*ss(lane*.25,1.)+.85*exp(-lane*lane*1.04)*gas+ss(lane,6.)*1.9;
 float knot=pow(.5+.5*cos(46.*x-jetTime*6.),4.);vec3 c=vec3(.25,.62,1.)*jet*(.61+.83*knot)*axis*exp(-3.9*x)*smoothstep(.06,.19,x);
 c+=axis*vec3(.38,.66,1.)*(.005/(r+.022)+.6*ss(r-.162,45.)*exp(-24.*abs(v.y)));
 if(flare>.001){
  float cloudTime=age*.073;
  float path=smoothstep(1.68,3.4,pass);
  float radius=.08+.52*path;
  vec2 w=rot(.22*log(.1+r)-.1*cloudTime)*q/(radius+.13);
  float cloud=ridges(w*3.85+vec2(2.33,-.68*cloudTime));
  float veils=ridges(w*6.2+vec2(1.09,-.31)*cloud+vec2(.1,cloudTime));
  float knots=ridges(w*18.+vec2(1.67*veils+.93*cloud,.58*cloud));
  float fold=cloud*.53+veils*.35+knots*.12;
  float shell=r/radius-(.82+.16*sin(a*3.+.51*age)+.73*(fold-.5));
  float skin=ss(shell,5.)*(.39+sq(knots)*1.82);
  float seam=ss(shell+.041*(knots-.5),53.)+.44*ss(shell-.09*veils,32.);
  float ion=smoothstep(.27,.74,fold+.07*sin(3.*a+age*.27));
  vec3 hue=mix(vec3(.048,.28,.7),vec3(.92,.22,.043),ion);
  float dust=smoothstep(.16,.77,knots*.65+veils*.35);
  c+=flare*(hue*(.73*skin*dust+.57*seam*knots)+vec3(.11,.27,.61)*pow(max(0.,cloud),3.7)*ss(shell,1.51));
  c+=flare*vec3(.93,.79,.55)*sq(dust)*.5*ss(shell+.028,89.)*knots;
  c+=vec3(.55,.8,1.)*star(q+tilt*.02,75.)*flare*(.27+knots)*1.84;
 }
 return c;
}


// A broad dust lane and a thinner field of ionised gas. The sky shares
// the lens coordinates but drifts much more slowly than the inner disk.
vec3 stellarCloud(vec2 atSky, float v) {
 vec2 q=rot(.43)*atSky*vec2(1.,1.12)+vec2(age*.003,-age*.0017);
 float curl=n(q*4.65+v*1.9);
 vec2 field=q+vec2(v-.5,curl-.5)*.118;
 float fog=ridges(6.2*field+vec2(7.32,1.83));
 float wisps=ridges(field*vec2(19.4,34.7)+vec2(fog*2.3,curl*1.3));
 float dust=abs(field.y+.06-.23*sin(field.x*3.6)+.27*(fog-.55)+.11*(wisps-.51));
 float cloud=exp(-4.35*dust)*( .18+1.5*smoothstep(.38,.89,fog+wisps*.19) );
 float strand=exp(-17.*dust)*smoothstep(.35,.88,wisps)*.7;
 float side=smoothstep(-.3,.34,field.x-.5*field.y+.48*(fog-.55));
 vec3 pigment=mix(vec3(.026,.155,.265),vec3(.33,.056,.073),side);
 vec3 edge=mix(vec3(.22,.44,.51),vec3(.59,.22,.135),side);
 if(palette>.5){
   vec3 baseTint=palette<1.5?vec3(.4,.084,.025):vec3(.036,.176,.32);
   pigment=mix(baseTint*.45,baseTint,side);
   edge=palette<1.5?vec3(.93,.47,.14):vec3(.17,.64,.73);
 }
 float shadow=1.-.84*smoothstep(.49,.77,wisps*.44+fog*.72);
 float glow=.28+1.26*sq(wisps);
 return (pigment*cloud*glow+edge*strand)*shadow
       + vec3(.025,.029,.094)*v*v;
}
void main(){
 vec2 uv=tex-aim;
 vec2 p=uv*vec2(aspect,1.);
 float t=smoothstep(.28,1.76,pass),fly=smoothstep(1.4,2.86,pass);
 float rad=mix(min(.164,aspect*.29),min(.258,aspect*.329),t);
 rad*=1.+.015*sin(.61*age)+.055*tilt.y;
 rad=mix(rad,dia*.5,fly)*(1.+.033*velocity);
 float d=max(.0001,length(p));
 vec2 warp=p*(1.+.038*rad/(.002+d*d))+.14*tilt+.017*pass;
 float deep=smoothstep(1.94,2.9,pass);
 float screen=mix(smoothstep(.98,1.45,d/rad),1.,deep);
 float stars=.56*star(warp,59.)+.27*star(warp,103.)+.96*star(warp,28.);
 float veil=ridges(warp*3.3+vec2(age*.018,0.));
 float openSky=(1.-smoothstep(1.25,2.32,pass))+.32*smoothstep(3.26,5.4,pass);
 vec3 mist=vec3(0.);
 if(openSky>.01) {
   vec2 skyCoords=warp*.83+vec2(.043*tilt.x,.038*tilt.y);
   mist=stellarCloud(skyCoords,veil)*openSky*smoothstep(.09,.49,tex.y);
 }
 vec3 light=(vec3(.062,.093,.18)*pow(veil,3.)+mist+mix(vec3(.85,.93,1.),vec3(1.,.68,.45),veil)*stars)*screen;
 if(pass<2.46)light+=horizon(p,t,rad)*(1.-smoothstep(1.45,2.32,pass));
 float axis=smoothstep(.57,1.4,pass)*(1.-smoothstep(1.51,2.15,pass));
float flare=smoothstep(1.32,2.14,pass)*(1.-smoothstep(2.61,3.62,pass));
if(pass>.57&&pass<3.62)light+=plume(p,axis,flare);
if(pass>1.4)light+=helix(p,pass,rad)*smoothstep(1.4,2.33,pass)*(1.-depart);
 vec3 color=vec3(.002,.003,.007)+light;
 color=pow(vec3(1.)-exp(-color*1.82),vec3(.82));
 color+=(h(gl_FragCoord.xy+floor(age*13.))-.5)*.015;
 gl_FragColor=vec4(color,1.);
}`;

export const particles = /* glsl */ `uniform float aspect,age,pass,dia,pixel,density,depart,velocity;
uniform vec2 aim,tilt;
attribute vec2 seeds;
varying float strength;
varying vec3 fire;
const float pi=3.14159265;
mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec2 unit(float a){return vec2(cos(a),sin(a));}
float sq(float a){return a*a;}
void main(){
 vec2 dest=position.xy;
 float family=position.z,rand=seeds.x,t=seeds.y;
 float r=length(dest),a=atan(dest.y,dest.x),angle=rand*6.2832;
 float turn=smoothstep(.28,1.76,pass);
 float climb=smoothstep(1.45,2.64,pass);
 float wave=sin(age*.51);
 float inc=mix(.142+.021*sin(age*.54)+tilt.y*.21,1.567,turn);
 float bank=mix(.167+.035*sin(age*.32)+tilt.x*.31,.68,turn);
 float R=3.1+16.*t*t;
 float phi=angle+age*1.21*pow(3./R,1.5)+pass*.53;
 vec2 disk=unit(phi)*vec2(1.,sin(inc));
 float c=-sin(phi)*cos(inc);
 float impact=sqrt(R*R*dot(disk,disk)+R*sq(1.-c));
 float scale=mix(min(.164,aspect*.29),min(.258,aspect*.329),turn)*(1.+.015*sin(.61*age)+.055*tilt.y);
 vec2 orbit=spin(bank)*normalize(disk)*impact*.3849*scale;
 float dur=family<.5?.86:family<1.5?.92:family<2.5?.79:1.07;
 float entry=family<.5?3.51:family<1.5?4.02:family<2.5?3.73:4.40;
 float offset=(family>2.5?.13*sin(a):.11*cos(a*3.))+rand*.26;
 float lock=smoothstep(entry+offset,entry+dur+offset,pass),loose=1.-lock;
 float z=log(.055+2.*r);
 float sway=age*.33+pass*1.14;
 float tri=floor(.5+3.*a/6.283185)*2.094395;
 float rope=tri+z*1.75-sway+(.5-t)*.33;
 float spiral=1.5708-z*1.03+age*.11-1.33;
 float plait=smoothstep(2.56,3.86,pass);
 float bend=mix(rope,a+spiral,plait)+1.7*loose*(rand-.5);
 float base=dia*r;
 float ra=base+(1.-plait)*(.06+.48*t*t)+.093*(rand-.42)*loose;
 vec2 vortex=unit(bend)*ra;
 float k=smoothstep(2.92,4.21,pass);
 if(family>1.5&&family<2.5){
  float f=1.-smoothstep(3.,4.87,pass);
  vec2 stream=spin(f*(-z*1.03+.64*sin(age*.172)-1.33))*dest*dia;
  vortex=mix(vortex,stream,k);
 }else if(family<.5){
  vortex=spin(-age*.21-pass*.52)*dest*dia*(1.+loose*(rand-.5)*.19)+vortex*(1.-k)*.19;
 }
 vec2 q=mix(orbit,vortex,climb);
 // Final coordinates come from the four families of paths in the supplied emblem.
 float breath=1.+.012*wave;
 vec2 crest=dest*dia*breath;
 float roll=tilt.x*.38+.087*sin(age*.45);
 float pitch=tilt.y*.37+.06*cos(age*.54);
 crest.y*=cos(pitch);crest.x*=cos(roll);
 crest=spin(.019*sin(age*.54)-tilt.x*.056)*crest/(1.+crest.x*sin(roll)*.68-crest.y*sin(pitch)*.64);
 float vapour=smoothstep(.955,1.,t);
 float spark=.5+.5*cos(3.*a-9.*r-2.1*age);
 if(family<.5){
   crest=spin(-age*.165)*crest;
   if(t>.95)crest=spin(-age*(.13+rand*.17))*crest*(1.+.23*vapour*(.5+.5*sin(age*1.3+rand*31.)));
 }
 q=mix(q,crest,lock);
 q=spin(-depart*(.55+1.18*t))*q*(1.+depart*depart*(1.1+t*4.7));
 gl_Position=vec4(2.*(aim+q/vec2(aspect,1.))-1.,0.,1.);
 float gleam=pow(.5+.5*cos(3.*a-1.8*age-r*8.),8.);
 float sheen=pow(.5+.5*sin((dest.x+dest.y*.45)*8.-age*1.9),6.);
 vec3 baseCol=mix(vec3(1.,.53,.21),vec3(.55,.7,1.),smoothstep(.7,.96,t)*climb);
 vec3 gold=mix(vec3(.99,.58,.26),vec3(1.,.976,.85),.33+.37*gleam+.3*sheen);
 if(family>2.5)gold=mix(vec3(.99,.72,.405),vec3(1.,.96,.85),.67+.33*sheen);
 if(family>1.5&&family<2.5)gold=mix(vec3(1.,.202,.07),vec3(1.,.91,.62),.08+.82*pow(spark,6.));
 if(family>.5&&family<1.5)gold=mix(gold,vec3(1.,.93,.74),.55+.43*cos(age*3.5-r*64.));
 fire=mix(baseCol,gold,lock)*(.89+.11*rand);
 float fuel=step(.981,fract(rand*22.))*(.19+.45*t)*smoothstep(.07,.32,length(orbit));
 float glint=.58+.42*sin(age*2.14+rand*64.);
 float maxLight=mix(.019,.105,smoothstep(2.6,4.16,pass));
 float glow=step(rand,maxLight)*(.24+.49*t)*glint;
 strength=mix(mix(fuel,glow,climb),.98,smoothstep(.71,.999,lock))*(1.-depart);
 gl_PointSize=mix(max(1.23,(.78+1.51*t*t)*density),max(1.68,dia*pixel*density*.00343),lock);
 if(strength<.014)gl_Position=vec4(3.,3.,3.,1.);
}`;

export const glints = /* glsl */ `varying vec3 fire; varying float strength;
void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(fire,strength*(1.-smoothstep(.25,.505,r)));}`;
