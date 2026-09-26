import { describe, expect, it } from "vitest";
import { advanceStage } from "../src/lib/agent/stage";

describe("advanceStage", () => {
  it("moves forward on a matching event", () => {
    expect(advanceStage("new", "contacted")).toBe("contacted");
    expect(advanceStage("contacted", "qualified")).toBe("qualified");
  });

  it("never moves backward", () => {
    expect(advanceStage("qualified", "contacted")).toBe("qualified");
    expect(advanceStage("appointment", "qualified")).toBe("appointment");
  });

  it("never automatically leaves won or lost", () => {
    expect(advanceStage("won", "appointment_booked")).toBe("won");
    expect(advanceStage("lost", "qualified")).toBe("lost");
  });

  it("is idempotent when the event maps to the current stage", () => {
    expect(advanceStage("qualified", "qualified")).toBe("qualified");
  });
});
