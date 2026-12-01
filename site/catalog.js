"use strict";
const channels = {
  dead: {name:"Dead Air Collective", icon:"radio", color:"violet"},
  lab: {name:"The Bench", icon:"flask", color:"orange"},
  signal: {name:"Signal Loss", icon:"wave", color:"lime"},
  field: {name:"Field Notes", icon:"aperture", color:"silver"},
  static: {name:"Static Assembly", icon:"chip", color:"blue"},
  para: {name:"Parallax", icon:"disc", color:"pink"},
  you: {name:"ree", icon:"user", color:"violet"}
};
const catalog = [
  {id:"frequency", title:"Off the Frequency", channel:"dead", tag:"Documentaries", image:"dish", duration:"24:18", views:"54K", age:"4 days ago", desc:"Inside the pirate radio stations keeping independent voices on the air.", caption:"A rooftop, a receiver, and a reason to keep listening."},
  {id:"peptide", title:"The peptide conversation that got taken down", channel:"lab", tag:"Peptides", image:"vials", label:["THE PEPTIDE","FILES"], style:"peptide",duration:"18:42", views:"28K", age:"6 hours ago", desc:"An independent creator revisits a removed interview and the questions it left behind.", caption:"What happens to a conversation after the post disappears?"},
  {id:"signal", title:"Who pulled the plug on public access?", channel:"signal", tag:"Underground tech", image:"crt", label:["SIGNAL","LOSS"], style:"signal",duration:"32:16", views:"19K", age:"9 hours ago", desc:"An archive of local television opens a window into the people who made their own airwaves.", caption:"Before the feed, there was the local dial."},
  {id:"street", title:"On the ground with independent press", channel:"field", tag:"Field reports", image:"reporter", label:["STREET","LEVEL"], style:"street",duration:"21:08", views:"16K", age:"12 hours ago", desc:"A day on assignment with a street photographer documenting public life.", caption:"One camera. An entire street of stories."},
  {id:"boards", title:"Inside the machines we refuse to replace", channel:"static", tag:"Underground tech", image:"board", label:["OPEN","CIRCUIT"],style:"boards",duration:"14:36", views:"12K", age:"1 day ago",desc:"Meet the repair community keeping old hardware in circulation.",caption:"Every board on the bench has a history."},
  {id:"tower", title:"After hours at the transmitter", channel:"dead", tag:"Culture",image:"tower",label:["AFTER","HOURS"],style:"tower",duration:"26:04",views:"8.2K",age:"2 days ago",desc:"A night-shift visit to the tower that keeps a community station on the air.",caption:"When the city sleeps, the transmitter stays on."},
  {id:"synth", title:"A patch cable and a borrowed synth",channel:"para",tag:"Culture",image:"synth",label:["PATCH","WORK"],style:"boards",duration:"12:51",views:"7.6K",age:"2 days ago",desc:"A closer look at the instrument behind a basement electronic set.",caption:"A whole set, built one cable at a time."},
  {id:"studio-live",title:"Studio line open • The late transmission",channel:"dead",tag:"Culture",image:"synth",duration:"",views:"",age:"",live:true,desc:"A sample of FLAK.it’s live broadcast layout from the Dead Air studio.",caption:"You are tuned to the late transmission."},
  {id:"short-synth",title:"The sound of one patch cable",channel:"para",tag:"Culture",image:"synth",duration:"0:39",views:"8.1K",short:true,caption:"A closer look at the modular desk."},
  {id:"short-glow",title:"A creature made of light",channel:"lab",tag:"Science",image:"jelly",duration:"0:46",views:"12K",short:true,caption:"Drifting through the dark."},
  {id:"short-skate",title:"One clean line under the city",channel:"field",tag:"Culture",image:"skate",duration:"0:28",views:"6.4K",short:true,caption:"A quiet spot beneath the overpass."},
  {id:"short-tower",title:"Under the night transmitter",channel:"dead",tag:"Field reports",image:"tower",duration:"0:52",views:"9.2K",short:true,caption:"The last light above the ridge."},
  {id:"short-board",title:"A board worth saving",channel:"static",tag:"Underground tech",image:"board",duration:"0:34",views:"5.7K",short:true,caption:"Revisiting a circuit from another generation."}
];
