/** Hand-drawn SVG icons. Kept inline so the game ships with no image assets. */

const ICONS: Record<string, string> = {
  fries: `<path d="M20 26h24l-3 30a4 4 0 0 1-4 3H27a4 4 0 0 1-4-3z" fill="#e8503f"/><path d="M23 30h18l-2 26H25z" fill="#ff6b57"/><rect x="24" y="10" width="6" height="22" rx="3" fill="#ffd166" transform="rotate(-8 27 21)"/><rect x="31" y="7" width="6" height="25" rx="3" fill="#ffc94d"/><rect x="38" y="11" width="6" height="21" rx="3" fill="#ffd166" transform="rotate(7 41 21)"/><rect x="18" y="24" width="28" height="5" rx="2.5" fill="#fff0d8"/>`,
  hotdog: `<rect x="10" y="30" width="44" height="12" rx="6" fill="#e8b071"/><rect x="14" y="26" width="36" height="8" rx="4" fill="#b8573c"/><path d="M20 27c3-5 9-5 12 0s9 5 12 0" stroke="#ffcf3f" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  burger: `<path d="M12 26c0-8 9-13 20-13s20 5 20 13z" fill="#f0b86b"/><circle cx="24" cy="18" r="1.6" fill="#fff3d6"/><circle cx="34" cy="15" r="1.6" fill="#fff3d6"/><circle cx="42" cy="19" r="1.6" fill="#fff3d6"/><rect x="10" y="27" width="44" height="6" rx="3" fill="#7fc25b"/><rect x="11" y="32" width="42" height="7" rx="3" fill="#7a4a2b"/><rect x="12" y="38" width="40" height="4" rx="2" fill="#ffc94d"/><path d="M12 42h40c0 7-9 10-20 10s-20-3-20-10z" fill="#e8b071"/>`,
  sandwich: `<path d="M12 24h40l-4 26H16z" fill="#f0c98a"/><path d="M12 24h40l-2 8H14z" fill="#e8b071"/><path d="M16 34h32l-1 7H17z" fill="#7fc25b"/><path d="M18 41h28l-1 5H19z" fill="#ff6b57"/><path d="M14 30h36l-1 4H15z" fill="#ffc94d"/>`,
  lemonade: `<path d="M22 16h20l-3 38H25z" fill="#fff4f8"/><path d="M23 24h18l-2 28H25z" fill="#ff8fb0"/><circle cx="32" cy="34" r="4" fill="#fff0b8"/><rect x="38" y="6" width="4" height="22" rx="2" fill="#6ec6ff" transform="rotate(12 40 17)"/><circle cx="24" cy="44" r="2.4" fill="#fff4f8"/><circle cx="34" cy="47" r="2" fill="#fff4f8"/>`,
  rings: `<circle cx="22" cy="28" r="12" fill="none" stroke="#d99b4f" stroke-width="8"/><circle cx="40" cy="40" r="10" fill="none" stroke="#e8ae62" stroke-width="7"/><circle cx="42" cy="20" r="6" fill="none" stroke="#d99b4f" stroke-width="5"/>`,
  waffle: `<rect x="12" y="14" width="40" height="36" rx="6" fill="#e0a552"/><g stroke="#c98c40" stroke-width="3" stroke-linecap="round"><path d="M22 16v32M32 16v32M42 16v32M14 24h36M14 34h36M14 44h36"/></g><circle cx="30" cy="20" r="4" fill="#fff6ef"/><circle cx="36" cy="19" r="3.4" fill="#ffd9e6"/>`,
  burrito: `<path d="M18 16c10-4 22-4 30 2s6 20-2 28-22 8-30 2z" fill="#f3dfae"/><path d="M24 22c6-2 14-1 18 3" stroke="#e0b878" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M20 30h22" stroke="#7fc25b" stroke-width="5" stroke-linecap="round"/><path d="M20 38h20" stroke="#9c5b3c" stroke-width="4" stroke-linecap="round"/><path d="M22 44h14" stroke="#e0523c" stroke-width="3" stroke-linecap="round"/>`,
  fish: `<path d="M12 32c8-12 26-14 34-2-8 12-26 14-34 2z" fill="#e0a95f"/><path d="M46 30l8-8v20z" fill="#e0a95f"/><circle cx="24" cy="30" r="2.6" fill="#3a2b45"/><path d="M30 36c4 2 8 2 12 0" stroke="#c98c40" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  sundae: `<path d="M22 26h20l-4 26H26z" fill="#fff4f8"/><circle cx="26" cy="24" r="8" fill="#fff6ef"/><circle cx="36" cy="22" r="9" fill="#ffe9f0"/><circle cx="32" cy="16" r="7" fill="#fff6ef"/><circle cx="28" cy="18" r="1.6" fill="#e85c7a"/><circle cx="36" cy="14" r="1.6" fill="#6ec6ff"/><circle cx="34" cy="24" r="1.6" fill="#ffd166"/><path d="M36 6l6 6" stroke="#c98c40" stroke-width="3" stroke-linecap="round"/>`,
  deluxe: `<path d="M8 22c0-6 10-9 24-9s24 3 24 9z" fill="#f0b86b"/><rect x="6" y="23" width="52" height="5" rx="2.5" fill="#7fc25b"/><rect x="8" y="28" width="48" height="6" rx="3" fill="#7a4a2b"/><rect x="9" y="34" width="46" height="4" rx="2" fill="#ffc94d"/><rect x="10" y="38" width="44" height="4" rx="2" fill="#b4553f"/><path d="M10 42h44c0 6-10 9-22 9s-22-3-22-9z" fill="#e8b071"/><path d="M8 20l4-8 4 8zM52 20l4-8 4 8z" fill="#ffd166"/>`,

  bun: `<path d="M10 36c0-10 10-16 22-16s22 6 22 16z" fill="#e8b071"/><rect x="10" y="37" width="44" height="8" rx="4" fill="#d99b5a"/><circle cx="26" cy="28" r="1.6" fill="#fff3d6"/><circle cx="38" cy="26" r="1.6" fill="#fff3d6"/>`,
  patty: `<ellipse cx="32" cy="32" rx="22" ry="11" fill="#7a4a2b"/><ellipse cx="32" cy="29" rx="19" ry="8" fill="#8a5632"/>`,
  cheese: `<path d="M10 40l24-22 22 22z" fill="#ffc94d"/><circle cx="26" cy="36" r="2.6" fill="#e8ae2e"/><circle cx="38" cy="32" r="2" fill="#e8ae2e"/><circle cx="33" cy="39" r="1.6" fill="#e8ae2e"/>`,
  lettuce: `<circle cx="32" cy="32" r="18" fill="#7fc25b"/><path d="M32 14c6 4 6 10 0 14s-6 10 0 14" stroke="#5fae46" stroke-width="3" fill="none"/><path d="M14 32c6-4 10 0 12 6" stroke="#5fae46" stroke-width="3" fill="none"/>`,
  tomato: `<circle cx="32" cy="34" r="17" fill="#e8503f"/><circle cx="32" cy="34" r="11" fill="#ff6b57"/><path d="M32 17l-5-6M32 17l5-6M32 17v-7" stroke="#6ec6a0" stroke-width="3" stroke-linecap="round"/>`,
  sauce: `<path d="M22 20h20l-2 32H24z" fill="#ff9e57"/><rect x="20" y="14" width="24" height="7" rx="3" fill="#e0523c"/><path d="M28 30c2 4 6 4 8 0" stroke="#fff3d6" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  onion: `<circle cx="32" cy="32" r="17" fill="none" stroke="#f4e3f7" stroke-width="7"/><circle cx="32" cy="32" r="7" fill="none" stroke="#e8d0ee" stroke-width="4"/>`,
  pickle: `<rect x="16" y="24" width="10" height="20" rx="5" fill="#7ea83f"/><rect x="28" y="20" width="10" height="24" rx="5" fill="#8fc04b"/><rect x="40" y="26" width="10" height="18" rx="5" fill="#7ea83f"/>`,
  bacon: `<path d="M12 22c10-6 14 6 24 0s14 6 20 0v10c-6 6-10-6-20 0s-14-6-24 0z" fill="#b4553f"/><path d="M12 38c10-6 14 6 24 0s14 6 20 0v8c-6 6-10-6-20 0s-14-6-24 0z" fill="#c96a52"/>`,
  mustard: `<rect x="18" y="20" width="16" height="26" rx="5" fill="#ffcf3f"/><rect x="22" y="12" width="8" height="9" rx="3" fill="#e0ac3c"/><path d="M34 30c6-4 10 2 16-2" stroke="#ffcf3f" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  ketchup: `<rect x="18" y="20" width="16" height="26" rx="5" fill="#e23b3b"/><rect x="22" y="12" width="8" height="9" rx="3" fill="#b52b2b"/><path d="M34 30c6-4 10 2 16-2" stroke="#e23b3b" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  icecream: `<circle cx="32" cy="26" r="14" fill="#fff6ef"/><circle cx="26" cy="22" r="5" fill="#fffaf5"/><path d="M20 36h24l-12 18z" fill="#e0a552"/>`,
  sprinkles: `<circle cx="32" cy="32" r="16" fill="#fff6ef"/><rect x="24" y="22" width="9" height="3.4" rx="1.7" fill="#ff6f91" transform="rotate(25 28 24)"/><rect x="34" y="30" width="9" height="3.4" rx="1.7" fill="#6ec6ff" transform="rotate(-20 38 32)"/><rect x="26" y="36" width="9" height="3.4" rx="1.7" fill="#ffd166" transform="rotate(40 30 38)"/>`,
  waffleIng: `<rect x="14" y="18" width="36" height="30" rx="5" fill="#e0a552"/><g stroke="#c98c40" stroke-width="3"><path d="M24 19v28M34 19v28M44 19v28M15 27h34M15 37h34"/></g>`,
  lemon: `<circle cx="32" cy="34" r="16" fill="#ffe066"/><path d="M32 18l-4-6M32 18l4-6" stroke="#6ec6a0" stroke-width="3" stroke-linecap="round"/><path d="M18 34h28" stroke="#ffd166" stroke-width="2"/>`,
  mint: `<path d="M32 46c-10-2-14-10-12-20 10 0 16 6 16 14 2-8 8-12 16-10 0 10-8 16-20 16z" fill="#6fce9c"/>`,
  strawberry: `<path d="M32 52c-10-6-16-14-16-22 0-6 6-8 16-8s16 2 16 8c0 8-6 16-16 22z" fill="#f0526b"/><path d="M32 22l-8-8 8 2 8-2z" fill="#6fce9c"/><circle cx="26" cy="32" r="1.4" fill="#ffe0e6"/><circle cx="36" cy="34" r="1.4" fill="#ffe0e6"/><circle cx="31" cy="40" r="1.4" fill="#ffe0e6"/>`,
  tortilla: `<ellipse cx="32" cy="32" rx="22" ry="16" fill="#f3dfae"/><ellipse cx="32" cy="30" rx="15" ry="10" fill="#f8ead0"/>`,
  beans: `<ellipse cx="26" cy="34" rx="8" ry="6" fill="#9c5b3c"/><ellipse cx="38" cy="38" rx="7" ry="5.5" fill="#8a4f33"/><ellipse cx="38" cy="26" rx="6" ry="5" fill="#a86a47"/>`,
  rice: `<ellipse cx="32" cy="38" rx="20" ry="12" fill="#f4efe2"/><ellipse cx="32" cy="34" rx="16" ry="8" fill="#fffaf0"/><rect x="24" y="28" width="6" height="3.4" rx="1.7" fill="#fff" transform="rotate(20 27 30)"/><rect x="34" y="30" width="6" height="3.4" rx="1.7" fill="#fff" transform="rotate(-15 37 32)"/>`,
  pepper: `<path d="M22 26c8-4 14 2 20 0" stroke="#e0523c" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M22 38c8-4 14 2 20 0" stroke="#7fc25b" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  batter: `<circle cx="32" cy="32" r="17" fill="none" stroke="#d99b4f" stroke-width="9"/><circle cx="22" cy="22" r="2.4" fill="#e8ae62"/><circle cx="42" cy="40" r="2" fill="#e8ae62"/>`,
  berry: `<circle cx="32" cy="34" r="14" fill="#d94f8a"/><circle cx="27" cy="30" r="3" fill="#ffd9e6"/><path d="M32 20l-5-6 5 2 5-2z" fill="#6fce9c"/>`,
  choco: `<rect x="18" y="20" width="28" height="26" rx="4" fill="#5a3a2b"/><path d="M18 30h28M18 38h28M32 20v26" stroke="#7a5240" stroke-width="2.4"/>`,
  banana: `<path d="M16 26c2 16 12 24 26 22-8-4-14-12-14-22z" fill="#ffe066"/><path d="M16 26l-4-4" stroke="#e0ac3c" stroke-width="4" stroke-linecap="round"/>`,
  sausage: `<rect x="10" y="27" width="44" height="12" rx="6" fill="#b8573c"/><path d="M18 30h28" stroke="#d97a5c" stroke-width="3" stroke-linecap="round"/>`,
  toast: `<path d="M14 24c0-6 5-9 18-9s18 3 18 9v22H14z" fill="#d9a35c"/><path d="M19 26c0-3 3-5 13-5s13 2 13 5v15H19z" fill="#f0d3a0"/>`,

  coin: `<circle cx="32" cy="32" r="20" fill="#ffd166"/><circle cx="32" cy="32" r="14" fill="#ffc93c"/><path d="M32 22v20M26 27h9a4 4 0 0 1 0 8h-6" stroke="#a8730a" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  clock: `<circle cx="32" cy="32" r="20" fill="#fff6e9"/><circle cx="32" cy="32" r="15" fill="#ffe6b8"/><path d="M32 22v11l7 5" stroke="#8a6100" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  heart: `<path d="M32 52c-14-9-22-17-22-26a10 10 0 0 1 19-4 10 10 0 0 1 19 4c0 9-8 17-22 26z" fill="#ff7a8a"/>`,
  star: `<path d="M32 8l7 16 18 2-13 12 3 18-15-9-15 9 3-18L7 26l18-2z" fill="#ffd166"/>`,
  starEmpty: `<path d="M32 8l7 16 18 2-13 12 3 18-15-9-15 9 3-18L7 26l18-2z" fill="rgba(58,43,69,0.16)"/>`,
  truck: `<path d="M8 22h30v20H8z" fill="#ffd9a0"/><path d="M38 28h12l6 8v6H38z" fill="#ffb86b"/><circle cx="18" cy="44" r="5" fill="#4a4048"/><circle cx="44" cy="44" r="5" fill="#4a4048"/><path d="M12 26h18v5H12z" fill="#fff6e9"/>`,
  map: `<path d="M10 18l14-6 16 6 14-6v34l-14 6-16-6-14 6z" fill="#d8f5e8"/><path d="M24 12v34M40 18v34" stroke="#6ec6a0" stroke-width="3"/>`,
  gear: `<circle cx="32" cy="32" r="9" fill="#7a6a83"/><path d="M32 8v8M32 48v8M8 32h8M48 32h8M15 15l6 6M43 43l6 6M49 15l-6 6M21 43l-6 6" stroke="#7a6a83" stroke-width="5" stroke-linecap="round"/>`,
  play: `<path d="M22 14l28 18-28 18z" fill="#fff6e9"/>`,
  pause: `<rect x="18" y="14" width="9" height="36" rx="3" fill="#fff6e9"/><rect x="37" y="14" width="9" height="36" rx="3" fill="#fff6e9"/>`,
  close: `<path d="M18 18l28 28M46 18L18 46" stroke="#fff6e9" stroke-width="6" stroke-linecap="round"/>`,
  check: `<path d="M14 34l12 12 24-26" stroke="#45a37c" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  people: `<circle cx="24" cy="24" r="8" fill="#6ec6ff"/><circle cx="42" cy="26" r="6.5" fill="#ffb86b"/><path d="M10 50c0-8 6-13 14-13s14 5 14 13z" fill="#6ec6ff"/><path d="M34 50c0-6 4-10 9-10s9 4 9 10z" fill="#ffb86b"/>`,
  fire: `<path d="M32 8c10 10 16 17 16 26a16 16 0 0 1-32 0c0-6 4-11 8-15 0 5 2 8 5 8 0-8 1-13 3-19z" fill="#ff7a59"/><path d="M32 26c5 5 7 8 7 12a7 7 0 0 1-14 0c0-4 3-7 7-12z" fill="#ffd166"/>`,
  crown: `<path d="M10 46l-4-24 12 8 14-16 14 16 12-8-4 24z" fill="#ffd166"/><rect x="10" y="46" width="44" height="7" rx="3" fill="#ffc93c"/>`,
  sparkle: `<path d="M32 8l5 16 16 5-16 5-5 16-5-16-16-5 16-5z" fill="#ffd166"/><circle cx="48" cy="14" r="4" fill="#fff6e9"/><circle cx="14" cy="48" r="3.4" fill="#fff6e9"/>`,
  spatula: `<path d="M24 8h16v22H24z" fill="#b0b8c0"/><rect x="29" y="28" width="6" height="28" rx="3" fill="#8a6a52"/><path d="M26 12h12M26 18h12" stroke="#8a939b" stroke-width="3"/>`,
  hat: `<path d="M18 42h28v10H18z" fill="#fff6e9"/><path d="M20 42c-6 0-10-5-10-10s5-10 11-9c2-6 8-9 14-7s9 8 8 14c5 2 7 7 5 12z" fill="#fffaf2"/>`,
  shield: `<path d="M32 8l20 7v16c0 12-8 20-20 25-12-5-20-13-20-25V15z" fill="#8fd9c0"/><path d="M22 32l8 8 14-16" stroke="#256d50" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  gem: `<path d="M32 8l18 12-18 36L14 20z" fill="#9fd8ff"/><path d="M14 20h36L32 56z" fill="#6ec6ff"/><path d="M32 8l8 12-8 36-8-36z" fill="#c9ecff"/>`,
  sun: `<circle cx="32" cy="32" r="13" fill="#ffd166"/><g stroke="#ffb703" stroke-width="4" stroke-linecap="round"><path d="M32 8v7M32 49v7M8 32h7M49 32h7M15 15l5 5M44 44l5 5M49 15l-5 5M20 44l-5 5"/></g>`,
  menu: `<rect x="12" y="12" width="40" height="40" rx="6" fill="#fff6e9"/><g stroke="#e0ac3c" stroke-width="4" stroke-linecap="round"><path d="M20 24h24M20 32h24M20 40h16"/></g>`,
  arrowRight: `<path d="M24 14l18 18-18 18" stroke="#3a2b45" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  trash: `<path d="M16 20h32l-3 32H19z" fill="#c9b6a0"/><rect x="12" y="14" width="40" height="7" rx="3" fill="#8a6a52"/><path d="M26 26v20M38 26v20" stroke="#fff6e9" stroke-width="3"/>`,
  speaker: `<path d="M12 26h8l12-10v32L20 38h-8z" fill="#fff6e9"/><path d="M38 22c5 5 5 15 0 20M44 16c8 8 8 24 0 32" stroke="#fff6e9" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  music: `<circle cx="22" cy="44" r="7" fill="#fff6e9"/><circle cx="44" cy="38" r="7" fill="#fff6e9"/><path d="M29 44V20l22-6v24" stroke="#fff6e9" stroke-width="4" fill="none"/>`,
  sparkles: `<path d="M22 12l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#ffd166"/><path d="M44 28l2.4 7 7 2.4-7 2.4-2.4 7-2.4-7-7-2.4 7-2.4z" fill="#ff9fb0"/>`,
  lock: `<rect x="16" y="28" width="32" height="26" rx="6" fill="#c9b6a0"/><path d="M23 28v-7a9 9 0 0 1 18 0v7" stroke="#8a6a52" stroke-width="5" fill="none"/>`,
  rush: `<path d="M10 46c0-8 5-13 12-13s12 5 12 13z" fill="#ff7a59"/><circle cx="22" cy="24" r="7" fill="#ffb86b"/><path d="M34 46c0-6 4-10 9-10s9 4 9 10z" fill="#ffd166"/><circle cx="43" cy="26" r="5.5" fill="#ffe0a0"/><path d="M52 16l4-4M54 24h5M50 10l1-5" stroke="#fff6e9" stroke-width="3" stroke-linecap="round"/>`,
  critic: `<path d="M20 40h24v12H20z" fill="#fff6e9"/><path d="M22 40c-6 0-10-5-10-10s5-10 11-9c2-6 8-9 14-7s9 8 8 14c5 2 7 7 5 12z" fill="#fffaf2"/><path d="M32 30l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" fill="#ffd166"/>`,
  rain: `<path d="M18 34a10 10 0 0 1 2-19 13 13 0 0 1 25 3 9 9 0 0 1-1 16z" fill="#bfe6ff"/><path d="M22 42l-3 8M32 42l-3 8M42 42l-3 8" stroke="#6ec6ff" stroke-width="4" stroke-linecap="round"/>`,
  festival: `<path d="M32 8l5 14 14 5-14 5-5 14-5-14-14-5 14-5z" fill="#ffd166"/><circle cx="12" cy="14" r="5" fill="#ff7a8a"/><circle cx="52" cy="16" r="4" fill="#6ec6ff"/><circle cx="14" cy="48" r="4" fill="#8fd06a"/><circle cx="50" cy="46" r="5" fill="#ffb86b"/>`,
  heatwave: `<circle cx="32" cy="26" r="12" fill="#ffd166"/><g stroke="#ff9f43" stroke-width="4" stroke-linecap="round"><path d="M32 6v6M32 40v6M12 26h6M46 26h6M18 12l4 4M42 36l4 4M46 12l-4 4M22 36l-4 4"/></g><path d="M18 52c4-4 8 4 12 0s8 4 14 0" stroke="#ff7a59" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  shortage: `<rect x="14" y="22" width="36" height="30" rx="5" fill="#d9c3a5"/><path d="M14 32h36" stroke="#b08e68" stroke-width="3"/><path d="M22 22v-6h20v6" stroke="#b08e68" stroke-width="4" fill="none"/><path d="M32 38l-4 4 4 4 4-4z" fill="#e0523c"/>`,
  kids: `<circle cx="22" cy="26" r="7" fill="#ffd166"/><circle cx="42" cy="24" r="6" fill="#9fd8ff"/><path d="M11 46c0-7 5-11 11-11s11 4 11 11z" fill="#ff9fb0"/><path d="M32 46c0-6 4-10 10-10s10 4 10 10z" fill="#6ec6ff"/>`,
  grill: `<rect x="10" y="24" width="44" height="10" rx="3" fill="#4a4048"/><rect x="12" y="26" width="40" height="5" rx="2" fill="#6b3a34"/><path d="M14 34v12M50 34v12" stroke="#8d8d94" stroke-width="4" stroke-linecap="round"/><path d="M24 20c0-4 4-4 4-8M34 20c0-4 4-4 4-8M44 20c0-4 4-4 4-8" stroke="#c9b6a0" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  fryer: `<rect x="14" y="20" width="36" height="32" rx="5" fill="#9aa3ad"/><rect x="18" y="26" width="28" height="14" rx="3" fill="#d9a441"/><path d="M22 16h20l-2 8H24z" fill="#6f7883"/><circle cx="26" cy="33" r="2.6" fill="#fff3c4"/><circle cx="36" cy="36" r="2" fill="#fff3c4"/>`,
  drink: `<rect x="20" y="12" width="24" height="12" rx="3" fill="#d9cbb8"/><path d="M26 24v10M38 24v10" stroke="#8d8d94" stroke-width="4"/><path d="M22 34h20l-2 20H24z" fill="#fff4f8"/><path d="M23 40h18l-1 13H24z" fill="#ff8fb0"/>`,
  prep: `<rect x="10" y="30" width="44" height="8" rx="3" fill="#c98c5a"/><ellipse cx="32" cy="28" rx="14" ry="5" fill="#fffaf0"/><path d="M26 24c4-3 8-3 12 0" stroke="#7fc25b" stroke-width="3" fill="none"/><path d="M22 42v8M42 42v8" stroke="#8a6a52" stroke-width="4" stroke-linecap="round"/>`,
  warmer: `<rect x="12" y="22" width="40" height="24" rx="4" fill="#c9b6a0"/><rect x="16" y="26" width="32" height="16" rx="2" fill="#ffe6b8"/><path d="M22 18c0-4 4-4 4-7M34 18c0-4 4-4 4-7M46 18c0-4 4-4 4-7" stroke="#ffb86b" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  patio: `<path d="M10 24h44l-22 12z" fill="#ff7a59"/><path d="M32 36v16" stroke="#8a6a52" stroke-width="4"/><path d="M20 52h24" stroke="#8a6a52" stroke-width="4" stroke-linecap="round"/><path d="M22 24l10-14 10 14" fill="none" stroke="#ffd166" stroke-width="3"/>`,
  sign: `<rect x="14" y="20" width="36" height="20" rx="4" fill="#3a2b45"/><rect x="18" y="24" width="28" height="12" rx="2" fill="#ffe6b8"/><path d="M32 40v12M24 54h16" stroke="#8a6a52" stroke-width="4" stroke-linecap="round"/>`,
};

export function icon(name: string, cls = ''): string {
  const body = ICONS[name] ?? ICONS.star;
  return `<svg class="${cls}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}

export const RECIPE_ICON: Record<string, string> = {
  fries: 'fries',
  hotdog: 'hotdog',
  burger: 'burger',
  sandwich: 'sandwich',
  lemonade: 'lemonade',
  rings: 'rings',
  waffle: 'waffle',
  burrito: 'burrito',
  fish: 'fish',
  sundae: 'sundae',
  deluxe: 'deluxe',
};

export function recipeIcon(recipeId: string): string {
  return icon(RECIPE_ICON[recipeId] ?? 'burger');
}

export function ingredientIcon(id: string): string {
  const map: Record<string, string> = {
    waffle: 'waffleIng',
    mint: 'mint',
    lemon: 'lemon',
  };
  return icon(map[id] ?? id);
}

/** A round little portrait for hub cards, drawn from an archetype palette. */
export function avatar(a: { species: string; palette: { fur: number; belly: number; ear?: number; accent?: number } }): string {
  const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  const fur = hex(a.palette.fur);
  const belly = hex(a.palette.belly);
  const ear = hex(a.palette.ear ?? a.palette.fur);
  const dark = '#3a2b45';
  const species = a.species.toLowerCase();
  const ears = species === 'rabbit'
    ? `<ellipse cx="17" cy="13" rx="6" ry="13" fill="${fur}"/><ellipse cx="47" cy="13" rx="6" ry="13" fill="${fur}"/>
       <ellipse cx="17" cy="14" rx="3" ry="8" fill="${ear}"/><ellipse cx="47" cy="14" rx="3" ry="8" fill="${ear}"/>`
    : species === 'bear' || species === 'panda'
      ? `<circle cx="16" cy="16" r="9" fill="${fur}"/><circle cx="48" cy="16" r="9" fill="${fur}"/>
         <circle cx="16" cy="16" r="4.5" fill="${ear}"/><circle cx="48" cy="16" r="4.5" fill="${ear}"/>`
      : species === 'fox'
        ? `<path d="M12 24 L16 6 L30 16 Z" fill="${fur}"/><path d="M52 24 L48 6 L34 16 Z" fill="${fur}"/>`
        : species === 'raccoon'
          ? `<circle cx="15" cy="17" r="8.5" fill="${fur}"/><circle cx="49" cy="17" r="8.5" fill="${fur}"/>
             <circle cx="15" cy="17" r="4" fill="${belly}"/><circle cx="49" cy="17" r="4" fill="${belly}"/>`
          : `<path d="M12 22 L15 7 L30 16 Z" fill="${fur}"/><path d="M52 22 L49 7 L34 16 Z" fill="${fur}"/>`;
  const mask = species === 'raccoon'
    ? `<path d="M14 30 Q32 22 50 30 Q50 38 32 38 Q14 38 14 30 Z" fill="${dark}" opacity=".72"/>`
    : '';
  return `<svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true">
    ${ears}
    <circle cx="32" cy="33" r="18" fill="${fur}"/>
    ${mask}
    <ellipse cx="32" cy="41" rx="9" ry="7" fill="${belly}"/>
    <circle cx="25.5" cy="31" r="2.6" fill="${dark}"/>
    <circle cx="38.5" cy="31" r="2.6" fill="${dark}"/>
    <ellipse cx="32" cy="37.5" rx="2.4" ry="1.8" fill="${dark}"/>
    <circle cx="20" cy="37" r="2.6" fill="${ear}" opacity=".55"/>
    <circle cx="44" cy="37" r="2.6" fill="${ear}" opacity=".55"/>
  </svg>`;
}
