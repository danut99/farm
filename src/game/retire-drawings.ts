import type { WorkshopSave } from './garage';
import { saveWorkshop } from './garage';
import type { Saved } from './store';
import { save } from './store';

/** Remove the retired drawing collection without touching crops, money or equipment. */
export function retireDrawings(workshop:WorkshopSave,draft:Saved){
  const changed=workshop.inventions.length>0||workshop.selected!==null;
  workshop.inventions=[];workshop.selected=null;
  draft.strokes=[];draft.drawn=false;
  if(changed)saveWorkshop(workshop);
  save(draft);
}
