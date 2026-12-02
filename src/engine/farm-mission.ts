import { FARM_CONTRACTS } from "./farm-contracts";
import { farmApproachGround, farmEntrance } from "./farm-approach";
import { HAY_JOBS, type HayJob } from "./hay";
export const FARM_MISSION_ID = "farm-first-furrow-v1";
export const FARM_PLOT = {
  start: 32,
  end: 64,
  parkedPlough: 6,
  gate: 18,
  parking: 72,
  contactOffset: 1.95,
  cells: 128,
};
export type FarmStage = "couple" | "gate" | "drive" | "work" | "lift" | "park" | "finished";
export function hardSoil(x: number) {
  return (x >= 40 && x < 45) || (x >= 55 && x < 59);
}
export function farmGround(x: number) {
  if (x > 19 && x < 26) return -0.45 * Math.sin(((x - 19) / 7) * Math.PI) ** 2;
  if (x > 26 && x < 31) return -0.2 * Math.sin(((x - 26) / 5) * Math.PI) ** 2;
  return 0;
}

/** One complete playable furrow. Progress comes only from the plough's swept ground contact. */
export class FarmMission {
  readonly contract: {
    id: string;
    title: string;
    tool: "plough" | "disc" | "seeder" | "mower" | "rake" | "baler";
    model: "t18" | "t40";
    end: number;
    first: number;
    replay: number;
    maxSpeed: number;
    story: string;
    outcome: string;
  };
  readonly plot;
  constructor(
    readonly contractIndex = 0,
    quickStart = false,
    readonly fieldActivity = false,
    approach = false,
    readonly hayJob?: HayJob | "harvest",
    tractorModel?: "t18" | "t40",
    readonly toolSize?: "t18" | "t40",
  ) {
    const hay = hayJob && hayJob !== "harvest" ? HAY_JOBS.find((item) => item.id === hayJob)! : null;
    this.contract =
      hayJob === "harvest"
        ? {
            ...FARM_CONTRACTS[0],
            id: "farm-harvest",
            title: "Seceratul recoltei",
            tool: "seeder" as const,
            first: 0,
            replay: 0,
            outcome: "Recolta este secerată. Adu tractorul și remorca.",
          }
        : hay
          ? {
              ...FARM_CONTRACTS[0],
              id: `hay-${hay.id}`,
              title: hay.title,
              tool: hay.id,
              first: hay.reward,
              replay: hay.reward,
              outcome: "Lucrarea este gata. Continuă misiunea de fân.",
            }
          : (FARM_CONTRACTS[contractIndex] ?? FARM_CONTRACTS[0]);
    if (tractorModel && !hayJob) this.contract = { ...this.contract, model: tractorModel };
    const end = contractIndex < 3 ? 64 : 100;
    this.plot = {
      ...FARM_PLOT,
      parkedPlough:
        fieldActivity && contractIndex === 1 ? 10 : fieldActivity && contractIndex === 2 ? 8 : FARM_PLOT.parkedPlough,
      end,
      parking: end + 8,
      cells: Math.round((end - FARM_PLOT.start) * 4),
    };
    this.soil = Array<boolean>(this.plot.cells).fill(false);
    const passes = contractIndex < 3 ? (!hayJob && toolSize === "t40" ? 2 : 3) : !hayJob && toolSize === "t18" ? 7 : 5;
    this.strips = Array.from({ length: fieldActivity ? passes : 1 }, () => Array<boolean>(this.plot.cells).fill(false));
    this.harvestDirections = this.strips.map((row) => row.map(() => 0));
    this.soil = this.strips[0];
    this.stripEvents = this.strips.map(() => new Set<number>());
    this.eventsDone = this.stripEvents[0];
    if (quickStart) {
      this.x = 24;
      this.attached = true;
      this.gateOpen = true;
      this.stage = "drive";
    }
    if (fieldActivity) {
      this.x = this.plot.start - 5;
      this.attached = true;
      this.gateOpen = true;
      this.stage = "drive";
    }
    if (fieldActivity && approach) {
      this.fieldEntered = false;
      this.x =
        hayJob === "harvest" ? this.plot.parkedPlough - 2.5 : this.plot.parkedPlough + (contractIndex < 3 ? 1 : 4);
      this.attached = false;
      this.gateOpen = true;
      this.stage = "couple";
    }
  }
  hardSoil(x: number) {
    return !this.hayJob && (hardSoil(x) || (this.contractIndex >= 3 && Math.floor((x - 32) / 7) % 2 === 0));
  }
  x = 10;
  speed = 0;
  distance = 0;
  attached = false;
  raised = true;
  powered = false;
  baleCells = 0;
  releasedBales: { x: number; strip: number; facing: number }[] = [];
  get baleCapacity() {
    return (this.plot.cells * this.strips.length) / 6;
  }
  get baleFill() {
    return Math.min(1, this.baleCells / this.baleCapacity);
  }
  get baleReady() {
    return this.hayJob === "baler" && this.baleFill >= 1;
  }
  releaseBale() {
    if (!this.baleReady || Math.abs(this.speed) >= 0.25) return false;
    this.releasedBales.push({ x: this.x, strip: this.strip, facing: this.facing });
    this.baleCells = 0;
    return true;
  }
  ploughFacing = 1;
  get reversiblePlough() {
    return (
      !this.hayJob &&
      this.contract.tool === "plough" &&
      (this.toolSize ?? (this.contractIndex < 3 ? "t18" : "t40")) === "t40"
    );
  }
  get needsPloughTurn() {
    return this.reversiblePlough && this.ploughFacing !== this.facing;
  }
  turnPlough() {
    if (
      !this.reversiblePlough ||
      !this.attached ||
      !this.raised ||
      !this.fieldEntered ||
      this.returning ||
      this.stage === "finished"
    )
      return false;
    this.ploughFacing *= -1;
    return true;
  }
  get requiresPower() {
    return (
      this.hayJob === "harvest" ||
      this.contract.tool === "seeder" ||
      this.contract.tool === "mower" ||
      this.contract.tool === "rake" ||
      this.contract.tool === "baler"
    );
  }
  get working() {
    return this.attached && !this.raised && !this.needsPloughTurn && (!this.requiresPower || this.powered);
  }
  togglePower() {
    if (!this.attached || !this.requiresPower || this.returning || this.stage === "finished") return false;
    this.powered = !this.powered;
    return true;
  }
  toggleLift() {
    if (
      !this.attached ||
      !this.fieldEntered ||
      this.returning ||
      this.stage === "finished" ||
      !this.gateOpen ||
      (this.raised && !this.canLower)
    )
      return false;
    this.raised = !this.raised;
    this.stage = this.raised ? "drive" : "work";
    return true;
  }
  gateOpen = false;
  workGear = false;
  stage: FarmStage = "couple";
  soil: boolean[] = [];
  elapsed = 0;
  mistakes = new Set<number>();
  eventsDone = new Set<number>();
  strips: boolean[][] = [];
  harvestDirections: number[][] = [];
  stripEvents: Set<number>[] = [];
  strip = 0;
  facing = 1;
  fieldEntered = true;
  handedIn = false;
  get returning() {
    return this.handedIn && this.stage !== "finished";
  }
  get returnDockX() {
    return this.plot.parkedPlough - 3.6;
  }
  get canUncouple() {
    return (
      this.returning &&
      this.attached &&
      this.raised &&
      Math.abs(this.x - this.returnDockX) < 0.7 &&
      Math.abs(this.speed) < 0.25
    );
  }
  get approachEntrance() {
    return farmEntrance(this.contractIndex);
  }
  get canBeginField() {
    return (
      this.fieldActivity &&
      !this.handedIn &&
      !this.fieldEntered &&
      this.attached &&
      this.raised &&
      this.x >= this.approachEntrance - 4 &&
      Math.abs(this.speed) < 0.25
    );
  }
  beginField() {
    if (!this.canBeginField) return false;
    this.fieldEntered = true;
    this.x = this.plot.start - 3;
    this.speed = 0;
    this.stage = "drive";
    return true;
  }
  get stripProgress() {
    return this.soil.filter(Boolean).length / this.soil.length;
  }
  get atHeadland() {
    return this.x < this.plot.start + 2 || this.x > this.plot.end - 2;
  }
  get canTurn() {
    return this.fieldActivity && this.raised && this.stage !== "finished";
  }
  turnToStrip(index: number) {
    if (!this.canTurn || index < 0 || index >= this.strips.length) return false;
    this.speed = 0;
    if (this.fieldEntered && this.atHeadland) {
      this.strip = index;
      this.soil = this.strips[index];
      this.eventsDone = this.stripEvents[index];
    }
    this.facing = -this.facing;
    return true;
  }
  get canFinish() {
    return (
      this.fieldActivity &&
      this.fieldEntered &&
      !this.handedIn &&
      this.progress === 1 &&
      !this.baleReady &&
      this.raised &&
      Math.abs(this.speed) < 0.25
    );
  }
  get events(): { x: number; kind: "stone" | "root" | "refill" }[] {
    return [];
  }
  frontLoaderDown = false;
  get stoneFrontX() {
    return this.x + this.facing * 1.2;
  }
  get pendingEvent() {
    const pending = this.events.filter((_, i) => !this.eventsDone.has(i));
    return (this.facing > 0 ? pending[0] : pending[pending.length - 1]) ?? null;
  }
  get canService() {
    const e = this.pendingEvent;
    return (
      this.fieldEntered &&
      !!e &&
      this.attached &&
      this.gateOpen &&
      this.raised &&
      this.frontLoaderDown &&
      Math.abs(this.stoneFrontX - e.x) < 1.1 &&
      Math.abs(this.speed) < 0.2
    );
  }
  get qualityBonus() {
    return this.stage === "finished" && !this.mistakes.size ? 50 : 0;
  }
  get seedLevel() {
    if (this.contract.tool !== "seeder") return 1;
    const from = this.eventsDone.size ? this.events[this.eventsDone.size - 1].x : this.plot.start;
    const to = this.pendingEvent?.x ?? this.plot.end;
    return Math.max(0, Math.min(1, 1 - (this.contactX - from) / Math.max(1, to - from)));
  }

  get progress() {
    return this.strips.flat().filter(Boolean).length / (this.plot.cells * this.strips.length);
  }
  get nextUnworkedX() {
    const i = this.facing > 0 ? this.soil.indexOf(false) : this.soil.lastIndexOf(false);
    return i < 0 ? null : this.plot.start + ((i + 0.5) * (this.plot.end - this.plot.start)) / this.soil.length;
  }
  get contactX() {
    return this.x - this.facing * this.plot.contactOffset;
  }
  get canCouple() {
    return !this.attached && Math.abs(this.x - this.plot.parkedPlough) < 0.55 && Math.abs(this.speed) < 0.35;
  }
  get canOpenGate() {
    return (
      this.attached &&
      !this.gateOpen &&
      this.x >= this.plot.gate - 7 &&
      this.x <= this.plot.gate - 5.5 &&
      Math.abs(this.speed) < 0.35
    );
  }
  get canLower() {
    return (
      this.fieldEntered &&
      this.attached &&
      this.gateOpen &&
      !this.needsPloughTurn &&
      (this.fieldActivity || (this.x >= this.plot.start + 0.7 && this.contactX <= this.plot.end + 0.3))
    );
  }
  get actionEnabled() {
    if (this.returning) return this.canUncouple;
    return (
      this.canBeginField ||
      this.canFinish ||
      this.canService ||
      (this.stage === "couple"
        ? this.canCouple
        : this.stage === "gate"
          ? this.canOpenGate
          : this.stage === "lift" ||
            ((this.fieldActivity || this.stage !== "park") &&
              this.stage !== "finished" &&
              (!this.raised || this.canLower)))
    );
  }

  action() {
    if (this.returning) {
      if (!this.canUncouple) return false;
      this.attached = false;
      this.powered = false;
      this.stage = "finished";
      return true;
    }
    if (this.canBeginField) return this.beginField();
    if (this.canFinish) {
      if (this.hayJob === "harvest") {
        this.speed = 0;
        this.stage = "finished";
      } else if (this.contractIndex < 3) {
        this.handedIn = true;
        this.fieldEntered = false;
        this.x = this.approachEntrance;
        this.speed = 0;
        this.facing = -1;
        this.workGear = false;
        this.stage = "drive";
      } else this.stage = "finished";
      return true;
    }
    if (this.canService) {
      const e = this.pendingEvent!;
      this.eventsDone.add(this.events.findIndex((item) => item.x === e.x && item.kind === e.kind));
      return true;
    }
    if (!this.actionEnabled) return false;
    if (!this.attached) {
      this.attached = true;
      this.stage = this.fieldEntered ? "gate" : "drive";
      return true;
    }
    if (!this.gateOpen) {
      this.gateOpen = true;
      this.stage = "drive";
      return true;
    }
    this.raised = !this.raised;
    if (this.stage === "lift" && this.raised) this.stage = "park";
    else if (!this.raised) this.stage = "work";
    return true;
  }

  step(dt: number, direction: number, brake = false) {
    dt = Math.max(0, Math.min(0.05, dt));
    if (this.stage !== "finished") this.elapsed += dt;
    if (this.baleReady) {
      this.speed = 0;
      return;
    }
    if ((!this.fieldActivity && this.stage === "lift") || this.stage === "finished") {
      this.speed = 0;
      return;
    }
    if (!this.raised && direction * this.facing < 0) {
      this.speed = 0;
      return;
    }
    const powerFactor = !this.hayJob && this.contract.model === "t40" ? 1.4 : 1;
    let limit =
      (direction * this.facing < 0
        ? 4
        : this.workGear
          ? this.contract.maxSpeed * 0.9
          : !this.raised
            ? 6
            : this.contract.model === "t40"
              ? 10
              : 8) * powerFactor;
    if (!this.fieldEntered) {
      const grade =
        (farmApproachGround(this.x + 0.6, this.contractIndex) - farmApproachGround(this.x - 0.6, this.contractIndex)) /
        1.2;
      limit *= Math.max(0.4, 1 - Math.max(0, -grade * Math.sign(direction)) * 0.7);
    }
    const target = brake ? 0 : Math.sign(direction) * limit;
    const acceleration = (brake || !direction ? 8 : 4) * dt;
    this.speed += Math.max(-acceleration, Math.min(acceleration, target - this.speed));
    const old = this.contactX;
    const before = this.x;
    this.x = Math.max(
      this.returning ? 0 : 3,
      Math.min(this.fieldEntered ? this.plot.parking + 8 : this.approachEntrance, this.x + this.speed * dt),
    );
    if (!this.fieldEntered && !this.attached) {
      if (this.hayJob === "harvest" && before <= this.plot.parkedPlough && this.x >= this.plot.parkedPlough) {
        this.x = this.plot.parkedPlough;
        this.speed = 0;
      } else if (this.hayJob !== "harvest" && this.x <= this.plot.parkedPlough) {
        this.x = this.plot.parkedPlough;
        this.speed = 0;
      }
    }
    const event = this.fieldEntered ? this.pendingEvent : null;
    const eventContact = event ? event.x - this.facing * 1.2 : 0;
    if (
      event &&
      (this.facing > 0
        ? this.x > eventContact && before <= eventContact
        : this.x < eventContact && before >= eventContact)
    ) {
      this.x = eventContact;
      this.speed = 0;
    }
    if (!this.gateOpen && this.x > this.plot.gate - 5.5) {
      this.x = this.plot.gate - 5.5;
      this.speed = 0;
    }
    if (!this.fieldEntered && this.x >= this.approachEntrance) {
      this.x = this.approachEntrance;
      this.speed = 0;
    }
    this.distance += this.x - before;
    if (
      !this.fieldActivity &&
      this.stage === "park" &&
      this.x >= this.plot.parking - 1 &&
      this.x <= this.plot.parking + 1.5 &&
      Math.abs(this.speed) < 0.2
    ) {
      this.stage = "finished";
      return;
    }
    if (!this.working || this.speed * this.facing <= 0.05) return;
    const width = (this.plot.end - this.plot.start) / this.soil.length;
    for (let i = 0; i < this.soil.length; i++) {
      const centre = this.plot.start + (i + 0.5) * width;
      if (
        centre >= Math.min(old, this.contactX) &&
        centre <= Math.max(old, this.contactX) &&
        (!event || (this.facing > 0 ? centre < event.x : centre > event.x))
      ) {
        if (!this.hardSoil(centre) || Math.abs(this.speed) <= this.contract.maxSpeed * powerFactor) {
          if (this.hayJob === "harvest" && !this.soil[i]) this.harvestDirections[this.strip][i] = this.facing;
          if (this.hayJob === "baler" && !this.soil[i]) this.baleCells++;
          this.soil[i] = true;
          if (this.baleReady) {
            this.speed = 0;
            break;
          }
        } else this.mistakes.add(this.strip * this.plot.cells + i);
      }
    }
    if (this.fieldActivity) {
      if (this.stripProgress === 1) this.stage = "lift";
    } else if (this.contactX >= this.plot.end && this.progress === 1) {
      this.stage = "lift";
      this.x = this.plot.end + this.plot.contactOffset;
      this.speed = 0;
    }
  }
}
