import React, {memo, useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {cafeAt, nextHour, opens, closes, rushWindows} from './cafe-data.js';
import campusArt from './campus-reference.webp';
import nightArt from './campus-night.webp';
import classroomArt from './aiml-reference.webp';
import {ReferenceDetail} from './reference-detail.jsx';
import {blocked,findRoute} from './movement.js';
import {useCampusClock,wrap} from './campus-clock.js';
import './style.css';
import {CafeService,CafeWall,diningTables} from './cafeterias.jsx';
import './campus-theme.css';

const places = [
  {id:'studio', x:78, door:289, name:'Architecture', mark:'Architecture', academic:true, hit:[2,13,12,34]},
  {id:'arch', x:186, door:295, name:'Architecture Café', mark:'Cafeteria 4', hit:[14.4,13,9,34], badge:[203,90]},
  {id:'j', x:466, door:322, name:'J Block', mark:'J Block', academic:true, hit:[24.4,14,42,39]},
  {id:'big', x:838, door:305, name:'Big Cafeteria', mark:'Cafeteria 1', hit:[70.8,10,26.5,40], badge:[850,75]},
  {id:'garden', x:459, door:420, name:'Garden Café', mark:'Cafeteria 2', hit:[39.4,69,13,25], badge:[460,424]},
  {id:'classrooms', x:772, door:384, name:'C Block', mark:'C Block', academic:true, hit:[69.4,63,15.5,28]},
  {id:'cblock', x:910, door:415, name:'C Block Café', mark:'Cafeteria 3', hit:[85.3,66,12.6,25], badge:[916,411]},
];
const start = {x:473,y:367};
const entry = {x:500,y:505};
const counter = {x:570,y:282};
const people = ['#315d91','#a65744','#608052','#639093','#85618a','#b07932'];
const paths = [
  [50,345,209,345], [385,373,603,373], [699,347,930,347],
  [282,542,282,397], [668,379,668,520], [288,390,415,390],
  [603,381,836,381], [252,355,56,355], [918,358,722,358],
  [557,355,348,355], [671,535,671,398], [285,551,285,450],
  [686,147,686,323], [696,314,696,167], [560,385,830,385],
  [404,383,291,383], [108,361,277,361], [941,359,797,359],
];
// The reference fixtures are static. People and presentation slides stay interactive.
const classroomDetails = [
  {className:'aiml-title-art', crop:[641,11,389,75]},
  {className:'aiml-board', crop:[549,91,330,224]},
  {className:'aiml-topics', crop:[1053,141,257,146]},
  {className:'aiml-shelves', crop:[319,121,135,226]},
  {className:'aiml-glass', crop:[182,120,120,263]},
  {className:'aiml-door', crop:[1408,130,90,259]},
];
const aimlDesks = [275,344,413,482].flatMap(y=>[240,393,607,760].map(x=>[x,y]));
const studentNames = ['Meera','Rohan','Isha','Arjun','Neha','Kabir'];
const classroomSeats = [[215,348],[365,348],[635,348],[785,348],[215,452],[365,452],[635,452],[785,452]];

const controls = {arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
const scale = (x,y) => ({left:x/10+'%',top:y/6+'%'});
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const NIGHT_START = 18 * 60;
const DAY_START = 7 * 60;
const presentationOpen = minute => minute >= 540 && minute <= 660;
const teacherDesk = {x:510,y:220};
const team = [
  {name:'Anuska',seat:1,color:'#e89bbd',activity:'writing'},
  {name:'Shruti',seat:2,color:'#a99af5',activity:'reading'},
  {name:'Sidz',seat:5,color:'#70caae',activity:'waving'},
];
const directions = [['arrowup','↑'],['arrowleft','←'],['arrowdown','↓'],['arrowright','→']];

function timeLabel(minute) {
  const clock = wrap(minute,1440);
  const hour = Math.floor(clock/60);
  return (hour%12 || 12)+':'+String(clock%60).padStart(2,'0')+' '+(hour<12?'AM':'PM');
}

function Watch({snap=1}) {
  const minute = useCampusClock(clock=>clock.minute);
  const setMinute = useCampusClock(clock=>clock.setMinute);
  const drag = useRef(null);
  function move(event) {
    if (!drag.current) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left - box.width/2;
    const y = event.clientY - box.top - box.height/2;
    if (Math.hypot(x,y) < 8) return;
    const angle = wrap(Math.atan2(x,-y)/(2*Math.PI),1);
    const {hand, last, value} = drag.current;
    const step = hand === 'hour' ? 60 : 1;
    const divisions = hand === 'hour' ? 12 : 60;
    const index = wrap(Math.round(angle*divisions),divisions);
    const delta = wrap(index-last+divisions/2,divisions)-divisions/2;
    const next = wrap(value + delta*step,1440);
    drag.current = {hand,last:index,value:next};
    setMinute(wrap(Math.round(next/snap)*snap,1440));
  }
  function down(event) {
    if (event.button !== 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    const radius = Math.hypot(event.clientX-box.left-box.width/2,event.clientY-box.top-box.height/2);
    const hand = event.target.dataset.hand || (radius < box.width*.25 ? 'hour' : 'minute');
    const divisions = hand === 'hour' ? 12 : 60;
    const last = hand === 'hour' ? Math.floor(minute/60)%12 : minute%60;
    drag.current = {hand,last:wrap(last,divisions),value:minute};
    event.currentTarget.setPointerCapture(event.pointerId);
    move(event);
  }
  return <div className="watch">
    <div className="dial" onPointerDown={down} onPointerMove={move} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null} aria-hidden="true">
      {Array.from({length:12},(_,index)=><i key={index} className="tick" style={{transform:'rotate('+index*30+'deg)'}} />)}
      {[1,2,4,5,7,8,10,11].map(hour=><span key={hour} className="extra-hour" style={{
        left:50+Math.sin(hour*Math.PI/6)*36+'%', top:50-Math.cos(hour*Math.PI/6)*36+'%'
      }}>{hour}</span>)}
      <span className="twelve">12</span><span className="three">3</span><span className="six">6</span><span className="nine">9</span>
      <i data-hand="hour" className="hand hour" style={{transform:'rotate('+minute/2+'deg)'}}/>
      <i data-hand="minute" className="hand minute" style={{transform:'rotate('+minute*6+'deg)'}}/>
      <i className="pin"/>
    </div>
  </div>;
}

const Person = memo(function Person({x,y,color,player=false,label,name,walk,activity,heading,inMotion,variant=0}) {
  const style = {...scale(x,y),'--shirt':color,
    '--skin':['#b77b56','#e5b388','#875d45','#cc9876'][variant%4],
    '--hair':['#30282a','#43382d','#261f20'][variant%3],'--beat':(variant%7)*-.24+'s'};
  if (walk) {
    style['--end-x'] = walk[0]/10+'%';
    style['--end-y'] = walk[1]/6+'%';
    style['--travel'] = (6+variant%6)+'s';
    style['--phase'] = (-variant*2.9)+'s';
  }
  return <div className={'person '+(player?'player ': 'npc ')+(walk?'walking':'')+(activity?' activity-'+activity:'')+(inMotion?' in-motion':'')+(heading?' facing-'+heading:'')} style={style} title={name || label}>
    {label && <span>{label}</span>}<i className="head"/><i className="body"/><i className="feet"/>{activity && <i className="arm"/>}{activity==='chatting'&&<small className="npc-speech" aria-hidden="true">…</small>}{activity==='ordering'&&<small className="npc-speech" aria-hidden="true">🍔</small>}
  </div>;
});

const seatOffsets = [[-44,5],[44,5],[-16,-21],[16,27]];

const DiningTable = memo(function DiningTable({x,y, diners, variant}) {
  return <>
    {seatOffsets.map(([dx,dy],index)=><i key={index} className="seat" style={scale(x+dx,y+dy-7)} aria-hidden="true"/>)}
    <div className="table dining-table" style={scale(x,y)} aria-hidden="true">
      {seatOffsets.slice(0,diners).map((_,index)=><i key={index} className={'plate plate-'+index}/>)}
    </div>
    {seatOffsets.slice(0,diners).map(([dx,dy],index)=>
      <Person key={index} x={x+dx} y={y+dy} activity="eating" variant={variant+index}
        name={studentNames[(variant+index)%studentNames.length]+' is eating'} color={people[(variant+index)%people.length]}/>
    )}
  </>;
});

const StudentDesk = memo(function StudentDesk({x,y,index,occupied,studio,paired,teammate}) {
  return <>
    <i className="seat desk-seat" style={scale(x,y-19)} aria-hidden="true"/>
    <div className={'desk study-desk '+(studio?'studio-desk':'')} style={scale(x,y)} aria-hidden="true">
      <i className="notebook"/><i className="pencil"/>{paired&&<i className="desk-laptop"/>}
    </div>
    {occupied&&(paired?[-22,22]:[0]).map((offset,seat)=><Person key={offset} x={x+offset} y={y+(paired?13:-7)}
      activity={seat===0&&teammate?teammate.activity:studio?'drawing':index%2?'reading':'writing'}
      color={seat===0&&teammate?teammate.color:people[(index+seat)%people.length]}
      label={seat===0?teammate?.name:undefined}
      name={studentNames[(index+seat)%studentNames.length]} variant={index+seat}/>) }
  </>;
});

const CampusBackdrop = memo(function CampusBackdrop({night}) {
  const canvas = useRef(null);
  useEffect(()=>{
    const element = canvas.current;
    const image = new Image();
    image.onload = ()=>element.getContext('2d').drawImage(image,0,0,element.width,element.height);
    image.src = night?nightArt:campusArt;
    return ()=>{image.onload=null;};
  },[night]);
  return <canvas className="reference-art" ref={canvas} width={1672} height={941} role="img" aria-label="DYPIU Campus pixel-art map"/>;
});

function MapEntrance({place, go}) {
  const [left,top,width,height] = place.hit;
  return <button className="map-entrance" style={{left:left+'%',top:top+'%',width:width+'%',height:height+'%'}}
    onClick={go} aria-label={'Walk to '+place.name}/>;
}

function Dialog({title,onClose,children}) {
  const dialog = useRef(null);
  useEffect(()=>{
    const element = dialog.current;
    element.showModal();
    return ()=>element.close();
  },[]);
  return <dialog className="game-dialog" ref={dialog} onCancel={event=>{event.preventDefault();onClose();}}>
    <div className="dialog-title"><h2>{title}</h2><button className="quiet" aria-label="Close" onClick={onClose}>✕</button></div>
    {children}
  </dialog>;
}

function CafeForecast({minute, id, forecast, nudge}) {
  const level = forecast.crowd/forecast.capacity;
  const crowdLabel = level>=.65?'High':level>=.3?'Medium':'Low';
  const [hour,minutes] = forecast.bestOrderTime.split(':').map(Number);
  return <>
    <div className="watch-readout"><span>{timeLabel(minute)}</span>{forecast.rush&&<strong className="rush-tag">Rush</strong>}</div>
    <div className="crowd-label"><span>Crowd · {crowdLabel}</span><span>{forecast.crowd}/{forecast.capacity}</span></div>
    <meter min={0} max={forecast.capacity} value={forecast.crowd} aria-label="Café occupancy"/>
    <p><strong>Best time to order</strong> {timeLabel(hour*60+minutes)}{forecast.saveMinutes>0&&' · Save '+forecast.saveMinutes+' min'}</p>
    <div className="forecast-chart" aria-label="Predicted waits over the next hour">
      {nextHour(id,minute).filter(slot=>slot.time<NIGHT_START).map(({time,wait})=><span key={time} style={{height:Math.max(9,wait/25*100)+'%'}} title={timeLabel(time)+' · '+wait+' min'}/>)}
    </div>
    <p className="forecast-caption">Next 60 minutes</p>
    <div className="presets"><button onClick={()=>nudge(-15)}>−15 min</button><button onClick={()=>nudge(15)}>+15 min</button></div>
  </>;
}

function App() {
  const minute = useCampusClock(clock=>clock.minute);
  const setMinute = useCampusClock(clock=>clock.setMinute);
  const adjustMinute = useCampusClock(clock=>clock.adjustMinute);
  const setPeriod = useCampusClock(clock=>clock.setPeriod);
  const [started,setStarted] = useState(false);
  const [room,setRoom] = useState(null);
  const [position,setPosition] = useState(start);
  const [score,setScore] = useState(0);
  const [session,setSession] = useState(false);
  const [result,setResult] = useState(false);
  const [timeEditor,setTimeEditor] = useState(true);
  const night = minute>=NIGHT_START || minute<DAY_START;
  const playing = useCampusClock(clock=>clock.playing);
  const togglePlaying = useCampusClock(clock=>clock.togglePlaying);
  const speed = useCampusClock(clock=>clock.speed);
  const setSpeed = useCampusClock(clock=>clock.setSpeed);
  const tick = useCampusClock(clock=>clock.tick);
  const [help,setHelp] = useState(false);
  const [destinations,setDestinations] = useState(false);
  const [zoom,setZoom] = useState(false);
  const [fullscreen,setFullscreen] = useState(false);
  const [moving,setMoving] = useState(false);
  const [heading,setHeading] = useState('down');
  const animationState = useRef({moving:false,heading:'down'});
  const [counterDismissed,setCounterDismissed] = useState(false);
  const grade = score>=10;
  const sprint = useRef(false);
  const blockedInput = useRef(false);
  blockedInput.current = timeEditor || help || result || destinations;
  const app = useRef(null);
  const nativeFullscreen = useRef(false);
  const map = useRef(null);
  const viewport = useRef(null);
  const lastRoom = useRef(null);
  const current = useRef(start);
  const route = useRef([]);
  const target = useRef(null);
  const keys = useRef(new Set());
  const lastServiceMinute = Math.min(closes,NIGHT_START);
  const open = minute >= opens && minute < lastServiceMinute;
  const presenting = presentationOpen(minute);
  const atCounter = room && distance(position,counter)<82;
  const nearby = room ? null : places.find(place=>distance(position,{x:place.x,y:place.door})<40);
  const cafe = room && !room.academic;
  const aiml = room?.id==='j';
  const forecast = cafe && open ? cafeAt(room.id,minute) : null;
  const {crowd=0,queue=0,wait=0} = forecast || {};
  const atTeacher = aiml && distance(position,teacherDesk)<75;
  const desks = aiml ? aimlDesks : classroomSeats;
  const furniture = cafe ? diningTables[room.id] : room ? desks : [];
  const running = session && aiml && atTeacher && presenting && !grade;
  const watchVisible = atCounter && !counterDismissed;

  function relocate(point) {
    current.current = point;
    setPosition(point);
  }

  function enter(place) {
    route.current = [];
    target.current = null;
    keys.current.clear();
    setCounterDismissed(false);
    setRoom(place);
    relocate(entry);
    map.current?.focus({preventScroll:true});
  }

  function leave() {
    route.current = [];
    target.current = null;
    keys.current.clear();
    relocate({x:room.x,y:room.door});
    setSession(false);
    setRoom(null);
    map.current?.focus({preventScroll:true});
  }

  function walkTo(place) {
    const from = current.current;
    target.current = place;
    route.current = [{x:from.x,y:351},{x:place.x,y:351},{x:place.x,y:place.door}];
    map.current?.focus({preventScroll:true});
  }

  function walkInside(point) {
    route.current = findRoute(current.current,point,Boolean(room),furniture);
    map.current?.focus({preventScroll:true});
  }

  function beginPresentation() {
    if (presenting && !grade) setSession(true);
  }

  useEffect(()=>{
    if (grade && session) {
      setSession(false);
      setResult(true);
    }
  },[session,grade]);

  useEffect(()=>{
    if (!running || timeEditor || help) return;
    const timer = window.setInterval(()=>setScore(value=>Math.min(10,value+1)),650);
    return ()=>window.clearInterval(timer);
  },[running,timeEditor,help]);

  useEffect(()=>{
    if (!started || !playing || timeEditor || result) return;
    const timer = window.setInterval(tick,1000);
    return ()=>window.clearInterval(timer);
  },[started,playing,timeEditor,result,tick]);

  useEffect(()=>{
    if (!atCounter) setCounterDismissed(false);
  },[atCounter]);

  useEffect(()=>{
    if (!started) return;
    let animation;
    let previous = 0;
    function tick(now) {
      const step = Math.min(35,now-(previous || now))*(sprint.current?.37:.24);
      previous = now;
      if (blockedInput.current) {
        keys.current.clear();
        sprint.current = false;
        animation = requestAnimationFrame(tick);
        return;
      }
      const active = [...keys.current].map(key=>controls[key]);
      const point = current.current;
      let dx = 0, dy = 0;
      if (active.length) {
        route.current = [];
        target.current = null;
        for (const [x,y] of active) {dx+=x; dy+=y;}
      } else if (route.current.length) {
        dx = route.current[0].x-point.x;
        dy = route.current[0].y-point.y;
        if (Math.hypot(dx,dy) <= step) {
          relocate(route.current.shift());
          dx = 0;
          dy = 0;
          if (!route.current.length && target.current) enter(target.current);
        }
      }
      const length = Math.hypot(dx,dy);
      const inMotion = Boolean(length);
      if (animationState.current.moving!==inMotion) {
        animationState.current.moving=inMotion;
        setMoving(inMotion);
      }
      if (length) {
        const direction = Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
        if (animationState.current.heading!==direction) {
          animationState.current.heading=direction;
          setHeading(direction);
        }
        const next = {x:Math.max(28,Math.min(972,point.x+dx/length*step)),y:Math.max(room?190:40,Math.min(570,point.y+dy/length*step))};
        if (!active.length || !blocked(next,Boolean(room),furniture)) relocate(next);
        else if (dx && !blocked({x:next.x,y:point.y},Boolean(room),furniture)) relocate({x:next.x,y:point.y});
        else if (dy && !blocked({x:point.x,y:next.y},Boolean(room),furniture)) relocate({x:point.x,y:next.y});
      }
      animation = requestAnimationFrame(tick);
    }
    function isUiInput(element) {
      return element instanceof HTMLElement && ['INPUT','SELECT','TEXTAREA','BUTTON'].includes(element.tagName);
    }
    function keyDown(event) {
      if (blockedInput.current || event.altKey || event.metaKey || event.ctrlKey) return;
      const key = event.key.toLowerCase();
      if (key === 'escape' && room) {
        if (cafe && watchVisible) setCounterDismissed(true);
        else leave();
        map.current?.focus({preventScroll:true});
        return;
      }
      if (isUiInput(event.target)) return;
      if (key === 'h' && !event.repeat) setHelp(true);
      if (key === 'shift') sprint.current = true;
      if (Object.hasOwn(controls,key)) {
        event.preventDefault();
        keys.current.add(key);
      }
      if (key === 'e' && !event.repeat) {
        const place = places.find(place=>distance(current.current,{x:place.x,y:place.door})<40);
        if (room?.id==='j' && distance(current.current,teacherDesk)<75) beginPresentation();
        else if (room && distance(current.current,entry)<65) leave();
        else if (!room && place) enter(place);
      }
    }
    const keyUp = event=>{
      if (event.key==='Shift') sprint.current=false;
      keys.current.delete(event.key.toLowerCase());
    };
    const clear = ()=>{keys.current.clear();sprint.current=false;};
    window.addEventListener('keydown',keyDown);
    window.addEventListener('keyup',keyUp);
    window.addEventListener('blur',clear);
    animation = requestAnimationFrame(tick);
    return ()=>{
      cancelAnimationFrame(animation);
      window.removeEventListener('keydown',keyDown);
      window.removeEventListener('keyup',keyUp);
      window.removeEventListener('blur',clear);
    };
  },[started,room,presenting,grade,cafe,watchVisible]);

  useEffect(()=>{
    if (lastRoom.current!==room) {
      lastRoom.current=room;
      if (window.matchMedia('(max-width: 760px)').matches) viewport.current?.scrollIntoView({block:'start'});
    }
  },[room]);

  useEffect(()=>{
    function syncFullscreen() {
      if (document.fullscreenElement===app.current) {
        nativeFullscreen.current = true;
        setFullscreen(true);
      } else if (nativeFullscreen.current) {
        nativeFullscreen.current = false;
        setFullscreen(false);
      }
    }
    document.addEventListener('fullscreenchange',syncFullscreen);
    return ()=>document.removeEventListener('fullscreenchange',syncFullscreen);
  },[]);

  async function toggleFullscreen() {
    const element = app.current;
    if (fullscreen) {
      if (document.fullscreenElement===element) {
        await document.exitFullscreen();
      } else {
        setFullscreen(false);
      }
      return;
    }

    // Some mobile browsers only support fullscreen video. The CSS layout works there too.
    setFullscreen(true);
    if (document.fullscreenEnabled && element?.requestFullscreen) {
      try { await element.requestFullscreen(); } catch {}
    }
    element?.scrollTo({top:0});
  }

  function chooseDestination(place) {
    setDestinations(false);
    if (!started) startExploring();
    walkTo(place);
  }

  function touchInteract() {
    if (!started) return startExploring();
    if (aiml && atTeacher) return beginPresentation();
    if (aiml) return walkInside(teacherDesk);
    if (cafe) {
      setCounterDismissed(false);
      return walkInside(counter);
    }
    if (room) return leave();
    if (nearby) return enter(nearby);
    setDestinations(true);
  }

  function startExploring() {
    setStarted(true);
    setTimeEditor(false);
    map.current?.focus({preventScroll:true});
  }

  function walkOnMap(event) {
    if (!started) return;
    const box = event.currentTarget.getBoundingClientRect();
    const point = {x:Math.min(972,Math.max(28,(event.clientX-box.left)*1000/box.width)),y:Math.min(570,Math.max(room?190:40,(event.clientY-box.top)*600/box.height))};
    target.current = null;
    route.current = findRoute(current.current,point,Boolean(room),furniture);
    map.current?.focus({preventScroll:true});
  }

  function queueSprites(count) {
    return Array.from({length:count},(_,index)=>{
      const columns = room.id==="big" ? 18 : 12;
      const row = Math.floor(index/columns);
      const col = row%2 ? columns-1-index%columns : index%columns;
      return <Person key={index} x={(room.id==="big"?288:365)+col*24} y={(room.id==="big"?305:326)+row*27+(index%3)*2}
        activity={index===0?'ordering':'queueing'} color={people[index%people.length]} variant={index}/>;
    });
  }
  const pickup = minute+wait;
  const campusPopulation = open
    ? Math.min(paths.length,8+Math.floor(places.reduce((sum,place)=>sum+(cafeAt(place.id,minute)?.crowd||0),0)/11))
    : 3;

  return <div ref={app} className={'app '+(room?'room-view':'reference-view')+(night?' after-dark':'')+(fullscreen?' fullscreen-active':'')}>
    {room && <header>
      <div><h1>DYPIU Campus</h1></div>
      <div className="header-time">{timeLabel(minute)}</div>
    </header>}
    <main>

      <section className="world-panel">
        {room && <div className="panel-title">
          <h2>{room?.id==='j' ? 'J Block · AIML classroom' : room?.name || 'Campus map'}</h2>
          <button className="quiet" onClick={leave}>Back to campus</button>
        </div>}
        <div className={'map-viewport '+(!room&&zoom?'map-zoomed':'')} ref={viewport}>
        <div className={'world '+(room?'interior room-'+room.id+(cafe?' cafe-room':''):'campus reference-map')} ref={map} tabIndex={0} aria-label={room?.name || 'Interactive campus map'} onClick={walkOnMap}>
          {!room && <>
            <CampusBackdrop night={night}/>
            <div className="reference-time" aria-label="Campus time">{timeLabel(minute).padStart(8,"0")}</div>
            <div className="reference-mission">9–11 AM: <strong>{grade?'10/10':score+'/10'}</strong></div>
            {places.map(place=><React.Fragment key={place.id}>
              <MapEntrance place={place} go={event=>{
                event.stopPropagation();
                if (!started) startExploring();
                walkTo(place);
              }}/>
              {place.badge && <div className={'reference-wait '+(open?'wait-'+(cafeAt(place.id,minute).wait<8?'low':cafeAt(place.id,minute).wait<=15?'medium':'high'):'')} style={scale(...place.badge)}>
                {open ? 'Wait: '+cafeAt(place.id,minute).wait+' min' : 'Closed'}
                {open && cafeAt(place.id,minute).rush && <b className="rush-flag">Rush</b>}
              </div>}
            </React.Fragment>)}
            <div className="reference-walkers" aria-label="Students on campus">
              {!night&&paths.slice(0,Math.max(2,Math.floor(campusPopulation/2))).map(([x,y,endX,endY],index)=>
                <Person key={index} x={x} y={y} walk={[endX,endY]} variant={index} activity={index%4===0?'phone':index%4===1?'waving':undefined} color={people[index%people.length]} name={studentNames[index%studentNames.length]}/>
              )}
              {!night&&<Person x={285} y={545} walk={[281,406]} activity="guard" color="#32444f" name="Campus security"/>}
              {minute>=420 && minute<1080 && <Person x={645} y={464} activity="gardening" color="#51764c" name="Gardener watering plants"/>}
              {open && !night && <>
                <Person x={349} y={390} activity="chatting" color="#8369a6" name="Chatting with a friend"/>
                <Person x={368} y={390} activity="chatting" color="#986343" name="Chatting with a friend" variant={1}/>
                <Person x={306} y={326} activity="reading" color="#408788" name="Reading on the bench"/>
              </>}
              {minute>=500 && minute<540 && ['Anuska','Shruti','Sidz'].map((name,index)=>
                <Person key={name} x={385+index*45} y={367} walk={[465,321]} activity="walking-class" color={people[index]} label={name} variant={index}/>
              )}
              {night && <div className="campus-lamps" aria-hidden="true">{[[686,346],[185,411],[243,527],[698,411],[793,567]].map(([x,y])=><i key={x} style={scale(x,y)}/>)}</div>}
            </div>
            <div className="reference-watch" onClick={event=>event.stopPropagation()}>
              <Watch/>
            </div>
            <button className="reference-set-time" onClick={event=>{
              event.stopPropagation();
              setTimeEditor(true);
            }}>Set Time</button>
          </>}
          {room && <>
            <div className={'back-wall '+(cafe&&!open?'shuttered':'')}>
              {cafe ? <CafeWall id={room.id} open={open&&!night}/> : aiml ?
                classroomDetails.map(detail=><ReferenceDetail key={detail.className} src={classroomArt} {...detail}/>)
                : <div className={'class-board '+(room.id==='studio'?'drafting-board':'lesson-board')}>
                <strong>{room.id==='studio'?'Design studio':'Classroom'}</strong>
              </div>}
              {!cafe&&!aiml&&<span className="room-sign">{room.mark}</span>}
            </div>
            <div className="room-rug"/>
            {[140,860].map(x=><i key={x} className="floor-plant" style={scale(x,215)}/>)}
            {cafe && <CafeService id={room.id} open={open&&!night} busy={queue>=12}/>}
            {(cafe || aiml) && <button className={cafe?'counter-spot counter-timing':'counter-spot'} aria-label={cafe?'Order counter':undefined} style={scale(aiml?510:room.id==='big'?492:500,aiml?196:226)} onClick={event=>{event.stopPropagation();setCounterDismissed(false);walkInside(aiml?teacherDesk:counter);}}>
              {cafe ? <><span>Order counter</span>{open ? <><strong>{wait} min wait</strong><span>Pickup {timeLabel(pickup)}</span></> : <strong>Closed</strong>}</> : <span>{grade?'Presentation complete':'Go to Akansha Ma’am'}</span>}
            </button>}
            <button className="exit" style={scale(entry.x,560)} onClick={event=>{event.stopPropagation();leave();}}>Campus exit</button>
            {cafe && open && !night && <>
              <div aria-label="Students in the pickup queue">{queueSprites(queue)}</div>
              <Person x={492} y={213} activity="cooking" color="#f6eedc" name="Chef preparing orders"/>
              {crowd>=10 && <Person x={317} y={316} walk={[272,443]} activity="tray" color="#a36943" name="Carrying a meal tray" variant={2}/>}
              {crowd>=28 && <Person x={683} y={319} walk={[735,446]} activity="tray" color="#5f7c9d" name="Taking food to a table" variant={3}/>}
            </>}
            {cafe && <div aria-label="Cafeteria seating">
              {diningTables[room.id].map(([x,y],index)=><DiningTable key={x+'-'+y} x={x} y={y} variant={index*3}
                diners={open&&!night?Math.max(1,Math.min(4,2+Math.floor(crowd/13)-index%3)):0}/>)}
            </div>}
            {!cafe && <>
              {desks.map(([x,y],index)=>
                <StudentDesk key={index} x={x} y={y} index={index} studio={room.id==='studio'} paired={aiml} occupied={!night&&index<(aiml?(presenting?16:8):6)} teammate={aiml&&presenting?team.find(member=>member.seat===index):undefined}/>
              )}
              {aiml && presenting && <Person x={580} y={191} color="#a95681" activity="presenting" label="Akansha Ma’am"/>}
            </>}
          </>}
          {aiml && atTeacher && <div className="teacher-prompt" style={scale(teacherDesk.x,254)} onClick={event=>event.stopPropagation()}>
            {grade ? <strong>Presentation complete · 10/10</strong> : !presenting ? <span>Class not in session (9–11 AM)</span> : running ? <><strong>Presenting · {score}/10</strong><progress value={score} max={10}/></> : <button className="primary" onClick={beginPresentation}>{score?'Resume presentation':'Start presentation'} <kbd>E</kbd></button>}
          </div>}
          {aiml && running && <div className="presentation-slide" aria-live="off"><b>{['Campus crowd data','Predicting the wait','Planning pickup','Questions'][Math.min(3,Math.floor(score/3))]}</b><i/><i/><i/></div>}
          {started && <Person x={position.x} y={position.y} color="#3c83c7" player heading={heading} inMotion={moving} label="Abhishek"/>}
        </div>
        </div>
        <div className="world-footer">
          <div className="world-guidance">
            {!room && !started && <button className="primary" onClick={startExploring}>Enter campus</button>}
            <span>{nearby ? 'Entrance nearby · '+nearby.name : room ? (cafe ? 'Visit the counter for your pickup estimate' : aiml ? 'Meet Akansha Ma’am at the front' : 'Explore the room or return to campus') : 'Select a building to visit'}</span>
            <span className="controls-keyboard"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> · <kbd>E</kbd> interact</span>
          </div>
          <div className="game-actions">
            {!room && <button className="quiet" onClick={()=>setDestinations(true)}>Buildings</button>}
            <button className="quiet" onClick={()=>setTimeEditor(true)}>Clock <b>{timeLabel(minute)}</b></button>
            {!room && <button className="quiet zoom-button" aria-pressed={zoom} onClick={()=>setZoom(value=>!value)}>{zoom?'Fit map':'Zoom map'}</button>}
            {cafe && watchVisible && <a className="quiet details-link" href="#place-details">Wait details</a>}
            <button className="quiet fullscreen-button" type="button" aria-pressed={fullscreen} onClick={toggleFullscreen}>{fullscreen?'Exit fullscreen':'Fullscreen'}</button>
            <button className="quiet" onClick={()=>setHelp(true)}>Help</button>
          </div>
          <div className="touch-controls">
            <div className="touch-pad" aria-label="Move Abhishek">{directions.map(([key,icon])=><button key={key}
              aria-label={'Move '+key.slice(5)} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);keys.current.add(key);}}
              onPointerUp={()=>keys.current.delete(key)} onPointerCancel={()=>keys.current.delete(key)}
              onLostPointerCapture={()=>keys.current.delete(key)}>{icon}</button>)}</div>
            <button className="primary touch-interact" onClick={touchInteract}>{aiml ? (atTeacher?'Talk':'Go to teacher') : cafe?'Go to counter':room?'Exit room':nearby?'Enter building':'Choose building'}</button>
          </div>
        </div>
      </section>
      <aside>
        <section className="side-card">
          <h2>Campus watch</h2>
          <Watch/>
          <div className="watch-time">{timeLabel(minute)}</div>
          <label className="time-field">Set time
            <input type="time" value={String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')} onChange={event=>{if(event.target.value){const [hour,min]=event.target.value.split(':').map(Number);setMinute(hour*60+min);}}}/>
          </label>
          <div className="clock-controls"><button className="quiet" onClick={togglePlaying}>{playing?'Pause time':'Play time'}</button>
            <label>Speed <select value={speed} onChange={event=>setSpeed(Number(event.target.value))}>{[1,5,20].map(rate=><option key={rate} value={rate}>×{rate}</option>)}</select></label></div>
          <div className="presets"><button onClick={()=>setMinute(555)}>9:15 AM</button><button onClick={()=>setMinute(750)}>Lunch rush</button><button onClick={()=>setMinute(960)}>4:00 PM</button></div>
        </section>
        <section className="side-card place-card" id="place-details" aria-live="polite">
          {cafe ? <>
            <small>CAFETERIA COUNTER</small><h2>{room.name}</h2>
            {!watchVisible ? <p>Walk to the counter for the queue and pickup time.</p>
            : open ? <><div className="metrics"><div><strong>{wait} min</strong><span>Predicted wait</span></div><div><strong>{crowd}</strong><span>On site</span></div></div><div className="pickup">Pickup at <b>{timeLabel(pickup)}</b></div><CafeForecast minute={minute} id={room.id} forecast={forecast} nudge={adjustMinute}/></>
            : <p>Closed at {timeLabel(minute)}. Open {timeLabel(opens)} to {timeLabel(lastServiceMinute)}.</p>}
          </> : <>
            <small>J BLOCK · AIML</small><h2>Team presentation</h2>
            <p>Akansha Ma’am · 9:00 AM–11:00 AM</p>
            {aiml && (presenting ? <p>Abhishek joins Anuska, Shruti and Sidz at the presentation area.</p> : <p>The classroom presentation is outside its scheduled hours.</p>)}
            <div className={'mission '+(grade?'done':'')}>{grade ? 'Project complete · 10/10' : score+'/10 · '+(aiml&&presenting?'Talk to Akansha Ma’am':'Visit during presentation hours')}</div>
            {running && <progress aria-label="Presentation progress" value={score} max={10}/>}
          </>}
        </section>
      </aside>
    </main>
    <footer>Synthetic cafeteria dataset · Predictions generated locally in Python</footer>
    {timeEditor && <Dialog title="Set campus time" onClose={()=>setTimeEditor(false)}>
      <Watch snap={5}/>
      <div className="watch-time">{timeLabel(minute)}</div>
      <label className="time-field">Choose time
        <input type="time" value={String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')} onChange={event=>{
          if(event.target.value){const [hour,min]=event.target.value.split(':').map(Number);setMinute(hour*60+min);}
        }}/>
      </label>
      <div className="presets"><button onClick={()=>setPeriod(false)}>AM</button><button onClick={()=>setPeriod(true)}>PM</button><button onClick={()=>setMinute(765)}>Lunch rush</button></div>
      <div className="clock-controls">
        <button className="quiet" onClick={togglePlaying}>{playing?'Pause clock':'Play clock'}</button>
        <label>Speed <select value={speed} onChange={event=>setSpeed(Number(event.target.value))}>{[1,5,20].map(rate=><option key={rate} value={rate}>×{rate}</option>)}</select></label>
      </div>
      <button className="primary dialog-action" onClick={startExploring}>{started?'Apply time':'Start Metaverse'}</button>
    </Dialog>}
    {destinations && <Dialog title="Choose a building" onClose={()=>setDestinations(false)}>
      <div className="destination-list">{places.map(place=><button className="quiet" key={place.id} onClick={()=>chooseDestination(place)}>
        <span>{place.name}</span>
        {!place.academic&&<small>{open?cafeAt(place.id,minute).wait+' min wait':'Closed'}</small>}
      </button>)}</div>
    </Dialog>}
    {help && <Dialog title="Campus controls" onClose={()=>setHelp(false)}>
      <p>WASD or arrow keys to move · Shift to run · E to enter or talk · Esc to close or exit</p>
      <ul>{rushWindows.map(window=><li key={window.label}>{window.label} · {timeLabel(window.start)}–{timeLabel(window.end)}</li>)}</ul>
      <p>Café wait badges use green for under 8 min, amber for 8–15 min, and red for over 15 min.</p>
    </Dialog>}
    {result && <Dialog title="Presentation complete!" onClose={()=>setResult(false)}>
      <div className="completion-result" aria-live="polite"><strong>10/10</strong><p>Akansha Ma’am graded the AIML project. Abhishek, Anuska, Shruti and Sidz have completed their presentation.</p>
      <div className="confetti" aria-hidden="true">{Array.from({length:12},(_,index)=><i key={index} style={{'--piece':index}}/>)}</div></div>
      <button className="primary dialog-action" onClick={()=>setResult(false)}>Back to class</button>
    </Dialog>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
