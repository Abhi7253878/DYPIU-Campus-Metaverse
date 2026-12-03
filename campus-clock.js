import {create} from 'zustand';

export const MINUTES_PER_DAY = 24 * 60;
const HALF_DAY = MINUTES_PER_DAY / 2;

export function wrap(value, period = MINUTES_PER_DAY) {
  return ((value % period) + period) % period;
}

export const useCampusClock = create(set=>({
  minute: 9 * 60,
  playing: true,
  speed: 1,
  setMinute: minute=>set({minute:wrap(minute)}),
  adjustMinute: delta=>set(state=>({minute:wrap(state.minute+delta)})),
  setPeriod: isPM=>set(state=>({minute:state.minute%HALF_DAY+(isPM?HALF_DAY:0)})),
  togglePlaying: ()=>set(state=>({playing:!state.playing})),
  setSpeed: speed=>set({speed}),
  tick: ()=>set(state=>state.playing?{minute:wrap(state.minute+state.speed)}:state),
}));
