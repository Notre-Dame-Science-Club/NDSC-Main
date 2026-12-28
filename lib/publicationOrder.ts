export type CategoryOption = {value:string; label:string; rank?:number}
export const DEFAULT_CATEGORIES: CategoryOption[] = [
  { value: 'annual_magazine', label: 'Annual Magazine (AUDRI)' },
  { value: 'wall_magazine', label: 'Wall Magazine' },
  { value: 'trimatrik', label: 'Trimatrik (3D Magazine)' },
  { value: 'abhishkar', label: 'Abhishkar Focus' },
]
export const calendarType = (key:string) => /calend[ae]r/i.test(key)
export const categoryName = (key:string) => key.replace(/_/g,' ').trim().replace(/\b\w/g, c=>c.toUpperCase())

// Legacy lists were derived in upload order. Never override an explicit editorial order.
export function orderCategories(saved:CategoryOption[], items:{category:string}[]) {
  const ordered = new Map<string,CategoryOption>()
  const ranked = saved.some(c=>Number.isInteger(c.rank))
  const base = ranked ? [...saved].sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)) : [...DEFAULT_CATEGORIES,...saved]
  for(const c of base) if(c?.value) ordered.set(c.value,c)
  for(const {category} of items) if(category && !ordered.has(category)) {
    ordered.set(category,{value:category,label:categoryName(category)})
  }
  const list = Array.from(ordered.values())
  if(!ranked) {
    const calendar = list.findIndex(c=>calendarType(c.value))
    const focus = list.findIndex(c=>c.value==='abhishkar')
    if(focus>=0 && calendar>focus) list.splice(focus,0,...list.splice(calendar,1))
  }
  return list
}

// The original cover was published without a file. A replacement upload always wins.
export function editionFile(item:{category:string;title:string;pdf_url?:string|null}) {
  return item.pdf_url || (calendarType(item.category) && /\b2027\b/.test(item.title)
    ? '/ndsc-wall-calendar-2027.pdf' : '')
}
