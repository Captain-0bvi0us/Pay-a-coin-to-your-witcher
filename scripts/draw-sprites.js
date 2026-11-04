const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const palette = {
  K: '#1a120e',
  H: '#f7f4ec',
  D: '#c9c2b4',
  S: '#f3c7a2',
  N: '#e0a67c',
  Y: '#ffe56a',
  I: '#1a120e',
  C: '#d24a38',
  L: '#6d7b96',
  A: '#3c455c',
  G: '#f0c43a',
  V: '#7a5334',
  W: '#e7ebf2',
  T: '#8e97a6',
  B: '#8a5a32',
  P: '#2a3148',
  O: '#161412',
  R: '#c4a574',
  F: '#a98455',
  U: '#6e5434',
  M: '#d7dde8',
  Q: '#9aa3b5',
  Z: '#5c677c',
  J: '#2f9e78',
  X: '#b8ffe4',
};

function padRows(rows, width) {
  return rows.map((row, index) => {
    if (row.length > width) {
      throw new Error(`Row ${index} is ${row.length}, wider than ${width}: ${row}`);
    }

    return row.padEnd(width, '.');
  });
}

const high = padRows(
  [
    '......KKKKKKKK',
    '....KKHHHHHHHHKK',
    '...KHHHHHHHHHHHHK',
    '..KKHHHDHHHHHHHHK',
    '.KVVKHHSSSSSSHHHK',
    '.KVVKSSSYIKSSYIK',
    '.KKKKSSSSSSSSSSSK',
    '....KSSNSSSSSSSSK',
    '.....KKSSSSSSSSKK',
    '......KLLAAAAAAAK',
    '.....KLLLAAAAAAAK',
    '.....KLLGGAAAAAAK',
    '.....KLLLAAAAAAWWK',
    '.....KLLLAAAAAAWTK',
    '.....KKBBBAAAAAWTK',
    '......KBBGBBBBBKK',
    '......KPPPKKPPPPK',
    '......KPPPKKPPPPK',
    '......KOOKKKOOKKK',
    '......KKKKKKKKKKK',
  ],
  24,
);

const low = padRows(
  [
    '.....KKKKKKKK',
    '....KKHHHHHHHHKK',
    '...KHHHHHHHHHHHHK',
    '...KHHHDHHHHHHHHK',
    '...KKHHSSSSSSHHHK',
    '...KSSSYIKSSYIKSK',
    '...KSSSSSSSSSSSSK',
    '...KSSNSSSSSSSSSK',
    '....KKSSSSSSSSSKK',
    '.....KLLAAAAAAAK',
    '....KLLLAAAAAAAK',
    '..KKVLLGGAAAAAAK',
    '.KVVKLLLAAAAAAWWK',
    '.KKKKLLLAAAAAAWTK',
    '....KKBBAAAAAAWTK',
    '.....KBBGBBBBBKK',
    '.....KPPKKKPPPK',
    '.....KPPK.KPPPK',
    '.....KOOK.KOOKK',
    '.....KKKK.KKKKK',
  ],
  24,
);

const coin = padRows(
  [
    '.....KKKK',
    '...KKGGGGKK',
    '..KGMGGGGGMK',
    '.KGGGGGGGGGGK',
    '.KGGGUUUGGGGK',
    '.KGGUKKKUGGGK',
    '.KGGGUUUGGGGK',
    '.KGGGGGGGGGGK',
    '..KGGGGGGGGK',
    '...KKUUUUKK',
    '.....KKKK',
  ],
  16,
);

const sack = padRows(
  [
    '.....UKKKU',
    '......KGGK',
    '.....KKGGKK',
    '....KRRRRRRK',
    '...KRRFFRRRRK',
    '..KRFFFRRRRRRK',
    '..KRRRRRRRRRRK',
    '..KRRRRRRRRRRK',
    '...KRRRRRRRRK',
    '....KKKKKKKK',
  ],
  16,
);

const life = padRows(
  [
    '.....KKKK',
    '.....KXXK',
    '....KKXXKK',
    '...KJXXXXJJK',
    '..KJXXXXXXXJK',
    '..KJXXJXXXJJK',
    '..KJXXXXXXXJK',
    '...KJXXXXJJK',
    '....KKKKKK',
  ],
  16,
);

function hex(color) {
  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16),
    255,
  ];
}

function fromRows(rows) {
  const height = rows.length;
  const width = rows[0].length;

  rows.forEach((row, index) => {
    if (row.length !== width) {
      throw new Error(`Row ${index} is ${row.length}, expected ${width}`);
    }
  });

  const pixels = Buffer.alloc(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const key = rows[y][x];

      if (key === '.') {
        continue;
      }

      const color = palette[key];

      if (!color) {
        throw new Error(`Unknown color ${key}`);
      }

      const [r, g, b, a] = hex(color);
      const offset = (y * width + x) * 4;
      pixels[offset] = r;
      pixels[offset + 1] = g;
      pixels[offset + 2] = b;
      pixels[offset + 3] = a;
    }
  }

  return { width, height, pixels };
}

function blank(width, height, rgba) {
  const pixels = Buffer.alloc(width * height * 4);

  if (rgba) {
    for (let i = 0; i < width * height; i += 1) {
      pixels[i * 4] = rgba[0];
      pixels[i * 4 + 1] = rgba[1];
      pixels[i * 4 + 2] = rgba[2];
      pixels[i * 4 + 3] = rgba[3];
    }
  }

  return { width, height, pixels };
}

function put(image, x, y, rgba) {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) {
    return;
  }

  const offset = (y * image.width + x) * 4;
  image.pixels[offset] = rgba[0];
  image.pixels[offset + 1] = rgba[1];
  image.pixels[offset + 2] = rgba[2];
  image.pixels[offset + 3] = rgba[3];
}

function fillRect(image, x, y, width, height, rgba) {
  for (let py = y; py < y + height; py += 1) {
    for (let px = x; px < x + width; px += 1) {
      put(image, px, py, rgba);
    }
  }
}

function crc32(buffer) {
  let crc = 0xffffffff;

  for (let index = 0; index < buffer.length; index += 1) {
    crc ^= buffer[index];

    for (let bit = 0; bit < 8; bit += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])), 0);
  return Buffer.concat([length, name, data, crc]);
}

function encodePng(image) {
  const stride = image.width * 4 + 1;
  const raw = Buffer.alloc(stride * image.height);

  for (let y = 0; y < image.height; y += 1) {
    raw[y * stride] = 0;
    image.pixels.copy(raw, y * stride + 1, y * image.width * 4, (y + 1) * image.width * 4);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(image.width, 0);
  ihdr.writeUInt32BE(image.height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function paintBackground() {
  const width = 160;
  const height = 96;
  const image = blank(width, height);
  const sky = [
    [10, 18, 40],
    [18, 36, 66],
    [36, 64, 102],
    [78, 104, 132],
    [150, 132, 112],
    [214, 170, 122],
  ];
  const horizon = 58;

  for (let y = 0; y < horizon; y += 1) {
    const band = sky[Math.min(sky.length - 1, Math.floor((y / horizon) * sky.length))];
    fillRect(image, 0, y, width, 1, [band[0], band[1], band[2], 255]);
  }

  for (let index = 0; index < 16; index += 1) {
    put(image, (index * 29) % width, (index * 7) % 16, [236, 230, 210, 255]);
  }

  [
    [25, 9],
    [23, 10],
    [24, 10],
    [25, 10],
    [26, 10],
    [27, 10],
    [23, 11],
    [24, 11],
    [25, 11],
    [26, 11],
    [27, 11],
    [23, 12],
    [24, 12],
    [25, 12],
    [26, 12],
    [27, 12],
    [24, 13],
    [25, 13],
    [26, 13],
  ].forEach(([x, y]) => {
    put(image, x, y, [244, 236, 210, 255]);
  });

  const paintPeaks = (peaks, color, floorY) => {
    for (let x = 0; x < width; x += 1) {
      let top = floorY;

      peaks.forEach(([peakX, peakY]) => {
        const slope = peakY + Math.abs(x - peakX) * 0.55;
        top = Math.min(top, slope);
      });

      const start = Math.max(0, Math.floor(top));

      for (let y = start; y < floorY; y += 1) {
        put(image, x, y, color);
      }
    }
  };

  paintPeaks(
    [
      [18, 30],
      [48, 24],
      [78, 34],
      [112, 20],
      [142, 28],
    ],
    [24, 44, 74, 255],
    horizon,
  );
  paintPeaks(
    [
      [30, 40],
      [70, 36],
      [104, 42],
      [136, 34],
    ],
    [32, 58, 92, 255],
    horizon,
  );

  fillRect(image, 0, horizon, width, 2, [186, 154, 112, 255]);
  fillRect(image, 0, horizon + 2, width, 20, [16, 52, 82, 255]);

  for (let x = 0; x < width; x += 9) {
    fillRect(image, x, horizon + 6, 3, 1, [150, 196, 206, 255]);
    fillRect(image, x + 4, horizon + 12, 2, 1, [90, 140, 160, 255]);
  }

  fillRect(image, 0, 80, width, 16, [22, 26, 22, 255]);

  for (let x = 3; x < width; x += 6) {
    put(image, x, 80, [78, 110, 64, 255]);
    put(image, x, 79, [96, 128, 72, 255]);
  }

  fillRect(image, 124, 46, 12, 34, [62, 64, 74, 255]);
  fillRect(image, 120, 42, 20, 6, [36, 38, 46, 255]);
  fillRect(image, 126, 38, 8, 6, [36, 38, 46, 255]);
  fillRect(image, 128, 52, 2, 4, [240, 196, 58, 255]);
  fillRect(image, 132, 60, 2, 4, [240, 196, 58, 255]);
  fillRect(image, 127, 74, 6, 6, [28, 26, 24, 255]);

  return image;
}

function paintBezel() {
  const size = 48;
  const image = blank(size, size);
  const edge = [58, 52, 46, 255];
  const dark = [22, 18, 16, 255];
  const mid = [92, 82, 70, 255];
  const light = [164, 148, 120, 255];
  const rivet = [240, 196, 58, 255];
  const rivetDark = [168, 124, 42, 255];

  const inBorder = (x, y) => x < 16 || y < 16 || x >= 32 || y >= 32;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!inBorder(x, y)) {
        continue;
      }

      put(image, x, y, edge);

      const localX = x < 32 ? x : x - 32;
      const localY = y < 32 ? y : y - 32;
      const nearOuter = localX < 2 || localY < 2 || (x >= 16 && x < 32 && y < 2) || (y >= 16 && y < 32 && x < 2);
      const nearInner =
        (x >= 14 && x < 16 && y < 32) ||
        (x >= 32 && x < 34 && y < 48) ||
        (y >= 14 && y < 16 && x < 32) ||
        (y >= 32 && y < 34 && x < 48);

      if (nearOuter) {
        put(image, x, y, dark);
      }

      if (localX === 2 || localY === 2) {
        put(image, x, y, light);
      }

      if (nearInner) {
        put(image, x, y, dark);
      }
    }
  }

  const rivets = [
    [6, 6],
    [40, 6],
    [6, 40],
    [40, 40],
  ];

  rivets.forEach(([x, y]) => {
    fillRect(image, x, y, 3, 3, rivetDark);
    fillRect(image, x, y, 2, 2, rivet);
    put(image, x, y, mid);
  });

  return image;
}

function disc(image, cx, cy, radius, rgba) {
  const limit = radius * radius;

  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y += 1) {
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x += 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;

      if (dx * dx + dy * dy <= limit) {
        put(image, x, y, rgba);
      }
    }
  }
}

function outlineSprite(image, rgba) {
  const marks = [];
  const filled = (x, y) => {
    if (x < 0 || y < 0 || x >= image.width || y >= image.height) {
      return false;
    }

    return image.pixels[(y * image.width + x) * 4 + 3] > 0;
  };

  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      if (filled(x, y)) {
        continue;
      }

      if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
        marks.push([x, y]);
      }
    }
  }

  marks.forEach(([x, y]) => {
    put(image, x, y, rgba);
  });
}

const geraltColors = {
  K: '#1a120e',
  H: '#e6ebee',
  h: '#b9c3ca',
  d: '#8a949c',
  S: '#f7cfa6',
  s: '#dea27c',
  Y: '#f4c22b',
  E: '#1a120e',
  W: '#fff8d8',
  C: '#b0302c',
  A: '#1f2d4e',
  a: '#3a5182',
  n: '#121a30',
  R: '#737c82',
  r: '#525a60',
  L: '#a89a78',
  l: '#7a6c52',
  B: '#5a3416',
  b: '#8a5a2e',
  G: '#f0c43a',
  g: '#a8791e',
  M: '#d4dbe2',
  P: '#1b233c',
  p: '#2d3a60',
  O: '#141114',
  o: '#3a3238',
};

function gc(key) {
  return hex(geraltColors[key]);
}

function rle(line) {
  return line
    .split(' ')
    .map((token) => token.slice(-1).repeat(Number(token.slice(0, -1))))
    .join('');
}

const geraltHead = [
  '10. 12H',
  '7. 18H',
  '5. 7H 1h 7H 1h 5H',
  '4. 3H 1h 4H 1h 6H 1h 7H',
  '3. 3H 1h 5H 1h 6H 1h 6H 1h 1H',
  '3. 2H 1h 6H 1h 6H 1h 6H 1h 2H',
  '3. 8H 3S 2H 5S 5H 1h 3H',
  '3. 4H 1h 1H 5S 1H 4S 1S 2S 3H 1h 3H 1d',
  '3. 4H 1h 11S 1S 2S 2H 1h 3H 1d',
  '3. 4H 1h 1S 4d 2S 4d 1d 2S 2H 1h 3H 1d',
  '3. 4H 1h 1S 4K 2S 4K 1K 2S 2H 1h 3H 1d',
  '3. 4H 1h 1S 1W 1Y 1E 1Y 2S 1W 1Y 1E 1Y 1S 2S 2H 1h 3H 1d',
  '3. 4H 1h 1S 2Y 1E 1Y 2S 2Y 1E 1Y 1S 2S 2H 1h 3H 1d',
  '3. 4H 1h 1S 4s 2S 4s 1s 2S 2H 1h 3H 1d',
  '3. 4H 1h 6S 1s 4S 1S 2S 2H 1h 3H 1d',
  '3. 3H 1h 1H 5S 2s 7S 2H 1h 3H 1d',
  '4. 2H 1h 1H 2S 2h 4K 2h 4S 2H 1h 3H 1d',
  '4. 2H 1h 1H 1S 3h 4s 3h 3S 2H 1h 3H 1d',
  '5. 1H 1h 1H 3h 6h 3h 1S 1H 1h 1H 1h 3H 1d',
  '6. 1h 2H 1h 8h 1h 2H 2. 1H 1h 2H 1d',
  '10. 2h 6s 2h 3. 1H 1h 2H 1d',
].map(rle);

function thickLine(image, from, to, radius, rgba) {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]), 1);

  for (let step = 0; step <= steps; step += 1) {
    const x = from[0] + ((to[0] - from[0]) * step) / steps;
    const y = from[1] + ((to[1] - from[1]) * step) / steps;
    disc(image, x + 0.5, y + 0.5, radius, rgba);
  }
}

function paintHilt(at, x, y) {
  for (let step = 0; step < 8; step += 1) {
    at(x + step, y - step, 2, 1, step % 2 === 0 ? 'B' : 'b');
  }

  for (let step = -2; step <= 2; step += 1) {
    at(x + 2 + step, y - 2 + step, 1, 1, 'M');
  }

  at(x + 8, y - 9, 2, 2, 'G');
}

function paintGeraltBody(image, ox, oy, pose) {
  const at = (x, y, width, height, key) => fillRect(image, ox + x, oy + y, width, height, gc(key));

  paintHilt(at, 24, 15);
  paintHilt(at, 27, 18);

  geraltHead.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] !== '.') {
        at(x, y, 1, 1, row[x]);
      }
    }
  });

  at(17, 7, 1, 1, 'C');
  at(17, 8, 1, 1, 'C');
  at(17, 14, 1, 1, 'C');
  at(17, 15, 1, 1, 'C');

  at(10, 21, 16, 13, 'A');
  at(10, 21, 16, 1, 'n');
  at(13, 21, 6, 2, 'R');
  at(14, 22, 1, 1, 'r');
  at(16, 22, 1, 1, 'r');
  at(10, 26, 2, 6, 'R');
  at(24, 26, 2, 6, 'R');
  at(10, 27, 1, 1, 'r');
  at(11, 29, 1, 1, 'r');
  at(25, 27, 1, 1, 'r');
  at(24, 29, 1, 1, 'r');
  at(12, 23, 1, 8, 'a');
  at(22, 23, 1, 8, 'n');
  at(5, 21, 6, 4, 'L');
  at(5, 24, 6, 1, 'l');
  at(7, 22, 1, 1, 'G');
  at(25, 21, 6, 4, 'L');
  at(25, 24, 6, 1, 'l');
  at(28, 22, 1, 1, 'G');

  for (let step = 0; step < 10; step += 1) {
    at(21 - step, 22 + step, 2, 1, 'B');
    at(21 - step, 22 + step, 1, 1, 'b');
  }

  at(16, 27, 2, 1, 'G');
  at(13, 23, 1, 1, 'g');
  at(14, 24, 1, 1, 'g');
  disc(image, ox + 13.5, oy + 27.5, 2.4, gc('g'));
  disc(image, ox + 13.5, oy + 27.2, 1.9, gc('G'));
  at(11, 25, 1, 1, 'G');
  at(15, 25, 1, 1, 'G');
  at(12, 27, 1, 1, 'n');
  at(14, 27, 1, 1, 'n');
  at(13, 28, 1, 1, 'g');

  at(10, 32, 16, 2, 'B');
  at(10, 32, 16, 1, 'b');
  at(16, 32, 4, 2, 'G');
  at(17, 33, 2, 1, 'g');
  at(21, 33, 3, 3, 'b');
  at(21, 33, 3, 1, 'B');
  at(11, 34, 10, 2, 'n');
  at(11, 34, 10, 1, 'A');

  at(26, 25, 4, 7, 'A');
  at(26, 25, 1, 7, 'a');
  at(26, 30, 4, 2, 'b');
  at(26, 32, 4, 3, 'B');
  at(27, 32, 2, 1, 'b');

  if (pose === 'run') {
    at(9, 36, 6, 4, 'P');
    at(7, 39, 6, 3, 'P');
    at(10, 36, 1, 3, 'p');
    at(5, 42, 8, 3, 'O');
    at(5, 42, 8, 1, 'o');
    at(20, 36, 6, 3, 'P');
    at(23, 38, 6, 3, 'P');
    at(21, 36, 1, 2, 'p');
    at(26, 40, 7, 3, 'O');
    at(26, 40, 7, 1, 'o');
    return;
  }

  at(11, 36, 6, 6, 'P');
  at(19, 36, 6, 6, 'P');
  at(12, 36, 1, 5, 'p');
  at(20, 36, 1, 5, 'p');
  at(10, 42, 7, 4, 'O');
  at(19, 42, 7, 4, 'O');
  at(10, 42, 7, 1, 'o');
  at(19, 42, 7, 1, 'o');
}

function paintWickerBasket(image, bx, by) {
  const dark = hex('#5c3a1c');
  const mid = hex('#a8703a');
  const weave = hex('#8a5a2e');
  const light = hex('#deb06a');
  const gold = hex('#f0c43a');
  const goldLight = hex('#ffe58a');

  disc(image, bx + 9, by + 2, 3, gold);
  put(image, bx + 8, by + 1, goldLight);
  disc(image, bx + 16, by + 3, 3, hex('#e2b434'));
  put(image, bx + 15, by + 2, goldLight);

  fillRect(image, bx, by + 3, 26, 3, light);
  fillRect(image, bx, by + 5, 26, 1, dark);

  for (let row = 0; row < 12; row += 1) {
    const inset = Math.floor(row / 4);

    for (let x = bx + 1 + inset; x <= bx + 24 - inset; x += 1) {
      const checker = (((x - bx) >> 1) + (row >> 1)) % 2 === 0;
      put(image, x, by + 6 + row, checker ? mid : weave);
    }
  }

  fillRect(image, bx + 4, by + 18, 18, 1, dark);
}

const basketPoses = {
  high: { basket: [5, 13], shoulder: [42, 32], elbow: [33, 27], hand: [30, 21] },
  low: { basket: [2, 40], shoulder: [42, 33], elbow: [34, 40], hand: [28, 43] },
  run: { basket: [0, 26], shoulder: [42, 32], elbow: [34, 34], hand: [26, 29] },
};

function paintGeralt(pose) {
  const image = blank(72, 60);
  const setup = basketPoses[pose];

  paintGeraltBody(image, 34, 9, pose);
  thickLine(image, setup.shoulder, setup.elbow, 3, gc('K'));
  thickLine(image, setup.elbow, setup.hand, 3, gc('K'));
  thickLine(image, setup.shoulder, setup.elbow, 2, gc('A'));
  thickLine(image, setup.elbow, setup.hand, 2, gc('A'));
  thickLine(image, setup.shoulder, setup.elbow, 0.8, gc('a'));
  paintWickerBasket(image, setup.basket[0], setup.basket[1]);
  disc(image, setup.hand[0] + 0.5, setup.hand[1] + 0.5, 3.2, gc('K'));
  disc(image, setup.hand[0] + 0.5, setup.hand[1] + 0.5, 2.4, gc('B'));
  put(image, setup.hand[0] - 1, setup.hand[1] - 1, gc('b'));
  outlineSprite(image, gc('K'));
  return image;
}

function paintCoinSprite() {
  const image = blank(32, 32);
  const light = hex('#ffe58a');

  disc(image, 16, 16, 13, hex('#7a5414'));
  disc(image, 16, 16, 12, hex('#e2b434'));
  disc(image, 16, 16, 10, hex('#f2c94a'));
  disc(image, 13, 13, 5, light);
  disc(image, 16, 17, 4, hex('#a87420'));
  fillRect(image, 15, 11, 2, 10, light);
  fillRect(image, 11, 15, 10, 2, light);
  fillRect(image, 15, 12, 2, 2, hex('#fff6c8'));
  outlineSprite(image, hex('#1a120e'));
  return image;
}

function paintSackSprite() {
  const image = blank(32, 32);
  const rope = hex('#6e5434');
  const gold = hex('#f0c43a');
  const goldDark = hex('#a87420');

  fillRect(image, 12, 1, 8, 4, rope);
  fillRect(image, 14, 0, 4, 2, hex('#e2c89a'));
  fillRect(image, 11, 4, 3, 3, rope);
  fillRect(image, 18, 4, 3, 3, rope);
  disc(image, 16, 18, 11, hex('#c4a574'));
  disc(image, 16, 19, 10, hex('#a98455'));
  disc(image, 11, 15, 3.5, hex('#e2c89a'));
  disc(image, 12, 16, 2, hex('#c4a574'));
  fillRect(image, 9, 22, 14, 2, rope);
  disc(image, 16, 7, 3, gold);
  put(image, 16, 7, goldDark);
  disc(image, 17, 16, 3, gold);
  put(image, 17, 16, goldDark);
  outlineSprite(image, hex('#1a120e'));
  return image;
}

function paintFallenCoin() {
  const width = 40;
  const height = 16;
  const image = blank(width, height);
  const centerX = 20;
  const centerY = 8;
  const radiusX = 16;
  const radiusY = 6;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const nx = (x + 0.5 - centerX) / radiusX;
      const ny = (y + 0.5 - centerY) / radiusY;
      const distance = nx * nx + ny * ny;

      if (distance > 1) {
        continue;
      }

      if (distance > 0.72) {
        put(image, x, y, hex('#7a5414'));
      } else if (ny < -0.2) {
        put(image, x, y, hex('#ffe58a'));
      } else {
        put(image, x, y, hex('#e2b434'));
      }
    }
  }

  fillRect(image, 17, 7, 6, 2, hex('#fff6c8'));
  outlineSprite(image, hex('#1a120e'));
  return image;
}

const outDir = path.join(__dirname, '..', 'src', 'assets', 'images');
fs.mkdirSync(outDir, { recursive: true });

const sprites = {
  'geralt-high.png': paintGeralt('high'),
  'geralt-low.png': paintGeralt('low'),
  'geralt-run.png': paintGeralt('run'),
  'coin.png': paintCoinSprite(),
  'fallen-coin.png': paintFallenCoin(),
  'sack.png': paintSackSprite(),
  'life.png': fromRows(life),
  'background.png': paintBackground(),
  'bezel.png': paintBezel(),
};

Object.keys(sprites).forEach((name) => {
  fs.writeFileSync(path.join(outDir, name), encodePng(sprites[name]));
});

console.log('sprites written');
