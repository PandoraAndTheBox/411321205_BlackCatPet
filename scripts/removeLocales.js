const fs = require('fs');
const path = require('path');

exports.default = async function afterPack(context) {
  const localesDir = path.join(context.appOutDir, 'locales');
  if (!fs.existsSync(localesDir)) return;

  const keep = new Set(['en-US.pak', 'zh-TW.pak']);
  const files = fs.readdirSync(localesDir);
  let removedCount = 0;

  for (const file of files) {
    if (file.endsWith('.pak') && !keep.has(file)) {
      fs.unlinkSync(path.join(localesDir, file));
      removedCount++;
    }
  }

  console.log(`[afterPack] Kept en-US.pak & zh-TW.pak, removed ${removedCount} unused locale files.`);
};
