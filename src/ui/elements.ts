export function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',className=''){
 const item=document.createElement(tag);item.className=className;item.textContent=text;return item
}
export function button(text:string,run:()=>void,title=text,disabled=false){
 const b=el('button',text,'atlas-btn');b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=run;b.disabled=disabled;return b
}
