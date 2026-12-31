// Os ícones da barra, em 12×12. Cada letra é uma cor da paleta mestra; ponto é vazio.
import type { MasterColor } from '../canvas/palette.ts';

const INK: Record<string, MasterColor> = { s: '#aebfce', d: '#4a5d73', w: '#eef5fa', r: '#c6322f', o: '#ff6a3a', y: '#ffc93d', b: '#4cc3f0', n: '#7a3b24', t: '#2577b5', g: '#6fa84a' };
const ART = {
  thermo: '.....ww.....|....w..w....|....w..w....|....wr.w....|....wr.w....|....wr.w....|....wr.w....|...w.rr.w...|...wrrrrw...|...wrrrrw...|...w.rr.w...|....wwww....',
  geiger: '............|.ssssssssss.|.swwwwwwwws.|.sww...rwws.|.sw...r..ws.|.swwwrwwwws.|.ssssssssss.|.sdddyyddds.|.sdddyyddds.|.ssssssssss.|............|............',
  stetho: '.s......s...|.s......s...|.s......s...|.s......s...|..s....s....|...ssss.....|.....s......|.....s..bb..|.....s.bwwb.|.....s.bwwb.|......ssbb..|............',
  lens: '...ssss.....|..s.bb.s....|.s.bw...s...|.s.b....s...|.s......s...|.s......s...|..s....s....|...ssssn....|.......nn...|........nn..|.........nn.|..........n.',
  scale: '.....yy.....|.....yy.....|.yyyyyyyyyy.|.y...yy...y.|y.y..yy..y.y|y.y..yy..y.y|yyy..yy..yyy|.....yy.....|.....yy.....|....yyyy....|..yyyyyyyy..|............',
  wrench: '........ss..|.......ss...|.......s..s.|.......ssss.|......ssss..|.....sss....|....sss.....|...sss......|..sss.......|.sss........|.ss.........|............',
  polish: '............|..nnnnnnnn..|..nnnnnnnn..|...ssssss...|..ssssssss..|..yyyyyyyy..|..y.y.y.y...|..y.y.y.y...|............|.w....w.....|...w.....w..|............',
  cutter: '.ss.........|.sss........|..sss.......|...sss......|....ddd.....|.....dddo...|......doyo..|.......oywo.|........oyo.|.........o..|............|............',
  pliers: '..s......s..|..ss....ss..|...ss..ss...|...ss..ss...|....ssss....|.....ss.....|....rrrr....|...rr..rr...|..rr....rr..|..rr....rr..|..r......r..|............',
  torch: '..o.........|.oyo........|.oywo.......|..oyd.......|...ddd......|....ddd.....|.....sss....|......sss...|......ssss..|.......sss..|........s...|............',
  patch: '...tttttt...|..tttttttt..|.ttt....ttt.|.tt.dddd.tt.|.tt.d..d.tt.|.tt.dddd.tt.|.ttt....ttt.|..tttttttt..|...ttttttttt|.........ttt|............|............',
  hex: '...ssssss...|..ssssssss..|.sss....sss.|.ss..dd..ss.|ss..dddd..ss|ss..dddd..ss|ss..dddd..ss|.ss..dd..ss.|.sss....sss.|..ssssssss..|...ssssss...|............',
  cross: '....ssss....|..ssssssss..|.ssssddssss.|.ssssddssss.|sssssddsssss|ssdddddddsss|ssdddddddsss|sssssddsssss|.ssssddssss.|.ssssddssss.|..ssssssss..|....ssss....',
  tri: '....wwww....|...wwwwww...|...wwbbww...|...wwbbww...|....wwww....|..wwwwwwww..|.wwwwwwwwww.|wwbbwwwwbbww|wwbbwwwwbbww|.wwww..wwww.|..ww....ww..|............',
  inspect: '...ssss.....|..s....s....|.s..yy..s...|.s.yyyy.s...|.s.yyyy.s...|.s..yy..s...|..s....s....|...ssssn....|.......nn...|........nn..|.........nn.|..........n.',
  power: '......yyyy..|.....yyyy...|....yyyy....|...yyyy.....|..yyyyyyy...|..yyyyyyy...|.....yyy....|....yyy.....|...yyy......|...yy.......|..yy........|..y.........',
} as const;
export type IconName = keyof typeof ART;

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
    {ART[name].split('|').flatMap((row, y) => [...row].map((c, x) => INK[c] && <rect key={`${x} ${y}`} x={x} y={y} width={1} height={1} fill={INK[c]} />))}
  </svg>
);
