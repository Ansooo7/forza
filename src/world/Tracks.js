const S = [[0,-150],[0,0],[0,130],[0,260]];
export const TRACKS = {
  alpine: { name: 'Alpine Pass', time: 0, weather: 0, ground: 0x4a5a34, hills: 75, trees: 0.35, peaks: 0x59626e,
    path: [...S,[120,450],[400,500],[600,300],[540,0],[620,-300],[350,-480],[80,-380]] },
  coast: { name: 'Sunset Coast', time: 1, weather: 0, ground: 0x7a6a38, hills: 45, trees: 0.6, peaks: 0x6b5346, sea: true,
    path: [...S,[60,520],[260,700],[380,420],[250,180],[420,-80],[300,-400],[80,-380]] },
  city: { name: 'Neon Circuit', time: 2, weather: 1, ground: 0x24272c, hills: 0, trees: 2, peaks: 0x141a28, city: true,
    path: [...S,[60,380],[250,390],[300,250],[180,120],[350,-20],[340,-250],[100,-300]] },
  desert: { name: 'Red Desert', time: 0, weather: 0, ground: 0xb8864f, hills: 55, trees: 0.88, peaks: 0x8a4f36,
    path: [...S,[200,520],[700,450],[800,100],[650,-350],[250,-500],[40,-350]] }
};
const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('track');
export const trackId = TRACKS[q] ? q : 'alpine';
export const track = TRACKS[trackId];
