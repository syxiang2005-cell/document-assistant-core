export function viewWindow(tx,ty,zoom,width,height,padding=0){
  return {left:(-tx-padding)/zoom,top:(-ty-padding)/zoom,
    right:(width-tx+padding)/zoom,bottom:(height-ty+padding)/zoom}
}

export function inWindow(item,area){
  // Use a conservative bound for rotated layers, including their shadows.
  const r=item.rotation?Math.hypot(item.w,item.h)/2:0
  const dx=Math.max(r,item.w/2),dy=Math.max(r,item.h/2)
  const x=item.x+item.w/2,y=item.y+item.h/2
  const extent=v=>2*(v.soft??12)+Math.max(Math.abs(v.dx??0),Math.abs(v.dy??4))
  const margin=(item.border||0)+3*(item.blur||0)+Math.max(item.shadow?extent(item):Math.max(Math.abs(item.dx||0),Math.abs(item.dy||0)),...(item.effects||[]).map(extent))
  return x+dx+margin>=area.left&&x-dx-margin<=area.right&&y+dy+margin>=area.top&&y-dy-margin<=area.bottom
}
