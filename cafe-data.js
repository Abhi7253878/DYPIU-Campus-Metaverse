import predictions from './data/predictions.json';

export const {opens, closes, slotMinutes, rushWindows} = predictions;
const ids = {big:'C1',garden:'C2',cblock:'C3',arch:'C4'};

export function cafeAt(id, minute) {
  const cafe = predictions.cafeterias[ids[id]];
  if (!cafe) return null;
  const slot = Math.floor(minute/slotMinutes)*slotMinutes;
  const estimate = cafe.slots[slot];
  return estimate ? {...estimate,capacity:cafe.capacity} : null;
}

export function nextHour(id, minute) {
  const start = Math.floor(minute/slotMinutes)*slotMinutes;
  return Array.from({length:13},(_,index)=>start+index*slotMinutes)
    .filter(time=>time<closes)
    .map(time=>({time,wait:cafeAt(id,time).wait}));
}
