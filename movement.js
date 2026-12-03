// World coordinates are normalized to 1000 × 600, independent of display size.
const TILE = 16;
const WIDTH = 60;
const HEIGHT = 34;
const limits = {left:28,right:972,top:40,bottom:570};
const footprints = [
  [24,92,111,267],[151,97,226,274],[250,89,648,287],[721,76,956,284],
  [401,435,513,540],[704,387,832,526],[860,435,960,539],
  [105,387,141,425],[163,520,194,555],[559,429,590,465],[650,73,684,104],
  [115,463,151,503],[977,311,1000,347],[21,377,47,418],
];

export function blocked(point, indoors, furniture) {
  if (point.x<limits.left || point.x>limits.right || point.y<(indoors?190:limits.top) || point.y>limits.bottom) return true;
  if (indoors) return furniture.some(([x,y])=>Math.abs(point.x-x)<38 && Math.abs(point.y-y)<16);
  return footprints.some(([left,top,right,bottom])=>
    point.x>left && point.x<right && point.y>top && point.y<bottom
  );
}

function clearLine(from,to,indoors,furniture) {
  const steps=Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/7);
  for (let step=1;step<=steps;step++) {
    const fraction=step/steps;
    if (blocked({x:from.x+(to.x-from.x)*fraction,y:from.y+(to.y-from.y)*fraction},indoors,furniture)) return false;
  }
  return true;
}

export function findRoute(from,to,indoors,furniture) {
  if (clearLine(from,to,indoors,furniture)) return [to];
  const gridPoint = index=>({x:limits.left+(index%WIDTH)*TILE,y:limits.top+Math.floor(index/WIDTH)*TILE});
  function nearest(point) {
    let best=-1, distance=Infinity;
    for (let index=0;index<WIDTH*HEIGHT;index++) {
      const cell=gridPoint(index);
      const gap=Math.hypot(cell.x-point.x,cell.y-point.y);
      if (gap<distance && !blocked(cell,indoors,furniture) && clearLine(cell,point,indoors,furniture)) {
        distance=gap;
        best=index;
      }
    }
    return best;
  }

  const start=nearest(from);
  const finish=nearest(to);
  if (start===-1 || finish===-1) return [];
  const previous=new Int32Array(WIDTH*HEIGHT).fill(-1);
  const queue=[start];
  previous[start]=start;
  for (let i=0;i<queue.length && previous[finish]===-1;i++) {
    const current=queue[i];
    const point=gridPoint(current);
    for (const offset of [-WIDTH,WIDTH,-1,1]) {
      if (offset===-1 && current%WIDTH===0 || offset===1 && current%WIDTH===WIDTH-1) continue;
      const next=current+offset;
      if (next<0 || next>=previous.length || previous[next]!==-1) continue;
      const candidate=gridPoint(next);
      if (!clearLine(point,candidate,indoors,furniture)) continue;
      previous[next]=current;
      queue.push(next);
    }
  }
  if (previous[finish]===-1) return [];
  const path=[to];
  for (let cell=finish;cell!==start;cell=previous[cell]) path.unshift(gridPoint(cell));
  path.unshift(gridPoint(start));

  const smooth=[];
  let cursor=from;
  while (path.length) {
    let index=path.length-1;
    while (index>0 && !clearLine(cursor,path[index],indoors,furniture)) index--;
    cursor=path[index];
    smooth.push(cursor);
    path.splice(0,index+1);
  }
  return smooth;
}
