// Static game pages can live at the root or under a subdirectory.
export async function publicPresence(signal) {
  const path=new URL('../../api/multi/presence',import.meta.url);
  const timeout=AbortSignal.timeout(6000);
  const response=await fetch(path,{signal:signal?AbortSignal.any([signal,timeout]):timeout,cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw new Error('presence');
  const value=await response.json();
  if(!Number.isSafeInteger(value.online)||value.online<0)throw new Error('presence');
  return value;
}
