import { csvReader, segmenter } from './engine.js';
onmessage = async ({ data: { file, map, total } }) => {
  try {
    const s = segmenter(map, total), csv = csvReader(r => s.row(r)), rd = file.stream().getReader(), dec = new TextDecoder(); let done = 0, told = 0;
    for (;;) { const { value, done: end } = await rd.read(); if (end) break; csv.push(dec.decode(value, { stream: true })); done += value.length; if (done - told > 2e6) { told = done; postMessage({ progress: done / file.size }); } }
    csv.push(dec.decode()); csv.end(); postMessage({ progress: 1 }); postMessage({ result: s.finish() });
  } catch (e) { postMessage(e.columns ? { columns: e.columns, guess: e.guess } : { error: e.message || 'The file could not be read.' }); }
};
