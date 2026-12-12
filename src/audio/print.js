import { parts, renderInstrument } from './ensemble.js?v=heroes1';

for (const name of parts) {
  const samples = renderInstrument(name);
  self.postMessage({name, samples}, [samples.buffer]);
}
self.close();
