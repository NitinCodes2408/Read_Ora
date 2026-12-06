const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('=====================================================');
console.log('ReadOra — Physical Page Turn, Highlight & Focus Shield');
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

test('1.1 PdfReaderView implements physical book page-turn stage & pre-rendering', () => {
  const pdfPath = path.join(__dirname, '..', 'src', 'components', 'reader', 'PdfReaderView.tsx');
  const code = fs.readFileSync(pdfPath, 'utf8');

  assert.ok(code.includes('id="book-stage"'), 'Must include #book-stage container');
  assert.ok(code.includes('id="under-sheet"') && code.includes('id="under-canvas"'), 'Must include #under-sheet & #under-canvas');
  assert.ok(code.includes('id="page-flipper"') && code.includes('id="prev-flipper"'), 'Must include forward and backward 3D page flippers');
  assert.ok(code.includes('prefetchAdjacentPages'), 'Must pre-render adjacent pages for live curl reveals');
  assert.ok(code.includes('commitAnimatedPageTurn'), 'Must support smooth animated physical turn commit');
  assert.ok(code.includes('rotateY('), 'Must apply 3D rotateY page turn transform');
});

test('1.2 PdfReaderView fixes CSS-scale textLayer and provides Line Highlighter Pen', () => {
  const pdfPath = path.join(__dirname, '..', 'src', 'components', 'reader', 'PdfReaderView.tsx');
  const code = fs.readFileSync(pdfPath, 'utf8');

  assert.ok(code.includes('displayViewport'), 'Must pass CSS-scale displayViewport to renderTextLayer');
  assert.ok(code.includes('--scale-factor'), 'Must configure --scale-factor for PDF.js text layer');
  assert.ok(code.includes('setHighlightMode'), 'Must bridge highlighter pen mode to WebView');
  assert.ok(code.includes('id="line-draw-preview"'), 'Must display live line highlight preview box');
  assert.ok(code.includes('extractTextUnderRect'), 'Must extract intersecting text from highlighted line');
  assert.ok(code.includes('CREATE_ANNOTATION') && code.includes('DELETE_ANNOTATION'), 'Must create & delete SQLite annotations');
});

test('2.1 Local native EReaderFocus module and Android DND config plugin exist cleanly', () => {
  const manifestPath = path.join(__dirname, '..', 'modules', 'ereader-focus', 'android', 'src', 'main', 'AndroidManifest.xml');
  const ktPath = path.join(__dirname, '..', 'modules', 'ereader-focus', 'android', 'src', 'main', 'java', 'com', 'nitincodes', 'ereader', 'focus', 'EReaderFocusModule.kt');
  const pluginPath = path.join(__dirname, '..', 'modules', 'ereader-focus', 'app.plugin.js');
  const configPath = path.join(__dirname, '..', 'modules', 'ereader-focus', 'expo-module.config.json');

  assert.ok(fs.existsSync(configPath), 'expo-module.config.json must exist');
  assert.ok(fs.existsSync(manifestPath), 'Module AndroidManifest.xml must exist');
  assert.ok(fs.readFileSync(manifestPath, 'utf8').includes('ACCESS_NOTIFICATION_POLICY'), 'Manifest must declare ACCESS_NOTIFICATION_POLICY');
  assert.ok(fs.existsSync(pluginPath), 'Config plugin app.plugin.js must exist');
  assert.ok(fs.existsSync(ktPath), 'EReaderFocusModule.kt must exist');

  const kt = fs.readFileSync(ktPath, 'utf8');
  assert.ok(kt.includes('INTERRUPTION_FILTER_ALARMS'), 'Kotlin module must silence interruptions during reading');
  assert.ok(kt.includes('restoreDndInternal'), 'Kotlin module must restore prior notification filter on exit/destroy');

  const appJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'app.json'), 'utf8'));
  const plugins = JSON.stringify(appJson.expo.plugins);
  assert.ok(plugins.includes('expo-navigation-bar'), 'app.json must configure expo-navigation-bar');
  assert.ok(plugins.includes('./modules/ereader-focus'), 'app.json must register ./modules/ereader-focus plugin');
  assert.ok(!appJson.expo.android.permissions.includes('INTERNET'), 'Pure offline mode must NOT include INTERNET permission');
});

test('2.2 ReaderScreen, ReaderControlsModal, and Settings integrate Focus & DND Shield', () => {
  const readerPath = path.join(__dirname, '..', 'src', 'app', 'reader', '[id].tsx');
  const controlsPath = path.join(__dirname, '..', 'src', 'components', 'reader', 'ReaderControlsModal.tsx');
  const settingsPath = path.join(__dirname, '..', 'src', 'app', '(tabs)', 'settings.tsx');

  const readerCode = fs.readFileSync(readerPath, 'utf8');
  assert.ok(readerCode.includes('NavigationBar'), 'Reader must hide/restore Android navigation bar');
  assert.ok(readerCode.includes('activateKeepAwakeAsync'), 'Reader must keep screen awake while reading');
  assert.ok(readerCode.includes('activateFocusDnd') && readerCode.includes('deactivateFocusDnd'), 'Reader must activate & restore DND shield');

  const controlsCode = fs.readFileSync(controlsPath, 'utf8');
  assert.ok(controlsCode.includes('focusModeEnabled') && controlsCode.includes('dndShieldEnabled'), 'ReaderControlsModal must toggle Focus Mode & DND Shield');

  const settingsCode = fs.readFileSync(settingsPath, 'utf8');
  assert.ok(settingsCode.includes('Immersive Focus Reader') && settingsCode.includes('Auto Do Not Disturb Shield'), 'Settings screen must expose Focus Mode & DND Shield toggles');
});

console.log('\n-----------------------------------------------------');
console.log(`Results: ${passedTests} / ${totalTests} tests passed.`);
console.log('-----------------------------------------------------\n');

if (passedTests !== totalTests) {
  process.exit(1);
}

