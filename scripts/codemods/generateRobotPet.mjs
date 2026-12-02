import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Rebuild the vector pet without changing the renderer's state or tracking contract.
const root = new URL('../../public/pet-states/', import.meta.url);
const definitions = readFileSync(
  new URL('../../packages/desktop/src/process/pet/petTypes.ts', import.meta.url),
  'utf8'
);
const states = [...definitions.match(/PET_STATES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
const poses = {
  idle: ['float', 'smile'],
  thinking: ['ponder', 'look'],
  working: ['work', 'focus'],
  done: ['celebrate', 'smile'],
  happy: ['celebrate', 'smile'],
  error: ['shake', 'error'],
  dragging: ['swing', 'surprised'],
  attention: ['float', 'smile'],
  'poke-left': ['lean-left', 'wink'],
  'poke-right': ['lean-right', 'wink'],
  notification: ['float', 'smile'],
  'random-look': ['ponder', 'look'],
  'random-read': ['float', 'focus'],
  yawning: ['sleepy', 'yawn'],
  dozing: ['sleepy', 'closed'],
  sleeping: ['rest', 'closed'],
  waking: ['stretch', 'smile'],
  sweeping: ['work', 'focus'],
  juggling: ['float', 'smile'],
  building: ['work', 'focus'],
  carrying: ['float', 'smile'],
};
const stroke = (d, color = '#28E7F0', width = '.7', extra = '') =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

function face(expression) {
  let eyes;
  if (expression === 'smile') eyes = stroke('M6.5 11 Q8 8.4 9.5 11 M12.5 11 Q14 8.4 15.5 11', '#28E7F0', '.9');
  else if (expression === 'closed') eyes = stroke('M6.5 11.2 Q8 12.1 9.5 11.2 M12.5 11.2 Q14 12.1 15.5 11.2');
  else if (expression === 'error')
    eyes = stroke('M6.9 9.8 L9 11.9 M9 9.8 L6.9 11.9 M13 9.8 L15.1 11.9 M15.1 9.8 L13 11.9', '#FF8992', '.75');
  else if (expression === 'wink') eyes = stroke('M6.7 10.8 L9 10.8 M13 11 Q14 9 15.3 11', '#28E7F0', '.9');
  else
    eyes =
      '<ellipse cx="8" cy="10.9" rx=".8" ry="1.15" fill="#28E7F0"/><ellipse cx="14" cy="10.9" rx=".8" ry="1.15" fill="#28E7F0"/>';
  const mouth = ['surprised', 'yawn'].includes(expression)
    ? `<ellipse cx="11" cy="13.5" rx="${expression === 'yawn' ? '1.25' : '.7'}" ry="1" stroke="#28E7F0" stroke-width=".55"/>`
    : expression === 'error'
      ? stroke('M9.5 14 Q11 12.6 12.5 14', '#FF8992', '.6')
      : expression === 'closed'
        ? stroke('M10.1 13.6 L11.9 13.6', '#28E7F0', '.5')
        : stroke('M9.5 13.3 Q11 15 12.5 13.3', '#28E7F0', '.65');
  return `<g class="robot-eyes"><g class="idle-pupil">${eyes}</g></g>${mouth}`;
}

function prop(state) {
  if (state === 'working')
    return (
      '<g><path d="M5.7 19.2 H16.3 L15.6 23 H6.4 Z" fill="#0B3154" stroke="#9CBFE7" stroke-width=".3"/><path d="M5.1 23 H16.9 L17.6 23.8 H4.4 Z" fill="#2185FF"/>' +
      stroke('M10 21 L10.6 21.6 L12 20.4', '#28E7F0', '.35') +
      '</g>'
    );
  if (state === 'random-read')
    return (
      '<path d="M5.4 19 Q8 18.2 11 19.5 Q14 18.2 16.6 19 V23 Q13.5 22 11 23.4 Q8.5 22 5.4 23 Z" fill="#F1F7FF" stroke="#2185FF" stroke-width=".4"/>' +
      stroke('M11 19.6 V23.1 M6.6 20.3 L9.6 20.9 M12.4 20.9 L15.3 20.3', '#8CACD4', '.25')
    );
  if (state === 'carrying')
    return (
      '<rect x="7" y="19" width="8" height="4.8" rx=".6" fill="#2185FF"/>' +
      stroke('M11 19 V23.8 M7 20.5 H15', '#28E7F0', '.5')
    );
  if (state === 'sweeping')
    return `<g class="robot-tool">${stroke('M16 17.8 L20 24', '#2185FF', '.55')}<path d="M18.2 22.9 L20.2 21.7 L22.2 24.9 L18.9 26 Z" fill="#28E7F0"/>${stroke('M19.4 23.5 L20.4 25 M20.2 23 L21.3 24.6', '#2185FF', '.2')}</g>`;
  if (state === 'building')
    return '<g stroke="#2185FF" stroke-width=".25"><rect x="16.5" y="22.5" width="3" height="3" rx=".4" fill="#CFDFFF"/><rect x="19.7" y="22.5" width="3" height="3" rx=".4" fill="#28E7F0"/><rect x="18.1" y="19.3" width="3" height="3" rx=".4" fill="#2185FF"/></g>';
  if (state === 'juggling')
    return '<circle class="ball ball-a" cx="1" cy="5" r="1.1" fill="#2185FF"/><circle class="ball ball-b" cx="11" cy="1" r="1.1" fill="#28E7F0"/><circle class="ball ball-c" cx="21" cy="5" r="1.1" fill="#97B8F2"/>';
  if (state === 'done')
    return `<g class="robot-status"><circle cx="20" cy="3" r="2.1" fill="#2185FF"/>${stroke('M18.9 3 L19.7 3.7 L21.1 2.2', '#FFFFFF', '.4')}</g>`;
  if (state === 'notification')
    return `<g class="robot-status"><rect x="18" y="1.5" width="4.5" height="3.3" rx=".6" fill="#2185FF"/>${stroke('M18.5 2 L20.25 3.3 L22 2', '#FFFFFF', '.3')}</g>`;
  if (['sleeping', 'dozing'].includes(state))
    return `<g class="robot-status" opacity=".7">${stroke('M18 3 H20 L18 5 H20 M21 0 H23 L21 2 H23', '#2185FF', '.35')}</g>`;
  return '';
}

function render(state) {
  const pose = poses[state];
  if (!pose) throw new Error(`Missing robot pose: ${state}`);
  const [motion, expression] = pose;
  const wave = ['attention', 'happy', 'waking', 'done'].includes(state);
  return `<svg viewBox="-18 -18 58 58" width="500" height="500" fill="none" xmlns="http://www.w3.org/2000/svg">
  <title>Cony</title>
  <defs>
    <linearGradient id="shell" x1="5" y1="5" x2="18" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#F7FAFF"/><stop offset="1" stop-color="#C4D8F7"/></linearGradient>
    <linearGradient id="blue" x1="0" y1="5" x2="20" y2="20" gradientUnits="userSpaceOnUse"><stop stop-color="#39BDFF"/><stop offset="1" stop-color="#0879F5"/></linearGradient>
    <linearGradient id="screen" x1="7" y1="7" x2="16" y2="16" gradientUnits="userSpaceOnUse"><stop stop-color="#103D64"/><stop offset="1" stop-color="#071E38"/></linearGradient>
    <style>
      .robot-motion{transform-origin:11px 15px;animation:${motion} ${['work', 'shake'].includes(motion) ? '.65' : '3.2'}s ease-in-out infinite}
      .robot-eyes{transform-origin:11px 11px;animation:blink 5.2s ease-in-out infinite}
      .robot-shadow{transform-origin:11px 26px;animation:shadow 3.2s ease-in-out infinite}
      .robot-right{transform-origin:16px 17px;${wave ? 'animation:wave 1.5s ease-in-out infinite;' : ''}}
      .robot-tool{transform-origin:16px 18px;animation:tool 1.2s ease-in-out infinite}
      .robot-status{animation:signal 2.4s ease-in-out infinite}
      .ball{animation:juggle 1.8s ease-in-out infinite}.ball-b{animation-delay:-.6s}.ball-c{animation-delay:-1.2s}
      @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-.7px)}}
      @keyframes ponder{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg) translateY(-.4px)}}
      @keyframes work{0%,100%{transform:translateY(0)}50%{transform:translateY(.35px)}}
      @keyframes celebrate{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-1.3px) rotate(3deg)}}
      @keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-.55px)}75%{transform:translateX(.55px)}}
      @keyframes swing{0%,100%{transform:rotate(-7deg) translateY(-.8px)}50%{transform:rotate(7deg) translateY(-.3px)}}
      @keyframes lean-left{0%,100%{transform:rotate(0)}50%{transform:rotate(-9deg)}}
      @keyframes lean-right{0%,100%{transform:rotate(0)}50%{transform:rotate(9deg)}}
      @keyframes sleepy{0%,100%{transform:rotate(4deg)}50%{transform:rotate(7deg) translateY(.6px)}}
      @keyframes rest{0%,100%{transform:translateY(.7px)}50%{transform:translateY(1px) scaleY(.98)}}
      @keyframes stretch{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.045) translateY(-.5px)}}
      @keyframes blink{0%,43%,47%,100%{transform:scaleY(1)}45%{transform:scaleY(.08)}}
      @keyframes shadow{0%,100%{opacity:.2;transform:scaleX(1)}50%{opacity:.12;transform:scaleX(.9)}}
      @keyframes wave{0%,100%{transform:rotate(-18deg)}50%{transform:rotate(-48deg)}}
      @keyframes tool{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
      @keyframes signal{0%,100%{opacity:.65}50%{opacity:1}}
      @keyframes juggle{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
      @media(prefers-reduced-motion:reduce){*{animation:none!important}}
    </style>
  </defs>
  <ellipse class="robot-shadow" cx="11" cy="26" rx="6.4" ry=".65" fill="#7DA8DD"/>
  <g class="idle-track"><g class="robot-motion">
    <path d="M7.5 20.8 V24.7 H10 M14.5 20.8 V24.7 H12" stroke="#2185FF" stroke-width=".85" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M7 17.5 Q3.8 18.3 4.7 21.6" stroke="#C5DAF6" stroke-width="1.8" stroke-linecap="round"/>
    <g class="robot-right"><path d="M15 17.5 Q18.5 18.2 18 21" stroke="#C5DAF6" stroke-width="1.8" stroke-linecap="round"/></g>
    <rect x="6.7" y="15.5" width="8.6" height="8.2" rx="3.5" fill="url(#shell)" stroke="#B6CFEF" stroke-width=".2"/>
    <path d="M11 18 L12.1 19 L11.7 20.7 H10.3 L9.9 19 Z" fill="#F7FAFF" stroke="#2185FF" stroke-width=".3"/>
    <path d="M3.4 6.2 L2.5 2 M18.6 6.2 L19.5 2" stroke="#1686FA" stroke-width=".7"/>
    <circle cx="2.4" cy="1.8" r="1.05" fill="#28E7F0"/><circle cx="19.6" cy="1.8" r="1.05" fill="#28E7F0"/>
    <rect x=".1" y="9" width="2.6" height="7" rx="1.3" fill="url(#blue)"/><rect x="19.3" y="9" width="2.6" height="7" rx="1.3" fill="url(#blue)"/>
    <path d="M1.4 10.7 V14.4 M20.6 10.7 V14.4" stroke="#40F1F5" stroke-width=".85" stroke-linecap="round"/>
    <rect x="1.9" y="4.8" width="18.2" height="13.5" rx="6.5" fill="url(#shell)" stroke="#B9D0EF" stroke-width=".25"/>
    <path d="M6.7 5.1 Q11 3.6 15.3 5.1 L13.6 7 H8.4 Z" fill="url(#blue)"/>
    <path d="M9.5 5.8 H12.5" stroke="#40F1F5" stroke-width=".55" stroke-linecap="round"/>
    <rect x="3.5" y="7.9" width="15" height="8.8" rx="4.3" fill="url(#screen)" stroke="#9FBFE8" stroke-width=".3"/>
    ${face(expression)}
    ${prop(state)}
  </g></g>
</svg>
`;
}

const check = process.argv.includes('--check');
for (const state of states) {
  const target = new URL(`${state}.svg`, root);
  const svg = render(state);
  if (check) {
    if (readFileSync(target, 'utf8') !== svg) throw new Error(`Regenerate ${fileURLToPath(target)}`);
  } else writeFileSync(target, svg);
}
console.log(`${check ? 'Verified' : 'Generated'} ${states.length} robot pet states.`);
