import React, {memo} from 'react';

export const ReferenceDetail = memo(function ReferenceDetail({src,crop,className}) {
  const [x,y,width,height] = crop;
  const imageStyle = {
    width:1672/width*100+'%',
    height:941/height*100+'%',
    left:-x/width*100+'%',
    top:-y/height*100+'%',
  };
  return <div className={'interior-art '+className} style={{aspectRatio:width/height}} aria-hidden="true">
    <img src={src} alt="" style={imageStyle} draggable={false}/>
  </div>;
});
