// Only the packaged app imports this module. The native host can invoke two
// operations but the web game receives no Java objects or device privileges.
import {app} from './main.js';

window.diobloBackground=()=>{
  app.input.reset();
  app.checkpointCampaign();
  if(app.sceneName==='online')app.scene.onVisibility();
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
