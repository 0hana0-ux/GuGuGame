const AVATARS = {
  zebra: { emoji: '🦄', bg: '#FFE3F1' },
  panda: { emoji: '🐼', bg: '#E3F6FF' },
  lion:  { emoji: '🦁', bg: '#FFF0C2' },
  tiger: { emoji: '🦖', bg: '#E4F9E8' },
  koala: { emoji: '🐨', bg: '#EFE7FF' },
  rabbit:{ emoji: '🐰', bg: '#FFE7DE' },
  bear:  { emoji: '🧸', bg: '#FFF3D6' },
  fox:   { emoji: '🦊', bg: '#FFE1E6' }
};

function getDb() {
  if (typeof db !== 'undefined' && db) return db;
  if (typeof window !== 'undefined' && window.supabase && window.APP_CONFIG) {
    const { SUPABASE_URL, SUPABASE_KEY } = window.APP_CONFIG;
    if (SUPABASE_URL && SUPABASE_KEY && !SUPABASE_URL.includes('여기에-프로젝트-주소')) {
      window.db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      return window.db;
    }
  }
  return null;
}

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'style') node.setAttribute('style', v);
      else if (k.startsWith('on') && typeof v === 'function') {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else {
        node.setAttribute(k, String(v));
      }
    }
  }
  for (const ch of children) {
    if (ch === undefined || ch === null || ch === false) continue;
    if (Array.isArray(ch)) {
      ch.forEach((c) => node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c));
    } else if (typeof ch === 'string' || typeof ch === 'number') {
      node.appendChild(document.createTextNode(String(ch)));
    } else {
      node.appendChild(ch);
    }
  }
  return node;
}

function avatarEl(player, size = 48) {
  const key = player && player.avatar && AVATARS[player.avatar] ? player.avatar : 'panda';
  const info = AVATARS[key];
  const fontSize = Math.round(size * 0.56);
  return el('div', {
    style: `width:${size}px;height:${size}px;border-radius:999px;background:${info.bg};display:inline-flex;align-items:center;justify-content:center;font-size:${fontSize}px;line-height:1;box-shadow:0 6px 14px rgba(255,126,182,.22);border:3px solid #fff;flex-shrink:0;`
  }, info.emoji);
}

function toast(msg) {
  let box = document.getElementById('toastBox');
  if (!box) {
    box = el('div', {
      id: 'toastBox',
      style: 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:999;background:#3B275C;color:#fff;padding:11px 18px;border-radius:999px;font-size:15px;font-weight:700;box-shadow:0 10px 24px rgba(59,39,92,.28);max-width:90vw;text-align:center;'
    });
    document.body.appendChild(box);
  }
  box.textContent = String(msg || '');
  box.style.display = 'block';
  clearTimeout(box._t);
  box._t = setTimeout(() => {
    box.style.display = 'none';
  }, 2400);
}

function friendly(errMsg) {
  const s = String(errMsg || '');
  if (s.includes('room')) return '방을 찾을 수 없어요. 방 번호를 다시 확인해 주세요!';
  if (s.includes('duplicate')) return '이미 참여 중인 이름이에요. 다른 이름을 써 보세요!';
  if (s.includes('selected_dans')) return 'Supabase rooms 테이블에 selected_dans 컬럼이 없어요! SQL을 실행해 주세요.';
  if (s.includes('correct')) return 'Supabase players 테이블에 correct 컬럼이 없어요! SQL을 실행해 주세요.';
  if (s.includes('permission') || s.includes('policy')) return 'Supabase RLS 정책을 확인해 주세요!';
  return s || '잠시 후 다시 시도해 주세요.';
}

function secondsLeft(endsAt) {
  if (!endsAt) return 120;
  const target = new Date(endsAt).getTime();
  if (Number.isNaN(target)) return 120;
  return Math.max(0, Math.floor((target - Date.now()) / 1000));
}

function mmss(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function sortPlayers(list) {
  return (list || []).slice().sort((a, b) => {
    const sa = Number(a.score) || 0;
    const sb = Number(b.score) || 0;
    if (sb !== sa) return sb - sa;
    const ca = Number(a.correct) || 0;
    const cb = Number(b.correct) || 0;
    if (cb !== ca) return cb - ca;
    return String(a.name || '').localeCompare(String(b.name || ''), 'ko');
  });
}

function makeGugudanQuestion(dansList, previousKey = '') {
  const pool = Array.isArray(dansList) && dansList.length
    ? dansList.map((n) => Number(n)).filter((n) => n >= 1 && n <= 10)
    : [2, 3, 4, 5, 6, 7, 8, 9];
  const validPool = pool.length ? pool : [2, 3, 4, 5, 6, 7, 8, 9];

  let dan = validPool[Math.floor(Math.random() * validPool.length)];
  let mul = Math.floor(Math.random() * 9) + 1;
  let key = `${dan}x${mul}`;
  let guard = 0;
  while (key === previousKey && guard < 12) {
    dan = validPool[Math.floor(Math.random() * validPool.length)];
    mul = Math.floor(Math.random() * 9) + 1;
    key = `${dan}x${mul}`;
    guard += 1;
  }

  const answer = dan * mul;
  const candidates = new Set([answer]);
  const offsets = [-10, -8, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10, dan, -dan];
  for (const off of offsets.sort(() => Math.random() - 0.5)) {
    if (candidates.size >= 4) break;
    const val = answer + off;
    if (val > 0 && val <= 100 && !candidates.has(val)) {
      candidates.add(val);
    }
  }
  let extra = 1;
  while (candidates.size < 4) {
    const val = ((answer + extra * 3 - 1) % 99) + 1;
    candidates.add(val);
    extra += 1;
  }

  const options = Array.from(candidates)
    .sort(() => Math.random() - 0.5)
    .map((v) => ({ label: String(v), value: v }));

  return {
    key,
    dan,
    mul,
    label: `${dan}단 퀴즈`,
    text: `${dan} × ${mul} = ?`,
    answer,
    options
  };
}

function watch({ name, tables = [], onChange, refresh }) {
  let stopped = false;
  let channel = null;
  const client = getDb();
  if (client && typeof client.channel === 'function') {
    channel = client.channel(name || ('watch-' + Date.now()));
    for (const t of tables) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: t.table, ...(t.filter ? { filter: t.filter } : {}) },
        (payload) => {
          if (!stopped && typeof onChange === 'function') onChange(payload);
        }
      );
    }
    channel.subscribe();
  }
  const poll = setInterval(() => {
    if (!stopped && typeof refresh === 'function') refresh();
  }, 1500);

  return {
    stop() {
      stopped = true;
      clearInterval(poll);
      if (channel && client && typeof client.removeChannel === 'function') {
        client.removeChannel(channel);
      }
    }
  };
}
