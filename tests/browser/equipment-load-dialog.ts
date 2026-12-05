import type {Page,Locator} from 'playwright-core';
export async function openLoadDialog(page:Page,guidance:Locator){
 await guidance.getByRole('button',{name:'Adjust load',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Adjust load',exact:true});await dialog.getByRole('tab',{name:'Equipment',exact:true}).click();return dialog;
}
export async function revealDrawing(dialog:Locator){
 for(const selector of ['[data-bar-plate-breakdown]','[data-dynamic-dumbbell]','[data-loadable-dumbbell]']){
  const details=dialog.locator(selector);if(await details.count()&&!await details.evaluate(node=>node.hasAttribute('open')))await details.locator(':scope > summary').click();
 }
}
/** Explicitly edit the pending candidate, never the owner-bound parent draft. */
export async function stageLoad(dialog:Locator,value:string){
 await dialog.getByRole('tab',{name:'Numeric',exact:true}).click();await dialog.getByRole('spinbutton',{name:'Staged load',exact:true}).fill(value);await dialog.getByRole('tab',{name:'Equipment',exact:true}).click();await revealDrawing(dialog);
}
