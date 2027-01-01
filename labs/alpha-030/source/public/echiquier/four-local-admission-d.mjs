// Local laboratory map proof only. Do not import this from the network arbiter.
// Evidence: qa/oracles/four-local-gate-d-*-017709c.json (exact 017709c).
const eight=Object.freeze(['obstacles','cross','ring','archipelago','fortified','expedition','island_deployment','archipelago_links']);
const six=Object.freeze(eight.filter(map=>map!=='expedition'&&map!=='island_deployment'));
export const FOUR_LOCAL_ADMISSION_D=Object.freeze({atlas:eight,caliban:eight,nekros:eight,nidus:six});
