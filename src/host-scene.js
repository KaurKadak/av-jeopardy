// The sticker and typography share a centered 1600 × 900 stage.
const tau = 2 * Math.PI;
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));

export function drawScene(c, photo, crew, friends, t) {
  const scale = Math.min(c.canvas.width / 1600, c.canvas.height / 900);
  const w = c.canvas.width / scale, h = c.canvas.height / scale;
  const left = 800 - w / 2, right = 800 + w / 2, bottom = 450 + h / 2;
  c.setTransform(scale, 0, 0, scale, -left * scale, (bottom - 900) * scale);
  function oval(x, y, rx, ry, color, angle = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, tau);
    c.fill();
  }
  function gradient(y, end, a, b) {
    const g = c.createLinearGradient(0, y, 0, end);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  c.fillStyle = gradient(0, 500, '#188fe4', '#a8f4f4');
  c.fillRect(left, 900 - bottom, w, h);
  c.save();
  c.translate(800, 490);
  c.rotate(t * .028);
  c.fillStyle = '#ffffff22';
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w+h, 0);
    c.lineTo(w+h, (w+h)*.11);
    c.fill();
  }
  c.restore();
  oval(800, 490, 292, 292, '#fff3a0');
  for (let i = 0; i < 7; i++) {
    const x = right + 240 - (i * (w+480) / 7 + t * 26) % (w+480);
    const y = 225 + 87 * (i % 3);
    oval(x, y, 125, 12, '#ffffffda');
    oval(x-32, y-15, 47, 33, '#ffffffda');
    oval(x+24, y-8, 36, 22, '#ffffffda');
  }
  function wave(y, amplitude, speed, color) {
    c.beginPath();
    c.moveTo(left, bottom);
    for (let x = left; x <= right+10; x+=10) {
      c.lineTo(x, y + amplitude * Math.sin(x*.014 + speed*t) + amplitude*.45*Math.cos(x*.033+t*2));
    }
    c.lineTo(right, bottom);
    c.fillStyle = color;
    c.fill();
  }
  wave(460, 7, 1, '#fff');
  wave(471, 7, 1, '#0cc1ce');
  // The cheering boat rides the far wave, behind the hosts and their spray.
  const cheer = smooth((t - 1.1) / .7);
  const hop = Math.max(0, Math.sin((t - 1.45) * 7)) ** 2;
  const boatX = left-240 + (1612-left)*smooth((t-2.5)/3.2) + 10*Math.sin(t*1.6);
  const boatY = 527 + 8*Math.sin(t*3) - 24*hop*cheer;
  c.save();
  c.translate(boatX, boatY);
  c.rotate(.05*Math.sin(t*3.5) + .025*hop);
  oval(0, 0, 201, 12, '#057bad');
  c.drawImage(crew, -201, -268, 402, 268);
  for (let i=0; i<24; i++) {
    const f = (t + i*.618)%1;
    oval((i%2 ? 1 : -1)*(118+98*f), -8-65*f*(1-f), 13*(1-f), 5*(1-f), '#edffff');
  }
  // Comic emphasis strokes fan out from the waving hands.
  c.lineCap = 'round';
  for (const [px, py, tilt] of [[-98,-237,-.6],[52,-280,.25]]) {
    c.save();
    c.translate(px,py);
    c.rotate(tilt);
    c.globalAlpha = cheer*(.55+.45*hop);
    for (let j=-1; j<=1; j++) {
      c.save();
      c.rotate(j*.62);
      c.beginPath();
      c.moveTo(0,-6-hop*4);
      c.lineTo(0,-20-hop*13+(j ? 4 : 0));
      c.lineWidth=10;
      c.strokeStyle='#102858';
      c.stroke();
      c.lineWidth=5;
      c.strokeStyle='#ffdf57';
      c.stroke();
      c.restore();
    }
    c.restore();
  }
  c.restore();
  wave(537, 15, 2, '#078dc8');
  wave(610, 21, 2.4, gradient(580, 930, '#0b6eba', '#08276a'));
  const pull = smooth((t-13)/4);
  for (let i=0; i<75; i++) {
    const pos = (i*.618 + t*.06 + pull*1.6) % 1;
    oval(right-pos*w, 495+(i*137)%400, 6+i%35, 2+i%3, '#b8fbff60');
  }
  drawFriends(c, friends, t);
  if (t < 10) return;
  const settle = Math.max(0, t-17);
  const bounce = Math.exp(-2.2*settle)*Math.cos(5*settle);
  const x = (left-570)*(1-pull) + (800+145*bounce)*pull;
  const y = 466 + 45*(1-pull) + (7+34*(1-smooth(settle)))*Math.sin(7*t);
  const angle = .018*Math.sin(t*3) - .11*Math.sin(pull*Math.PI) + .09*Math.sin(6*settle)*Math.exp(-2*settle);
  const size = 780 + 238*pull;
  const speed = 1+5*Math.sin(Math.PI*pull);
  oval(x, y+size*.22, size*.54, 46, '#03246866');
  // Spray follows ballistic arcs as the tube hits the water.
  for (let i=0; i<170; i++) {
    const phase = (t*1.25+i*.618)%1;
    const side = i%2 ? 1 : -1;
    const reach = 95+(i*73)%340;
    const lift = (30+i%17*6)*(1+speed*.28+2*Math.exp(-5*(t-17.05)**2));
    const dx = side*(size*.35+phase*reach)-phase*35*speed;
    const dy = size*.19-4*lift*phase*(1-phase);
    const radius = (1-phase)*(5+i%14);
    oval(x+dx,y+dy,radius,radius*1.7,i%3 ? '#ffffffeb' : '#62ebff',side*.65);
  }
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.drawImage(photo,-size/2,-size/4,size,size/2);
  c.restore();

  // Transform the actual tow eye with the tube, keeping the rope attached.
  const u=size*(1050/1774-.5), v=size*(740/1774-.25);
  const ax=x+u*Math.cos(angle)-v*Math.sin(angle);
  const ay=y+u*Math.sin(angle)+v*Math.cos(angle);
  const slack=280*(1-smooth((t-11.7)/1.3))+65*smooth(settle);
  const endY=790+20*Math.sin(t*3);
  const rope=new Path2D();
  c.save();
  c.globalAlpha = smooth((t-10)/.6);
  rope.moveTo(ax,ay);
  rope.quadraticCurveTo((ax+right)/2,(ay+endY)/2+slack,right+30,endY);
  c.save();
  c.lineCap='round';
  for (const [width,color] of [[15,'#142952'],[10,'#fff6d5'],[6,'#eb9027']]) {
    c.lineWidth=width;
    c.strokeStyle=color;
    if(width===6) c.setLineDash([4,12]);
    c.stroke(rope);
  }
  c.restore();
  oval(ax,ay,10,9,'#142952');
  oval(ax,ay,6,5,'#ffcb43');
  c.restore();
}

// Source rectangles on the transparent sheet, then stage position and cue times.
const cameos = [
  { crop: [32,0,520,506], x: 296, y: 690, height: 434, enter: 4.3, exit: 8.6 },
  { crop: [633,0,236,514], x: 702, y: 658, height: 540, enter: 5.5, exit: 8.8 },
  { crop: [80,515,600,509], x: 1040, y: 730, height: 390, enter: 6.7, exit: 9 },
  { crop: [813,515,611,509], x: 450, y: 705, height: 463, enter: 9.2, exit: 13.3 },
  { crop: [993,0,512,506], x: 1000, y: 773, height: 492, enter: 10.9, exit: 13.5 },
];

function drawFriends(c, sheet, t) {
  for (const { crop, x, y, height, enter, exit } of cameos) {
    const age = t - enter;
    if (age < 0 || t > exit+.55) continue;
    const rise = smooth(age/.48) - smooth((t-exit)/.55);
    const width = height * crop[2] / crop[3];
    const bob = Math.sin(age*5)*9;
    const lift = age > .48 ? 40*Math.sin((age-.48)*9)*Math.exp(-3*(age-.48)) : 0;
    c.save();
    c.translate(x, y+bob);
    // Clip the sticker at the moving waterline.
    c.beginPath();
    c.rect(-width, -height-100, width*2, height+100);
    c.clip();
    c.translate(0, (height+50)*(1-rise)-lift);
    c.rotate(.05*Math.sin(age*4));
    c.drawImage(sheet, ...crop, -width/2, -height, width, height);
    c.restore();
    c.save();
    c.globalAlpha=rise;
    c.fillStyle='#b9ffff';
    c.beginPath();
    c.ellipse(x,y+bob,width*.51,10,0,0,tau);
    c.fill();
    for(let i=0;i<18;i++) {
      const phase=(age*1.6+i*.618)%1;
      const dx=(i%2 ? 1 : -1)*width*(.32+.25*phase);
      const dy=-4*phase*(1-phase)*(25+85*Math.exp(-age*2));
      c.beginPath();
      c.ellipse(x+dx,y+bob+dy,6*(1-phase),12*(1-phase),dx/width,0,tau);
      c.fill();
    }
    c.restore();
  }
}
