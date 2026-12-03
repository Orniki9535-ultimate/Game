const SAVE_FORMAT = 'critter-defense';
const SAVE_VERSION = 1;
const SAVE_FILE_LIMIT = 256 * 1024;

function parseSaveFile(text) {
  const file = JSON.parse(text);
  if (file?.format !== SAVE_FORMAT || file.version !== SAVE_VERSION) throw new Error('This is not a supported Critter Defense save.');
  const s = file.progress;
  // Earlier version 1 exports stored the Endless record separately from progress.
  const bestWave = s?.bestWave === undefined ? 1 : s.bestWave;
  const int = n => Number.isInteger(n) && n >= 0 && n <= 2147483647;
  const record = o => o && typeof o === 'object' && !Array.isArray(o);
  const rows = (values, size, check) => Array.isArray(values) && values.length <= size && values.every(check);
  const validTrait = t => t === null || (Array.isArray(t) && t.length === 2 && int(t[0]) && int(t[1]) && TRAITS[t[0]] && TRAIT_TIERS[t[1]]);
  const validTeam = team => Array.isArray(team) && team.length === TEAM_SIZE && new Set(team).size === TEAM_SIZE && team.every(id => {
    const k = TOWERS.findIndex(t => t.id === id);
    return k >= 0 && (s.cards[k] > 0 || (!TOWERS[k].moonWeight && TOWERS[k].rarity < 2));
  });
  if (!record(s) || !int(s.gems) || !int(s.scrolls) || !int(bestWave) || bestWave < 1 ||
      !record(s.up) || !UPGRADES.every(u => s.up[u.id] === undefined || (int(s.up[u.id]) && s.up[u.id] <= u.max)) ||
      (s.bestEl !== undefined && (!record(s.bestEl) || !Object.entries(s.bestEl).every(([el, n]) => ENDLESS_ELS.includes(el) && int(n) && n >= 1))) ||
      !record(s.stars) || !Object.entries(s.stars).every(([id, n]) => mapById(id) && int(n) && n <= 3) ||
      !rows(s.cards, CARDS.length, int) || !rows(s.pity, RARITY.length, int) || !validTeam(s.team) ||
      !rows(s.traits, CARDS.length, validTrait) || !rows(s.pendingTraits, CARDS.length, validTrait)) {
    throw new Error('The save file contains invalid or incompatible progress.');
  }
  return { ...s, bestWave };
}

const transfer = $('saveTransfer'), saveInput = $('saveFile'), saveSummary = $('saveSummary'), importButton = $('importSave');
let importCandidate, fileRead = 0;

$('openSave').onclick = () => transfer.showModal();
transfer.addEventListener('close', () => {
  fileRead++; importCandidate = null; saveInput.value = ''; saveSummary.textContent = ''; importButton.disabled = true;
});

$('exportSave').onclick = () => {
  const contents = JSON.stringify({ format: SAVE_FORMAT, version: SAVE_VERSION, progress: save }, null, 2);
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'critter-defense-save.json';
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

saveInput.onchange = async () => {
  const read = ++fileRead, file = saveInput.files[0];
  importCandidate = null; importButton.disabled = true; saveSummary.textContent = '';
  if (!file) return;
  if (file.size > SAVE_FILE_LIMIT) { saveSummary.textContent = 'This file is too large for a Critter Defense save.'; return; }
  try {
    const progress = parseSaveFile(await file.text());
    if (read !== fileRead) return;
    importCandidate = progress;
    const cleared = Object.values(progress.stars).filter(n => n > 0).length;
    saveSummary.textContent = `${progress.gems.toLocaleString()} gems · ${progress.scrolls.toLocaleString()} Scrolls · ${cleared} stages cleared · Endless best ${progress.bestWave}. Replacing will overwrite this browser’s progress.`;
    importButton.disabled = false;
  } catch (error) {
    if (read === fileRead) saveSummary.textContent = error instanceof SyntaxError ? 'This file is not valid JSON.' : error.message;
  }
};

importButton.onclick = () => {
  if (!importCandidate) return;
  try {
    localStorage.setItem('critSave', JSON.stringify(importCandidate));
  } catch (error) {
    saveSummary.textContent = 'The browser blocked saving. Your current progress is still in use.';
    return;
  }
  importButton.disabled = true;
  location.reload();
};
