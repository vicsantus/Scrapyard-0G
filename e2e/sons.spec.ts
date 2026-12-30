import { expect, test } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';

// A página de sons não vai para dist/: sobe um servidor de desenvolvimento só para ela.
let server: ViteDevServer, url: string;
test.beforeAll(async ({}, info) => { server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'silent', cacheDir: `${info.project.outputDir}/vite-${info.workerIndex}` }); await server.listen(); url = `${server.resolvedUrls!.local[0]}sons.html`; });
test.afterAll(() => server.close());

interface Sons { createEngine: typeof import('../src/ui/audio/synthEngine.ts').createEngine; ATTRIBUTES: typeof import('../src/ui/audio/voices.ts').ATTRIBUTES; SHOTS: typeof import('../src/ui/audio/voices.ts').SHOTS; BACKGROUND: typeof import('../src/ui/audio/music.ts').BACKGROUND; POLES: typeof import('../src/ui/audio/voices.ts').POLES; gestureSound: typeof import('../src/ui/audio/gestures.ts').gestureSound; state(): { voices: number; held: string[] } | null }
declare global { interface Window { sons: Sons } }

test('cada som sai de verdade do navegador: nenhum mudo, nenhum estoura, e as faixas diferem', async ({ page }) => {
  await page.goto(url);
  const heard = await page.evaluate(async () => {
    const { createEngine, ATTRIBUTES, SHOTS, BACKGROUND, POLES, gestureSound } = window.sons, out: Record<string, { rms: number; peak: number }> = {};
    /** Passa pelo caminho inteiro do jogo, compressor incluído, sem alto-falante. */
    async function hear(name: string, start: (e: ReturnType<typeof createEngine>) => void, seconds = 1.5) {
      const ctx = new OfflineAudioContext(1, 44100 * seconds, 44100), e = createEngine(ctx);
      start(e);
      const x = (await ctx.startRendering()).getChannelData(0);
      let sum = 0, peak = 0;
      for (const v of x) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
      out[name] = { rms: Math.sqrt(sum / x.length), peak };
    }
    const all = POLES.flatMap((p) => ATTRIBUTES[p].flatMap((voice, l) => (voice ? [{ key: `${p} ${l + 1}`, voice }] : [])));
    for (const s of all) await hear(s.key, (e) => e.sustain([s]), 4);
    for (const [name, voice] of Object.entries(SHOTS)) await hear(`shot ${name}`, (e) => e.shot(voice));
    for (const [name, voice] of Object.entries({ air: BACKGROUND.air, bell: BACKGROUND.bell, clank: BACKGROUND.clank, chord: BACKGROUND.chords[0] })) await hear(`fundo ${name}`, (e) => void e.behind('far', voice, 'music'), 4);
    await hear('gesto no limite', (e) => e.sustain(gestureSound({ kind: 'cut', speed: 3 }, 100)));
    await hear('tudo junto', (e) => { e.sustain(all.filter((s) => s.key.endsWith('3')).slice(5, 8)); e.shot(SHOTS.fused); e.shot(SHOTS.error); e.behind('air', BACKGROUND.air, 'ambience'); e.behind('chord', BACKGROUND.chords[0], 'music'); });
    await hear('mudo', (e) => { e.volume('effects', 0); e.sustain([all[0]]); }, 3);
    return out;
  });
  const { mudo, ...rest } = heard;
  expect(Object.keys(rest).length).toBeGreaterThan(70);
  for (const [name, { rms, peak }] of Object.entries(rest)) { expect(rms, name).toBeGreaterThan(0.002); expect(peak, name).toBeLessThanOrEqual(1); }
  expect(mudo.rms).toBeLessThan(0.001);
  for (const pole of new Set(Object.keys(rest).filter((k) => / \d$/.test(k)).map((k) => k.slice(0, -2)))) expect(rest[`${pole} 3`].rms, pole).toBeGreaterThan(rest[`${pole} 2`].rms);
});

test('a página toca no primeiro toque, um laço de cada vez, e o teste às cegas vai para o resumo', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.getByRole('button', { name: 'Alto', exact: true }).first().click();
  await expect.poll(() => page.evaluate(() => window.sons.state()?.held)).toEqual(['temp+ 2']);
  await page.getByRole('button', { name: 'Válvula', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.sons.state()?.held)).toEqual(['whistle']);
  await page.getByRole('button', { name: 'Válvula', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.sons.state()?.held)).toEqual([]);
  await page.getByRole('button', { name: 'Não gostei: música' }).click();
  await page.getByRole('button', { name: 'Tocar um' }).click();
  await page.getByRole('button', { name: 'Responder' }).click();
  await expect(page.locator('textarea')).toHaveValue(/1 tentativas[\s\S]*Não gostei: música/);
  expect(errors).toEqual([]);
});
