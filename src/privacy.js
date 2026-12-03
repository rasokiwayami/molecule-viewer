import { CONFIG } from './config.js';

/** The facts shown under 「プライバシー」. The measurement line appears only while a token is set. */
export function privacyLines(analyticsToken = CONFIG.analyticsToken) {
  const lines = [
    CONFIG.cameraNote,
    '分子の名前やCIDを入れて内蔵にない分子を探すと、入力した文字がWikidataとPubChemへの検索に送られます。内蔵の分子を選ぶだけなら送られません。',
    '声での入力は、ブラウザの音声認識機能を使います。このアプリは音声を保存しません。',
  ];
  if (String(analyticsToken || '').trim())
    lines.push(
      '訪問数などの集計のため、Cloudflare Web Analyticsを使っています。Cookieなどの端末への保存は使いません。',
    );
  return lines;
}
