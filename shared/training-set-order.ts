import type {ActualSets} from './experience';
/** Reorder the existing canonical draft, never recreate a set or infer completion.
 * Legacy rows must first receive their stable UI draft IDs. Ambiguity abstains. */
export function moveTrainingSet<T extends ActualSets>(value:T,id:string,direction:-1|1):T{
 if(direction!==-1&&direction!==1)return value;
 const ids=value.sets.map(set=>set.id);if(ids.some(key=>typeof key!=='string'||!key.trim()||key!==key.trim())||new Set(ids).size!==ids.length)return value;
 const from=ids.indexOf(id),to=from+direction;if(from<0||to<0||to>=value.sets.length)return value;
 const sets=value.sets.slice();[sets[from],sets[to]]=[sets[to],sets[from]];return{...value,sets};
}
