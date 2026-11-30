import { FONT, INK, PAPER } from './ink';

/** Buildings use world metres, with the foundation at y=0. */
export function drawFarmBarn(ctx:CanvasRenderingContext2D,line=INK){
 ctx.save();ctx.strokeStyle=line;ctx.lineWidth=.075;ctx.lineJoin='round';
 // Silo stands behind the barn, with a domed cap and ladder.
 ctx.fillStyle='#b9c9ae';ctx.beginPath();ctx.moveTo(2.5,0);ctx.lineTo(2.5,-3.7);ctx.quadraticCurveTo(3.2,-4.7,3.9,-3.7);ctx.lineTo(3.9,0);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle='#829781';ctx.lineWidth=.035;for(let y=-3.5;y<0;y+=.65){ctx.beginPath();ctx.moveTo(2.54,y);ctx.lineTo(3.85,y);ctx.stroke();}
 ctx.strokeStyle=line;ctx.beginPath();ctx.moveTo(3.65,0);ctx.lineTo(3.65,-3.65);ctx.moveTo(3.85,0);ctx.lineTo(3.85,-3.65);for(let y=-.2;y>-3.6;y-=.3){ctx.moveTo(3.65,y);ctx.lineTo(3.85,y);}ctx.stroke();
 ctx.fillStyle='#e66d4d';ctx.fillRect(-2.3,-3.05,4.6,3.05);ctx.strokeRect(-2.3,-3.05,4.6,3.05);
 ctx.strokeStyle='#bf513b';ctx.lineWidth=.035;for(let x=-2.15;x<2.3;x+=.28){ctx.beginPath();ctx.moveTo(x,-3);ctx.lineTo(x,0);ctx.stroke();}
 ctx.strokeStyle=line;ctx.lineWidth=.085;ctx.fillStyle='#775441';ctx.beginPath();ctx.moveTo(-2.65,-2.85);ctx.lineTo(-1.65,-4.05);ctx.lineTo(0,-4.65);ctx.lineTo(1.65,-4.05);ctx.lineTo(2.65,-2.85);ctx.lineTo(2.3,-2.85);ctx.lineTo(1.42,-3.8);ctx.lineTo(0,-4.3);ctx.lineTo(-1.42,-3.8);ctx.lineTo(-2.3,-2.85);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#e66d4d';ctx.beginPath();ctx.moveTo(-2.3,-2.88);ctx.lineTo(-1.42,-3.8);ctx.lineTo(0,-4.3);ctx.lineTo(1.42,-3.8);ctx.lineTo(2.3,-2.88);ctx.closePath();ctx.fill();
 ctx.fillStyle='#345f54';ctx.fillRect(-1.35,-2.25,2.7,2.25);ctx.strokeRect(-1.35,-2.25,2.7,2.25);ctx.strokeStyle=PAPER;ctx.lineWidth=.065;ctx.strokeRect(-1.28,-2.18,2.56,2.12);ctx.beginPath();ctx.moveTo(-1.25,-2.12);ctx.lineTo(1.25,-.1);ctx.moveTo(1.25,-2.12);ctx.lineTo(-1.25,-.1);ctx.moveTo(0,-2.15);ctx.lineTo(0,0);ctx.stroke();
 ctx.fillStyle='#325b56';ctx.fillRect(-.4,-3.7,.8,.65);ctx.strokeRect(-.4,-3.7,.8,.65);ctx.beginPath();ctx.moveTo(0,-3.7);ctx.lineTo(0,-3.05);ctx.moveTo(-.4,-3.38);ctx.lineTo(.4,-3.38);ctx.stroke();
 ctx.fillStyle='#f5df9e';ctx.fillRect(-1.13,-2.85,2.26,.38);ctx.strokeStyle=line;ctx.lineWidth=.035;ctx.strokeRect(-1.13,-2.85,2.26,.38);ctx.fillStyle=INK;ctx.font='800 .23px '+FONT;ctx.textAlign='center';ctx.fillText('FERMA MAREI',0,-2.58);
 // Hay bales and a low fence belong to the yard, away from the road.
 ctx.fillStyle='#d4ad53';for(const [x,y] of [[-3.3,-.28],[-2.8,-.28],[-3.05,-.72]]){ctx.beginPath();ctx.roundRect(x-.25,y-.23,.5,.46,.07);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(x-.12,y-.22);ctx.lineTo(x-.12,y+.22);ctx.moveTo(x+.12,y-.22);ctx.lineTo(x+.12,y+.22);ctx.stroke();}
 ctx.strokeStyle='#bd925e';ctx.lineWidth=.08;ctx.beginPath();for(let x=4.3;x<6;x+=.65){ctx.moveTo(x,0);ctx.lineTo(x,-.8);}for(const y of [-.25,-.6]){ctx.moveTo(4.2,y);ctx.lineTo(6,y);}ctx.stroke();ctx.restore();
}

export function drawRoadWorkshop(ctx:CanvasRenderingContext2D,line=INK){
 ctx.save();ctx.lineJoin='round';ctx.lineWidth=.07;ctx.strokeStyle=line;
 ctx.fillStyle='#d5b47e';ctx.fillRect(-2.5,-.15,5,.15);ctx.strokeRect(-2.5,-.15,5,.15);
 ctx.fillStyle='#f5d49c';ctx.fillRect(-2.3,-3.7,4.6,3.55);ctx.strokeRect(-2.3,-3.7,4.6,3.55);
 ctx.fillStyle='#c48955';ctx.fillRect(-2.3,-.45,4.6,.3);
 ctx.fillStyle='#ed795b';ctx.beginPath();ctx.moveTo(-2.65,-3.65);ctx.lineTo(0,-4.85);ctx.lineTo(2.65,-3.65);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle='#b64f3a';ctx.lineWidth=.04;for(let i=0;i<4;i++){const y=-3.85-i*.2,half=2.2-i*.43;ctx.beginPath();ctx.moveTo(-half,y);ctx.lineTo(half,y);ctx.stroke();}
 ctx.strokeStyle=line;ctx.lineWidth=.065;ctx.fillStyle='#315c55';ctx.fillRect(-1.5,-2.8,2.75,2.65);ctx.strokeRect(-1.5,-2.8,2.75,2.65);
 ctx.fillStyle='#8fc9bf';ctx.fillRect(-1.37,-2.67,2.49,2.52);ctx.strokeRect(-1.37,-2.67,2.49,2.52);
 ctx.strokeStyle='#579c90';ctx.lineWidth=.035;for(let y=-2.3;y<-.2;y+=.4){ctx.beginPath();ctx.moveTo(-1.34,y);ctx.lineTo(1.09,y);ctx.stroke();}
 ctx.fillStyle='#355d57';ctx.fillRect(-.35,-.48,.45,.08);ctx.strokeStyle=line;ctx.strokeRect(-.35,-.48,.45,.08);
 ctx.fillStyle=PAPER;ctx.fillRect(-1.6,-3.42,3,.45);ctx.strokeRect(-1.6,-3.42,3,.45);ctx.fillStyle=INK;ctx.font='800 .3px '+FONT;ctx.textAlign='center';ctx.fillText('ATELIER',-.1,-3.09);
 // Window and service lamp, plus recognisable stacked tyres.
 ctx.fillStyle='#315c55';ctx.fillRect(1.55,-2.55,.48,.65);ctx.strokeRect(1.55,-2.55,.48,.65);ctx.strokeStyle=PAPER;ctx.lineWidth=.035;ctx.beginPath();ctx.moveTo(1.79,-2.55);ctx.lineTo(1.79,-1.9);ctx.stroke();
 ctx.fillStyle='#ffd447';ctx.strokeStyle=line;ctx.lineWidth=.05;ctx.beginPath();ctx.arc(1.8,-3.05,.13,0,Math.PI*2);ctx.fill();ctx.stroke();
 for(const y of [-.42,-.9]){ctx.fillStyle=INK;ctx.beginPath();ctx.ellipse(2.05,y,.34,.25,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#a4b6a4';ctx.beginPath();ctx.ellipse(2.05,y,.17,.12,0,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
