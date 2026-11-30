import { pickupArt, wheatSack } from './wheat-delivery-play';

export function pickupWorkbench(root:HTMLElement,tryRoute:()=>void){
  let loaded=false;
  root.innerHTML=`<section class="pickup-workbench"><div class="pickup-showroom"><header><small>LIVRĂRI ÎN SAT</small><h2>Camioneta Marei</h2><p>Prima ta camionetă de transport, împrumutată pentru livrarea recoltei.</p></header><div class="pickup-display"><svg viewBox="-165 -180 360 235" role="img" aria-label="Camioneta Marei pe elevator"><defs><pattern id="pickup-wall" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#b6c9bd" stroke-width=".6"/></pattern></defs><rect x="-165" y="-180" width="360" height="235" fill="#dbe6da"/><rect x="-165" y="-180" width="360" height="235" fill="url(#pickup-wall)"/><rect x="-145" y="-152" width="12" height="194" rx="3" fill="#df7654" stroke="#17150f" stroke-width="2"/><rect x="163" y="-152" width="12" height="194" rx="3" fill="#df7654" stroke="#17150f" stroke-width="2"/><path d="M-133 19H163v9H-133Z" fill="#df7654" stroke="#17150f" stroke-width="2"/><path d="M-80 5v14M105 5v14" stroke="#17150f" stroke-width="4"/><g class="pickup-preview-art"></g></svg></div><button type="button" class="pill pickup-load-preview" aria-pressed="false">Vezi cu sacii încărcați</button></div><aside class="pickup-details"><small>GATA DE PRIMA LIVRARE</small><h3>Benă deschisă</h3><p>Poți transporta până la <b>6 saci de grâu, porumb sau floarea-soarelui</b>. Sacii se mișcă în benă: redu viteza înainte de cocoașe și frânează din timp.</p><p>Camioneta este disponibilă gratuit în misiunea <b>Recolta pentru moară</b>.</p><button class="pill pickup-test" type="button">Încearcă pe traseu</button><small>Probă fără consum de recoltă sau bani.</small></aside></section>`;
  const update=()=>{
    root.querySelector('.pickup-preview-art')!.innerHTML=pickupArt(0,loaded?Array.from({length:6},(_,i)=>wheatSack(-89+i%3*29,-61-Math.floor(i/3)*32)).join(''):'');
    const b=root.querySelector<HTMLButtonElement>('.pickup-load-preview')!;b.setAttribute('aria-pressed',String(loaded));b.textContent=loaded?'Vezi bena goală':'Vezi cu sacii încărcați';
  };
  root.querySelector<HTMLButtonElement>('.pickup-load-preview')!.onclick=()=>{loaded=!loaded;update();};
  root.querySelector<HTMLButtonElement>('.pickup-test')!.onclick=tryRoute;
  update();
}
