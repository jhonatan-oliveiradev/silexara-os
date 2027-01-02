// Original SILEXARA icons. 24-unit grid, 1.6 stroke, optical centering.
export const icons={
 mark:'<path d="M11.8 2.5 20.7 7.2l-3.4 7.1-9.6 7.2-4.4-8.2 3.8-6.8 4.7-4Z"/><path d="m7.1 6.5 5.4 5.4 8.2-4.7m-8.2 4.7-4.8 9.6"/>',
 overview:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M3.5 10h17m-10 0v10.5"/>',
 tasks:'<path d="m3.5 6.5 1.8 1.8L8.5 5M11 6.5h9.5m-17 6 1.8 1.8 3.2-3.3m2.5 1.5h9.5m-17 6 1.8 1.8 3.2-3.3m2.5 1.5h9.5"/>',
 notes:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6m-6 4h6m-6 4h3.5"/>',
 agents:'<path d="M12 3.5 20.5 8v8L12 20.5 3.5 16V8L12 3.5Z"/><circle cx="12" cy="12" r="3"/><path d="m12 3.5 0 5.5m0 6v5.5m-8.5-12.5 5.8 3m5.4 2 5.8 3"/>',
 settings:'<path d="M5 6.5h14M5 12h14M5 17.5h14"/><circle cx="9" cy="6.5" r="2" class="icon-knob"/><circle cx="15" cy="12" r="2" class="icon-knob"/><circle cx="10" cy="17.5" r="2" class="icon-knob"/>',
 search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
 add:'<path d="M12 5v14M5 12h14"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 external:'<path d="M7 17 17 7M7 7h10v10"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
 moon:'<path d="M20.5 15A8.5 8.5 0 0 1 9 3.5 8.5 8.5 0 1 0 20.5 15Z"/>',
 workspace:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 8h8v8H8z" opacity=".5"/>',
 shield:'<path d="M12 3.5 20 7v5.5c0 5-8 8-8 8s-8-3-8-8V7l8-3.5Z"/><path d="m8.5 12 2.5 2.5 5-5"/>',
 check:'<path d="m5 12 4.5 4.5L19 7"/>',
 cloud:'<path d="M6 17a4.5 4.5 0 0 1-.2-9 6 6 0 0 1 11.2.8A4.1 4.1 0 0 1 17 17Z"/>',
 inbox:'<path d="m5 4-2 10v6h18v-6L19 4H5ZM3 14h5l2 3h4l2-3h5"/>',
}; 
export function iconMarkup(name){const detail=icons[name];if(!detail)throw new Error('Unknown icon: '+name);return '<svg viewBox="0 0 24 24" class="s-icon" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+detail+'</svg>'}
export function mountIcons(root=document){for(const host of root.querySelectorAll('[data-icon]')){host.innerHTML=iconMarkup(host.dataset.icon)}}
