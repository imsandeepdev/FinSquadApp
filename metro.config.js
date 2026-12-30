const fs = require('fs');
const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/** The git-ignored test login (Login's "Fill test login"): a release bundle, or a checkout without it, gets an empty module instead. */
const DEV_LOGIN = path.join(__dirname, 'src/common/screens/Login/devLogin.local.ts');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    resolveRequest: (context, moduleName, platform) =>
      moduleName.endsWith('devLogin.local') && (!context.dev || !fs.existsSync(DEV_LOGIN)) ? { type: 'empty' } : context.resolveRequest(context, moduleName, platform),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
