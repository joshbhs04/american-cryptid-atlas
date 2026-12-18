(()=>{'use strict';
const d=window.ATLAS,$=s=>document.querySelector(s);
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const link=(text,url)=>{const a=make('a',text);a.href=url;if(/^https?:/.test(url)){a.target='_blank';a.rel='noopener noreferrer'}return a};
const stateURL=r=>'state.html?region='+encodeURIComponent(r);
const encounterURL=l=>'encounter.html?id='+encodeURIComponent(l.id);
const nameState=l=>l.place.split(',').pop().trim();
const real=d.locations.filter(l=>!l.fictional&&Number.isFinite(l.latitude)&&Number.isFinite(l.longitude));
const jokes=d.fictional_sightings||[];
const count=r=>d.regional_entries.filter(e=>e.region===r).length;
const allRegions=[...new Set(d.regional_entries.map(e=>e.region))].sort();
function jokeCard(l){const a=make('article',undefined,'joke-panel');a.append(make('span','FICTIONAL JOKE','fiction-label'),make('h3',l.name),make('p',l.place),make('p','An entirely fictional campfire dispatch. Not a historical report or expedition destination.'),link('Read the dispatch',encounterURL(l)));return a}
if($('#campfire')){$('#campfire').append(make('h2','Campfire jokes'),make('p','Just for fun. These invented stories are separate from historical records.'));for(const l of jokes)$('#campfire').append(jokeCard(l))}
if($('#state-extras')){const r=new URLSearchParams(location.search).get('region');if(allRegions.includes(r)){const box=make('section',undefined,'panel');const n=real.filter(l=>nameState(l)===r).length;box.append(make('h2','Mapped records in '+r),make('p',n+' historical or folklore locations currently mapped.'));if(n)box.append(link('View '+r+' sightings','sightings.html?state='+encodeURIComponent(r)));else box.append(make('p','No mapped records yet. Directory associations are not sighting locations.'));$('#state-extras').append(box);jokes.filter(l=>nameState(l)===r).forEach(l=>$('#state-extras').append(jokeCard(l)))}}
if($('#actual-state-map')){
 const host=$('#actual-state-map'), list=$('#state-links'), status=$('#state-info');
 const svgNS='http://www.w3.org/2000/svg', svgEl=(tag,attrs)=>{const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
 if(Array.isArray(window.STATE_BOUNDARIES)&&STATE_BOUNDARIES.length===50){
  const svg=svgEl('svg',{viewBox:'-65 0 1035 620',class:'state-map','aria-label':'Interactive geographic map of the fifty United States'});
  for(const s of STATE_BOUNDARIES){const a=svgEl('a',{href:stateURL(s.name),'aria-label':s.name+', '+count(s.name)+' directory entries',tabindex:0});const path=svgEl('path',{d:s.path,'fill-rule':'evenodd'});const title=svgEl('title',{});title.textContent=s.name+' · '+count(s.name)+' entries';a.append(title,path);const update=()=>status.textContent=s.name+' — '+count(s.name)+' directory entries · Select to explore.';a.addEventListener('focus',update);a.addEventListener('pointerenter',update);svg.append(a)}
  for(const s of STATE_BOUNDARIES.filter(s=>s.label)){const t=svgEl('text',{x:s.center[0],y:s.center[1]+5,'text-anchor':'middle','aria-hidden':'true'});t.textContent=s.abbr;svg.append(t)}host.append(svg)
 }else host.append(make('p','The map is unavailable. All states and territories remain accessible below.'));
 for(const r of allRegions){const a=link(r,stateURL(r));a.append(make('small',String(count(r))));list.append(a)}
}
function nearby(){
 const town=$('#near-town'),lat=$('#near-lat'),lon=$('#near-lon'),radius=$('#near-radius'),kind=$('#near-kind'),status=$('#near-status'),results=$('#near-results'),pick=$('#near-pick');
 let map,layer,picking=false;
 const origins=new Map([['Philadelphia, Pennsylvania',[39.95,-75.16]],['Furlong, Pennsylvania',[40.2961,-75.0822]]]);
 for(const l of real)if(!origins.has(l.place))origins.set(l.place,[l.latitude,l.longitude]);
 for(const [name] of [...origins].sort((a,b)=>a[0].localeCompare(b[0])))town.add(new Option(name,name));
 for(const k of [...new Set(real.map(l=>l.kind))].sort())kind.add(new Option(k,k));
 const rad=v=>v*Math.PI/180;
 function distance(a,b,x,y){const h=Math.sin(rad(x-a)/2)**2+Math.cos(rad(a))*Math.cos(rad(x))*Math.sin(rad(y-b)/2)**2;return 3958.76*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))}
 function setOrigin(a,b){lat.value=Number(a).toFixed(5);lon.value=Number(b).toFixed(5)}
 if(window.L){
  try{map=L.map('near-map').setView([39,-96],4);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).on('tileerror',()=>{$('#near-tile-warning').hidden=false}).addTo(map);layer=L.layerGroup().addTo(map);pick.disabled=false;map.on('click',e=>{if(!picking)return;picking=false;pick.textContent='Choose point on map';town.value='';setOrigin(e.latlng.lat,e.latlng.lng);search()})}catch(e){$('#near-map').hidden=true;map=null}
 }else $('#near-map').hidden=true;
 function search(){
  if(!lat.value.trim()||!lon.value.trim()){status.textContent='Choose a town, use your location, select a map point, or enter coordinates.';return;}
  const a=Number(lat.value),b=Number(lon.value),r=Number(radius.value);
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<-90||a>90||b<-180||b>180){status.textContent='Enter valid latitude (−90 to 90) and longitude (−180 to 180).';return;}
  const found=real.filter(l=>!kind.value||l.kind===kind.value).map(l=>({l,mi:distance(a,b,l.latitude,l.longitude)})).filter(x=>x.mi<=r).sort((a,b)=>a.mi-b.mi);
  results.replaceChildren();
  status.textContent=found.length+' mapped record'+(found.length===1?'':'s')+' within '+r+' miles'+(town.value?' of '+town.value:' of your selected point')+'. Distances are approximate.';
  if(layer){layer.clearLayers();const center=L.circle([a,b],{radius:r*1609.344,color:'#315b43',weight:2,fillOpacity:0.08}).addTo(layer);L.circleMarker([a,b],{radius:7,color:'#25392e',fillOpacity:1}).bindTooltip('Search center').addTo(layer);map.fitBounds(center.getBounds(),{padding:[12,12],maxZoom:10})}
  for(const {l,mi} of found){
   const card=make('article'),h=make('h3');h.append(link(l.name,encounterURL(l)));card.append(make('div',mi.toFixed(1)+' mi','near-distance'),h,make('p',l.place),make('span',[l.kind,l.date||'Date unspecified'].join(' · '),'tag'),link('View encounter',encounterURL(l)));results.append(card);
   if(layer){const popup=make('div');popup.append(link(l.name,encounterURL(l)),make('p',l.place+' · '+mi.toFixed(1)+' mi'));L.marker([l.latitude,l.longitude],{title:l.name,icon:L.divIcon({className:'cryptid-pin',html:'📍',iconSize:[32,32],iconAnchor:[16,16],popupAnchor:[0,-16]})}).bindPopup(popup).addTo(layer)}
  }
  if(!found.length)results.append(make('p','No mapped records found. Try increasing the radius or changing the report type. A lack of records does not mean no local legends exist.'));
 }
 town.onchange=()=>{if(origins.has(town.value)){setOrigin(...origins.get(town.value));search()}};
 lat.oninput=lon.oninput=()=>{town.value=''};
 $('#near-search').onclick=search;
 radius.onchange=kind.onchange=()=>{if(lat.value&&lon.value)search()};
 pick.onclick=()=>{picking=!picking;pick.textContent=picking?'Cancel map selection':'Choose point on map';status.textContent=picking?'Tap a location on the map to set the search center.':'Map selection canceled.';if(picking)$('#near-map').scrollIntoView({block:'center',behavior:'smooth'})};
 $('#near-gps').onclick=()=>{if(!navigator.geolocation){status.textContent='Location is unavailable. Choose a town or enter coordinates instead.';return}status.textContent='Waiting for location permission…';navigator.geolocation.getCurrentPosition(pos=>{town.value='';setOrigin(pos.coords.latitude,pos.coords.longitude);search()},()=>{status.textContent='Could not access your location. Choose a known place, map point, or coordinates instead.'},{enableHighAccuracy:false,timeout:10000,maximumAge:60000})};
}
if($('#nearby'))nearby();
})();
