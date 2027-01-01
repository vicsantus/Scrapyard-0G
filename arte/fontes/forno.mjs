// O fogo da fornalha, para o bake.mjs da skill pixels-for-ai. Três bocas de lenha, chama larga e baixa. Uso: arte/prompts.md.
export default ({ fire }) => ({
  ...fire, buoyancy: 150, temperatureDecay: 1.5, densityDecay: 0.8, vorticity: 8,
  look: { ...fire.look, fps: 10, ramp: ['#c6322f', '#ff6a3a', '#ffc93d', '#fff0b0'], soot: ['#6e1a2a'], outline: null },
  emit(f, n, loop) {
    const turn = (period) => Math.sin((n * 2 * Math.PI) / (loop ? loop / Math.max(1, Math.round(loop / period)) : period));
    for (const [x, period, size] of [[0.27, 30, 0.1], [0.5, 20, 0.15], [0.73, 26, 0.1]]) f.splat(f.width * (x + 0.04 * turn(period)), f.height * 0.9, f.width * size, { density: 1, temperature: 1, u: 14 * turn(period), v: -26 });
  },
});
