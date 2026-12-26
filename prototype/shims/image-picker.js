// react-native-image-picker for the demo: camera and gallery both answer instantly with one placeholder photo,
// so a presenter never waits on a file dialog. Same response shape as the native module ({ assets: [{ uri }] }).
const photo = () => {
  const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B2F36"/><stop offset="1" stop-color="#C8102E"/></linearGradient></defs>' +
    '<rect width="640" height="480" fill="url(#g)"/>' +
    '<circle cx="320" cy="200" r="64" fill="none" stroke="#fff" stroke-width="10" opacity=".9"/>' +
    '<circle cx="320" cy="200" r="22" fill="#fff" opacity=".9"/>' +
    '<text x="320" y="352" text-anchor="middle" font-family="-apple-system,Helvetica,Arial" font-size="34" font-weight="700" fill="#fff">Demo photo</text>' +
    `<text x="320" y="394" text-anchor="middle" font-family="-apple-system,Helvetica,Arial" font-size="24" fill="#fff" opacity=".8">${stamp}</text>` +
    '</svg>';
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const answer = (_options, callback) => {
  setTimeout(() => callback({ assets: [{ uri: photo(), type: 'image/svg+xml', fileName: 'demo-photo.svg' }] }), 120);
};

export const launchCamera = answer;
export const launchImageLibrary = answer;
