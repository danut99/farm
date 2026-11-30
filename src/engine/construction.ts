import { course, groundAt, type Course } from "./courses";

/** Six seconds open, one second travel each way, two seconds closed. */
export function gateClearance(time: number, period = 10, phase = 0) {
  const t = ((time + phase) % period + period) % period / period;
  const openness = t < .6 ? 1 : t < .7 ? 1 - (t - .6) / .1 : t < .9 ? 0 : (t - .9) / .1;
  return .12 + openness * 5.38;
}

export const CONSTRUCTION_DELIVERY: Course = {
  ...course("order-construction-first-v1", "Primele materiale", "O remorca cu caramizi, o banda inversa si o poarta automata. Prima zi pe santier.",
    { sky: "#bde8f2", far: "#b8c4c3", ground: "#b78b59", sun: "#ffbe45" }, [28, 45],
    b => b.flat(32).seesaw(6).flat(1).slope(6, 1.4).flat(10).slope(6, -1.4).flat(3).bridge(6).flat(14)),
  construction: true,
  trailerCargo: 4,
  loadingAtStop: true,
  serviceStops: [{x: 5, w: 1.8, hold: 1.5, label: "INCARCARE", kind: "load"}],
  conveyors: [{x: 18, y: 0, w: 12, speed: -2.8, pulse: .45}],
  gates: [{x: 51, y: -1.4, period: 10, unlockAfter: 0}],
  landmarks: [
    {type: "site", x: -4},
    {type: "sign", x: 9, label: "BANDA INVERSA"},
    {type: "sign", x: 29, label: "PLATFORMA MOBILA · INCET"},
    {type: "sign", x: 39, label: "ASTEPTA VERDE"},
    {type: "sign", x: 58, label: "POD DE SCANDURI · INCET"},
    {type: "site", x: 79},
    {type: "sign", x: 75, label: "DESCARCARE"},
  ],
};

export const CONSTRUCTION_DEPOT: Course = {
  ...course("order-construction-depot-v1", "Depozitul de materiale", "Pozitioneaza bena la incarcare, traverseaza obstacolele si opreste la cantar.",
    {sky:"#ffe1b1",far:"#c7ab91",ground:"#a67b54",sun:"#fb8754"}, [55,85],
    b=>b.flat(34).slope(8,1.6).flat(8).slope(8,-1.6).flat(4).seesaw(6).flat(24)),
  construction:true, trailerCargo:4, loadingAtStop:true,
  serviceStops:[
    {x:16,w:1.6,hold:1.5,label:"INCARCARE",kind:"load"},
    {x:60,w:4,hold:1.5,label:"CONTROL INCARCATURA",kind:"switch"},
    {x:73,w:4,hold:2,label:"CANTAR",kind:"switch"},
  ],
  conveyors:[{x:42,y:-1.6,w:7,speed:2.8,pulse:.5}],
  gates:[{x:31,y:0,period:10,unlockAfter:0},{x:82,y:0,period:10,unlockAfter:2}],
  landmarks:[{type:"site",x:-4},{type:"sign",x:8,label:"DEPOZIT"},{type:"sign",x:24,label:"ALINIAZA BENA"},{type:"sign",x:33,label:"URCARE INCARCATA"},{type:"sign",x:41,label:"BANDA TE IMPINGE"},{type:"sign",x:49,label:"FRANEAZA LA COBORARE"},{type:"sign",x:56,label:"CONTROL INCARCATURA"},{type:"sign",x:60,label:"BALANSOAR · INCET"},{type:"sign",x:69,label:"OPRESTE LA CANTAR"},{type:"site",x:90}],
};

export const CONSTRUCTION_BRIDGE: Course = {
  ...course("order-construction-foundation-v1", "Dincolo de excavatie", "Incarca, activeaza podul peste excavatie si descarca printr-o manevra cu spatele.",
    {sky:"#cbd6ed",far:"#969fb8",ground:"#927052",sun:"#ffc46b"},[90,130],
    b=>b.flat(53).gap(10).flat(4).seesaw(6).flat(2).slope(9,2.1).flat(10).slope(9,-2.1).flat(30)),
  construction:true,trailerCargo:4,loadingAtStop:true,
  serviceStops:[
    {x:16,w:1.5,hold:1.7,label:"INCARCARE",kind:"load"},
    {x:44,w:3.6,hold:1.8,label:"ACTIVEAZA PODUL",kind:"switch"},
    {x:110,w:1.5,hold:2,label:"DESCARCARE",kind:"unload"},
  ],
  liftBridges:[{x:53,y:0,w:10,unlockAfter:1,deploySeconds:3}],
  conveyors:[{x:84,y:-2.1,w:6,speed:-2.8,pulse:.5}],
  gates:[{x:31,y:0,period:10,unlockAfter:0},{x:128,y:0,period:10,unlockAfter:2}],
  landmarks:[{type:"site",x:-4},{type:"sign",x:24,label:"CENTRUL BENEI LA INCARCARE"},{type:"sign",x:38,label:"OPRESTE PE GALBEN"},{type:"sign",x:68,label:"URCARE CU INCARCATURA"},{type:"sign",x:90,label:"COBORARE LENTA"},{type:"sign",x:103,label:"ALINIAZA BENA LA DESCARCARE"},{type:"sign",x:119,label:"OPRESTE SUB MACARA"},{type:"site",x:132}],
};

// Construction debris sits outside the loading bays, scales and gate queues.
for (const [route, centers] of [
  [CONSTRUCTION_DELIVERY, [12]],
  [CONSTRUCTION_DEPOT, [25]],
  [CONSTRUCTION_BRIDGE, [36]],
] as const) {
  for (const [i, x] of centers.entries()) {
    const y = groundAt(route, x); if (y === null) continue;
    const r = .23 + i % 2 * .06;
    route.props.push({ type: "rock", x: x - .45, y: y - r * .45, r });
    route.props.push({ type: "rock", x: x + .15, y: y - (r + .07) * .45, r: r + .07 });
    if (i % 2) route.props.push({ type: "log", x: x + 1.25, y: (groundAt(route,x+1.25) ?? y) - .22, r: .22 });
  }
  route.landmarks!.push({ type: "sign", x: centers[0] - 3, label: "MATERIALE CAZUTE · DOZEAZA" });
}
