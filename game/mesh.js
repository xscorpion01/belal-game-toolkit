// Shared flat-shaded geometry. Coordinates in metres, +Z forward, +Y up.
'use strict';
const TAU = Math.PI * 2;
const { sin, cos, hypot } = Math;
const color = hex => [hex >> 16, (hex >> 8) & 255, hex & 255];
const GLASS = 2, PAINT = 3, LIGHT = 4, PLATE = 6, BRAKE = 7;
const identity = p => p;

class Mesh {
  constructor() {
    this.vertices = [];
    this.transform = identity;
  }
  // Transform a group of parts without adding scene nodes or draw calls.
  at(x,y,z,yaw,build,pitch=0,roll=0,scale=1) {
    const parent = this.transform;
    const a=cos(yaw), b=sin(yaw), c=cos(pitch), d=sin(pitch), e=cos(roll), f=sin(roll);
    this.transform = ([i,j,k]) => {
      const u=i*e-j*f, v=(i*f+j*e)*c-k*d, w=(i*f+j*e)*d+k*c;
      return parent([x+(u*a+w*b)*scale,y+v*scale,z+(w*a-u*b)*scale]);
    };
    build(this);
    this.transform = parent;
  }
  face(hex,mat,...points) {
    const [a,b,c,d] = points.map(this.transform);
    const u=b.map((v,i)=>v-a[i]), v=c.map((q,i)=>q-a[i]);
    const nx=u[1]*v[2]-u[2]*v[1], ny=u[2]*v[0]-u[0]*v[2], nz=u[0]*v[1]-u[1]*v[0];
    const len=hypot(nx,ny,nz)||1;
    const attrs=[nx/len,ny/len,nz/len,...color(hex),mat];
    const add=(p,s,t)=>this.vertices.push(...p,...attrs,s,t);
    add(a,0,0); add(b,1,0); add(c,1,1);
    if(d){ add(a,0,0); add(c,1,1); add(d,0,1); }
  }
  box(x,y,z,w,h,l,hex,mat=0) {
    const i=x-w/2,j=x+w/2,a=y-h/2,b=y+h/2,k=z-l/2,m=z+l/2;
    const p=[i,a,k],q=[j,a,k],r=[j,b,k],s=[i,b,k];
    const P=[i,a,m],Q=[j,a,m],R=[j,b,m],S=[i,b,m];
    this.face(hex,mat,q,p,s,r);
    this.face(hex,mat,P,Q,R,S);
    this.face(hex,mat,p,P,S,s);
    this.face(hex,mat,Q,q,r,R);
    this.face(hex,mat,s,S,R,r);
    this.face(hex,mat,p,q,Q,P);
  }
  ground(x,y,z,w,d,hex,mat=0) {
    this.face(hex,mat,[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]);
  }
  cylinder(x,y,z,r,h,hex,n=10,top=r,mat=0) {
    const point=(i,radius,v)=>[x+sin(i*TAU/n)*radius,v,z+cos(i*TAU/n)*radius];
    const lo=y-h/2, hi=y+h/2;
    for(let i=0;i<n;i++){
      const a=point(i,r,lo),b=point(i+1,r,lo),c=point(i+1,top,hi),d=point(i,top,hi);
      if(top) {
        this.face(hex,mat,a,b,c,d);
        this.face(hex,mat,[x,hi,z],d,c);
      } else this.face(hex,mat,a,b,c);
      this.face(hex,mat,[x,lo,z],b,a);
    }
  }
  // Horizontal rings with bevelled corners, back and front widths can differ.
  hull(rings,hex,mat=0) {
    const loops=rings.map(([y,back,front,w,b=.12,t=w])=>[
      [-w+b,y,back],[w-b,y,back],[w,y,back+b],[t,y,front-b],
      [t-b,y,front],[-t+b,y,front],[-t,y,front-b],[-w,y,back+b]
    ]);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      for(let k=1;k<loops.length;k++){
        const a=loops[k-1],b=loops[k];
        this.face(hex,mat,a[j],a[i],b[i],b[j]);
      }
      if(i>0 && i<7){
        const a=loops[0],b=loops[loops.length-1];
        this.face(hex,mat,a[0],a[i],a[j]);
        this.face(hex,mat,b[0],b[j],b[i]);
      }
    }
  }
}
