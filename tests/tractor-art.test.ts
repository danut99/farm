import { describe, expect, it } from "vitest";
import { FARM_GROUND_Y, FARM_TOOLS, TRACTOR_MODELS, implementPlacement, tractorScene } from "../src/game/tractor-art";

describe("agricultural equipment alignment", () => {
  it("keeps towed hay equipment grounded and exposes separate working heads", () => {
    for (const model of TRACTOR_MODELS) {
      for (const tool of ["baler"] as const) {
        expect(implementPlacement(model.id, tool, true)).toEqual(implementPlacement(model.id, tool, false));
        const raised = tractorScene(tool, "#369d6b", true, true, model.id);
        expect(raised).toContain("farm-drawbar");
        expect(raised).not.toContain("farm-top-link");
        expect(raised).toContain('data-working="false"');
        expect(raised).toContain('data-lifted="true"');
        expect(raised).toContain("farm-baler-pickup");
        if (tool === "baler") expect(raised).toContain("farm-pto-shaft");
      }
      expect(implementPlacement(model.id, "rake", true).groundClearance).toBe(35);
      expect(tractorScene("rake", "#369d6b", true, true, model.id)).toContain("farm-top-link");
      const mower = tractorScene("mower", "#369d6b", false, true, model.id);
      expect(mower).toContain("farm-top-link");
      expect(mower).toContain("farm-pto-shaft");
      expect(mower.match(/class="farm-mower-spin"/g)).toHaveLength(2);
    }
  });
  it("puts each implement on the common ground and raises mounted tools without tilting them", () => {
    for (const model of TRACTOR_MODELS)
      for (const tool of FARM_TOOLS) {
        const work = implementPlacement(model.id, tool.id, false);
        const transport = implementPlacement(model.id, tool.id, true);
        expect(work.y + work.depth).toBe(FARM_GROUND_Y);
        expect(transport.y + transport.depth).toBe(FARM_GROUND_Y - transport.groundClearance);
        expect(transport.groundClearance).toBe(["trailer", "baler"].includes(tool.id) ? 0 : 35);
        expect(tractorScene(tool.id, "#369d6b", true, true, model.id)).toContain(
          `transform="translate(${transport.x} ${transport.y})"`,
        );
      }
  });
  it("keeps the tractor and farmer vector-based, with separately animated wheels", () => {
    for (const tool of FARM_TOOLS) {
      const svg = tractorScene(tool.id, "#369d6b", false, true, "t18");
      expect(svg).not.toMatch(/<image|\.png|<mask/);
      expect(svg).toContain('class="farm-driver"');
      expect(svg).toContain('class="farm-wheel-spin"');
      expect(svg).toMatch(/class="farm-hitch(?: |")/);
      expect(svg).not.toContain("undefined");
      if (["trailer", "baler"].includes(tool.id)) {
        expect(svg).toContain("farm-drawbar");
        expect(svg).not.toContain("farm-top-link");
      } else {
        expect(svg).toContain("farm-top-link");
        expect(svg).toContain("farm-lower-arm-near");
        expect(svg).toContain("farm-lower-arm-far");
      }
    }
  });
});
