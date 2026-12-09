// A gesture is [offset, length, starting pitch, turning pitch, final pitch].
// Each call shares a glottal source with a little unvoiced air. Faster pulse
// rates give the large animals a rough throat and the spirits a tremolo.
const calls = {
  tuyul:            [11,.08,.09, [[0,.081,680,843,533],[.084,.132,631,765,478]]],
  jenglot:          [36,.43,.67, [[0,.191,308,470,119]]],
  pocong:           [6,.16,.42, [[0,.353,138,214,93]]],
  genderuwo:        [27,.58,.49, [[0,.174,117,152,75],[.153,.378,74,158,58]]],
  penanggalan:      [14,.23,.38, [[0,.331,182,450,562]]],
  mamat:            [7,.32,.17, [[0,.201,192,162,121],[.22,.368,164,273,256]]],
  sintren:          [5,.06,.07, [[0,.235,382,527,410],[.065,.26,513,703,548]]],
  susuk:            [13,.34,.57, [[0,.358,542,377,581]]],
  wewe_gombel:      [6,.11,.22, [[0,.55,245,381,128],[.29,.345,370,334,185]]],
  keong_emas:       [18,.12,.06, [[0,.391,295,442,589],[.06,.39,442,663,884]]],
  sundel_bolong:    [7,.09,.23, [[0,.149,611,759,433],[.15,.106,530,714,449],[.27,.33,524,710,322]]],
  bujang_ganong:    [22,.38,.15, [[0,.197,142,227,113],[.208,.159,181,266,178],[.383,.245,170,319,152]]],
  nyai_roro_kidul:  [4,.07,.36, [[0,.54,281,479,303],[.08,.549,373,635,402]]],
  batara_kala:      [32,.85,.43, [[0,.779,55,94,45],[.068,.703,90,152,66],[.18,.58,123,189,96]]],
  babi_ngepet:      [28,.36,.29, [[0,.16,148,211,86],[.13,.27,117,164,65]]],
  kuntilanak:       [6,.08,.12, [[0,.63,360,752,505]]],
  hantu_jeruk_purut:[4,.18,.10, [[0,.38,485,374,266],[.13,.44,598,460,318]]],
  cindaku:          [37,.51,.24, [[0,.53,86,218,74]]],
  ahool:            [8,.12,.07, [[0,.21,448,964,725],[.18,.34,725,1180,535]]],
  orang_bati:       [19,.21,.26, [[0,.12,770,684,345],[.12,.14,853,725,421],[.25,.21,996,643,290]]],
  banaspati:        [43,.72,.80, [[0,.56,53,134,63]]],
  leak:             [13,.30,.25, [[0,.18,278,427,316],[.19,.24,314,551,263]]],
  kuyang:           [9,.14,.32, [[0,.48,572,247,162]]],
  palasik:          [5,.10,.19, [[0,.3,129,276,248],[.21,.32,241,346,297]]],
  buto_ijo:         [26,.68,.26, [[0,.21,66,96,51],[.16,.73,58,119,43]]],
  rangda:           [7,.18,.11, [[0,.53,213,487,335],[.095,.64,331,718,416],[.36,.48,239,421,148]]],
};

export const creatures = Object.keys(calls);
const TAU = 2*Math.PI;
export function printCall(id,rate) {
  const [pulse,grit,breath,gestures] = calls[id];
  const duration = Math.max(...gestures.map(([at,len])=>at+len));
  const data = new Float32Array(Math.ceil(duration*rate));
  let seed=4981, peak=.01;
  for (const [at,len,a,b,c] of gestures) {
    let phase=0, low=0, high=0;
    for (let i=0; i<Math.round(len*rate); i++) {
      const t=i/rate, u=t/len, index=Math.round(at*rate)+i;
      const pitch = u<.4 ? a+(b-a)*u/.4 : b+(c-b)*(u-.4)/.6;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      high+=(noise-high)*.35;
      low+=(high-low)*.067;
      const rasp = Math.sin(TAU*pulse*t);
      phase+=TAU*pitch*(1+.016*rasp+grit*.12*low)/rate;
      const glottis = phase+grit*Math.sin(.51*phase)+.22*Math.sin(phase*2);
      const voice = .55*Math.sin(glottis)+.23*Math.sin(2*glottis)+.14*Math.sin(3*glottis);
      const env = Math.min(1,t/.026,(len-t)/(.51*len))*(.78+.22*rasp);
      data[index]+=env*(voice+breath*(high-low)*2);
      peak=Math.max(peak,Math.abs(data[index]));
    }
  }
  for (let i=0;i<data.length;i++) data[i]*=.78/peak;
  return data;
}

// Wind centre, resonance, volume, intermittent foreground sound.
// The same wind moves differently around rock, deep wells and tree cover.
export const habitats = {
  reruntuhan_kuil: [420,1.4,.071,'stone'],
  makam_jeruk_purut: [705,4,.086,'wail'],
  hutan_larangan: [1600,.65,.042,'insect'],
  goa_nangka: [290,2,.095,'drop'],
  kawah_bara: [176,.62,.19,'embers'],
  sumur_abadi: [505,3.1,.076,'drop'],
  pura_senja: [812,2.3,.054,'bell'],
  akar_prahara: [1130,.9,.049,'insect'],
  kadhaton_murni: [354,1.8,.081,'bell'],
};
