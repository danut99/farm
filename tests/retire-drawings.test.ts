import { afterEach, expect, it, vi } from 'vitest';
import { retireDrawings } from '../src/game/retire-drawings';
import { loadWorkshop } from '../src/game/garage';
import { load } from '../src/game/store';
import { cleanFarmCycle } from '../src/engine/farm-cycle';
afterEach(()=>vi.unstubAllGlobals());
it('deletes saved vehicles and drawing draft but preserves the farm and balance',()=>{
 const store=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)});
 const s=loadWorkshop(),draft=load();s.coins=777;s.farmEquipment=['mower'];s.farmCycle=cleanFarmCycle({grain:6,stock:{wheat:6}});
 s.inventions=[{id:'old',name:'Old drawing',strokes:[],history:{}}];s.selected='old';draft.drawn=true;
 const progress=structuredClone(s.farmCycle);retireDrawings(s,draft);
 const reloaded=loadWorkshop();expect(reloaded.inventions).toEqual([]);expect(reloaded.selected).toBeNull();expect(reloaded.coins).toBe(777);expect(reloaded.farmEquipment).toEqual(['mower']);expect(reloaded.farmCycle).toEqual(progress);expect(load().strokes).toEqual([]);expect(load().drawn).toBe(false);
 retireDrawings(s,draft);expect(loadWorkshop().coins).toBe(777);
});
