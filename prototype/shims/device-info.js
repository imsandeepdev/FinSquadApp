// react-native-device-info for the browser. On a real phone it reads the user agent; on a desktop the demo
// plays an iPhone 16, the same phone the frame draws.
const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
const iphone = /iPhone|iPod/.test(ua);
const ipad = /iPad/.test(ua);
const android = /Android/.test(ua);

const model = iphone ? 'iPhone' : ipad ? 'iPad' : android ? (ua.match(/;\s*([^;)]+?)\s+Build/) || [])[1] || 'Android phone' : 'iPhone 16';
const system = android ? 'Android' : 'iOS';
const version = android
  ? (ua.match(/Android\s([\d.]+)/) || [])[1] || '14'
  : ((ua.match(/OS\s([\d_]+)/) || [])[1] || '18_3').replace(/_/g, '.');

const api = {
  getDeviceName: () => Promise.resolve(model),
  getModel: () => model,
  getSystemName: () => system,
  getSystemVersion: () => version,
  getVersion: () => '1.0',
  getBuildNumber: () => '1',
};

export default api;
export const { getDeviceName, getModel, getSystemName, getSystemVersion, getVersion, getBuildNumber } = api;
