import React, {memo} from 'react';
import './cafeterias.css';
import cafeteriaArt from './cafeteria-one-reference.webp';
import {ReferenceDetail} from './reference-detail.jsx';

export const diningTables = {
  big:[[210,350],[445,350],[690,350],[210,463],[445,463],[690,463],[820,465]],
  garden:[[178,335],[145,460],[337,403],[680,334],[838,390],[695,487]],
  cblock:[[146,325],[146,402],[146,479],[854,325],[854,402],[854,479]],
  arch:[[234,352],[234,474],[755,318],[755,457]],
};
const cafeteriaDetails = [
  {className:'cafe-reference-title',crop:[604,12,468,74]},
  {className:'cafe-reference-menu',crop:[419,95,842,78]},
  {className:'cafe-reference-kitchen',crop:[421,178,837,73]},
  {className:'cafe-reference-fridge',crop:[1264,160,85,121]},
  {className:'cafe-reference-poster',crop:[1402,132,112,124]},
  {className:'cafe-reference-sofa',crop:[203,243,146,77]},
];

const cafeDesigns = {
  big: {name:'Big Cafeteria', number:'01', menu:['Burgers','Rice bowls','Juice'], feature:'Hot kitchen', prop:'grill'},
  garden: {name:'Garden Café', number:'02', menu:['Sandwiches','Fruit bowls','Lime soda'], feature:'Juice bar', prop:'juice'},
  cblock: {name:'C Block Café', number:'03', menu:['Masala chai','Samosas','Biscuits'], feature:'Tea station', prop:'kettle'},
  arch: {name:'Architecture Café', number:'04', menu:['Filter coffee','Toasties','Cookies'], feature:'Coffee bar', prop:'coffee'},
};

export const CafeWall = memo(function CafeWall({id, open}) {
  const design = cafeDesigns[id];
  return <div className="cafe-scenery">
    {id==='big' ? <>
      {cafeteriaDetails.map(detail=><ReferenceDetail key={detail.className} src={cafeteriaArt} {...detail}/>)}
      {!open&&<div className="cafe-shutter cafe-reference-shutter"/>}
    </> : <>
    <div className="cafe-window" aria-hidden="true"><i/><i/><i/></div>
    <div className="cafe-menu">
      <span className="cafe-menu-number">{design.number}</span>
      <strong>{design.name}</strong>
      <ul>{design.menu.map(dish=><li key={dish}>{dish}</li>)}</ul>
    </div>
    <div className="cafe-pass" aria-hidden="true">
      <div className="cafe-canopy"/>
      <div className="cafe-shelf"><i/><i/><i/><i/><i/></div>
      <div className="cafe-cooktop"><i/><i/><i/></div>
      {!open && <div className="cafe-shutter"/>}
    </div>
    <div className={'cafe-station '+design.prop} aria-hidden="true">
      <span>{design.feature}</span><div className="station-appliance"><i/><i/><i/></div>
    </div>
    </>}
    {open&&<div className={'cafe-kitchen-effects '+design.prop} aria-hidden="true"><i/><i/><i/></div>}
  </div>;
});

export const CafeService = memo(function CafeService({open, busy, id}) {
  return <>
    <div className="cafe-queue-lane" aria-hidden="true"><i/><i/><i/><i/></div>
    {id==='garden'&&<div className="garden-planter" aria-hidden="true"><i/><i/><i/><i/></div>}
    {id==='cblock'&&<div className="booth-partitions" aria-hidden="true"><i/><i/></div>}
    {id==='arch'&&<div className="cafe-reading-shelf" aria-hidden="true"><i/><i/><i/><i/></div>}
    <div className="service-counter cafe-service-desk" aria-hidden="true">
      <div className="cafe-register"><i/></div>
      <div className="cafe-tray-stack"><i/><i/><i/></div>
      <div className="cafe-pickup-mark"><span>Pickup</span></div>
    </div>
    {open&&<div className={'cafe-serving '+(busy?'cafe-serving-busy':'')} aria-hidden="true"><i/><b/></div>}
  </>;
});
