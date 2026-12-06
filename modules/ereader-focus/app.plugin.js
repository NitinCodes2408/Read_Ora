const { withAndroidManifest } = require('expo/config-plugins');

const DND_PERMISSION = 'android.permission.ACCESS_NOTIFICATION_POLICY';

/**
 * Ensures eReader declares Android Do Not Disturb notification policy access
 * for distraction-free focused reading.
 */
module.exports = function withEReaderFocus(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    if (!Array.isArray(manifest['uses-permission'])) {
      manifest['uses-permission'] = [];
    }

    const alreadyDeclared = manifest['uses-permission'].some(
      (entry) => entry.$ && entry.$['android:name'] === DND_PERMISSION
    );

    if (!alreadyDeclared) {
      manifest['uses-permission'].push({
        $: { 'android:name': DND_PERMISSION },
      });
    }

    return modConfig;
  });
};

