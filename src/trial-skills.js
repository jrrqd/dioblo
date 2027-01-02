// Indices refer to the five active slots. Both routes enter stage two.
export const trialSkillKills = [0, 0, 0, 5, 10];
export const trialSkillStages = [0, 2, 3, 0, 0];
export function trialStage(depth) {
  return depth===5 ? 3 : depth===1 ? 1 : 2;
}
