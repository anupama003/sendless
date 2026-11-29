// Renders every scene in every aspect to out/<id>.mp4, one after another.
import { execFileSync } from "node:child_process";

const scenes = ["RaceSplit", "ConnectDecide", "ProofStack"];
const aspects = process.argv.slice(2).length ? process.argv.slice(2) : ["16x9", "9x16", "1x1"];
for (const scene of scenes) {
  for (const aspect of aspects) {
    const id = `${scene}-${aspect}`;
    console.log(`Rendering ${id}…`);
    execFileSync("npx", ["remotion", "render", "src/index.ts", id, `out/${id}.mp4`], { stdio: "inherit" });
  }
}
