export const CONFIG = {
  workshop: '',
  audience: '高校化学から大学初年次の化学で、分子の立体の形を確かめたい人向けです。',
  free: '無料で、登録なしで使えます。',
  cameraNote: 'カメラの映像は、この端末の中だけで処理します。送信も保存もしません。',
  // Token of Cloudflare Web Analytics (Manage site > JS snippet). Empty: no measurement.
  analyticsToken: '',
  repoURL: 'https://github.com/rasokiwayami/molecule-viewer',
  searchTimeout: 5000,
  hands: { pinchStart: 0.25, pinchEnd: 0.35, fps: 30, minCutoff: 1.2, beta: 0.06 },
};
export const assetURL = (path) => `${import.meta.env.BASE_URL}${path}`;
