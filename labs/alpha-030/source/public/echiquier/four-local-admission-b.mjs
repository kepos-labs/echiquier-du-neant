// Local laboratory only. Canonical map-specific proof in qa/oracles/four-jts-local-opening-017709c.json.
const maps=['obstacles','cross','ring','archipelago','fortified','expedition','island_deployment','archipelago_links'];
export const FOUR_LOCAL_ADMISSION_B=Object.freeze({
 jade:Object.freeze(maps.filter(id=>id!=='island_deployment')),
 titania:Object.freeze(maps.filter(id=>id!=='expedition')),
 siriusorion:Object.freeze([...maps])
});
