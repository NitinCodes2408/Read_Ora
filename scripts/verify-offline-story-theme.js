const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('=====================================================');
console.log('ReadOra — Pure Offline, Story Upload & Theme Verification');
console.log('=====================================================\n');

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`[FAIL] ${name}`);
    console.error(`       Error: ${err.message}`);
  }
}

test('1.1 Discover tab, online catalog, and CDN fallbacks are removed', () => {
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'src', 'app', '(tabs)', 'discover.tsx')), 'discover.tsx must not exist');
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'src', 'components', 'discover')), 'components/discover must not exist');
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'src', 'services', 'onlineCatalogService.ts')), 'onlineCatalogService.ts must not exist');

  const coverContent = fs.readFileSync(path.join(__dirname, '..', 'src', 'services', 'coverExtractionService.ts'), 'utf8');
  assert.ok(!coverContent.includes('cdnjs.cloudflare.com'), 'coverExtractionService must not contain CDN URL');

  const tabsLayout = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '(tabs)', '_layout.tsx'), 'utf8');
  assert.ok(!tabsLayout.includes('name="discover"'), 'Tab layout must not declare discover tab');
});

test('1.2 app.json enforces pure offline permissions and configures sharing + media-library plugins', () => {
  const appJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'app.json'), 'utf8'));
  assert.ok(!appJson.expo.android.permissions.includes('INTERNET'), 'INTERNET permission must be removed');
  const pluginsJson = JSON.stringify(appJson.expo.plugins);
  assert.ok(pluginsJson.includes('expo-sharing'), 'Must include expo-sharing plugin');
  assert.ok(pluginsJson.includes('expo-media-library'), 'Must include expo-media-library plugin');
  assert.ok(pluginsJson.includes('expo-system-ui'), 'Must include expo-system-ui plugin');
});

test('2.1 Whole-app theme system defines all 5 palettes and reactive context', () => {
  const themesFile = fs.readFileSync(path.join(__dirname, '..', 'src', 'constants', 'themes.ts'), 'utf8');
  ['midnight', 'obsidian', 'forest', 'sepia', 'ivory'].forEach((id) => {
    assert.ok(themesFile.includes(`${id}:`), `Theme palette ${id} must exist`);
  });

  const ctxFile = fs.readFileSync(path.join(__dirname, '..', 'src', 'context', 'ThemeContext.tsx'), 'utf8');
  assert.ok(ctxFile.includes('ThemeProvider'), 'Must export ThemeProvider');
  assert.ok(ctxFile.includes('useAppTheme'), 'Must export useAppTheme');
  assert.ok(ctxFile.includes('SystemUI.setBackgroundColorAsync'), 'Must sync native root background');

  const rootLayout = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '_layout.tsx'), 'utf8');
  assert.ok(rootLayout.includes('<ThemeProvider>'), 'RootLayout must wrap app with ThemeProvider');
});

test('3.1 Reading Story modal integrates ViewShot, expo-sharing, and expo-media-library', () => {
  const storyModal = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'story', 'ReadingStoryModal.tsx'), 'utf8');
  assert.ok(storyModal.includes('captureRef'), 'Must capture story view using captureRef');
  assert.ok(storyModal.includes('Sharing.shareAsync'), 'Must share captured PNG using expo-sharing');
  assert.ok(storyModal.includes('MediaLibrary.Asset.create'), 'Must support saving story PNG to gallery');
  assert.ok(storyModal.includes('Upload to Story'), 'Must include Upload to Story CTA');
});

test('3.2 Reading Story is wired across Home, Library, Insights, Settings, and Reader', () => {
  const home = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '(tabs)', 'home.tsx'), 'utf8');
  const lib = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '(tabs)', 'library.tsx'), 'utf8');
  const insights = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '(tabs)', 'insights.tsx'), 'utf8');
  const settings = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '(tabs)', 'settings.tsx'), 'utf8');
  const reader = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', 'reader', '[id].tsx'), 'utf8');

  [home, lib, insights, settings, reader].forEach((src) => {
    assert.ok(src.includes('<ReadingStoryModal'), 'Screen must mount ReadingStoryModal');
  });
});

console.log('\n-----------------------------------------------------');
console.log(`Results: ${passedTests} / ${totalTests} tests passed.`);
console.log('-----------------------------------------------------\n');

if (passedTests !== totalTests) {
  process.exit(1);
}

