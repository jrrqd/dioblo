// Only the packaged app imports this module.
import {app} from './main.js';
import {installTelemetry} from './telemetry.js';

import {FramePacing} from './frame-pacing.js';

app.pacing = new FramePacing();
installTelemetry(app);

window.diobloBackground=()=>{
  app.input.reset();
  app.checkpointCampaign();
};

window.diobloBack=()=>{
  if(app.pending)return true;
  const scene=app.scene;
  if(!scene || app.sceneName==='loading' ||
     (app.sceneName==='title' && !scene.panel && !scene.settingsOpen))return false;
  // Use the focused dialog's Escape handling before falling back to world input.
  const target=document.activeElement || document.body;
  const key={key:'Escape',code:'Escape',bubbles:true,cancelable:true};
  target.dispatchEvent(new KeyboardEvent('keydown',key));
  target.dispatchEvent(new KeyboardEvent('keyup',key));
  return true;
};
