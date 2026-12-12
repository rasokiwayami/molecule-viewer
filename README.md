# てのひら分子

名前を入れると分子が立体で現れ、カメラにかざした手でつまんで回せるWebアプリです。高校化学から大学初年次の化学で、分子の立体の形を確かめたい人向けです。62種の分子を内蔵していて、うち22種は高校化学の有機化合物と身近な物質です。無料で、登録なしで使えます。

ソースコード：https://github.com/rasokiwayami/molecule-viewer

## 使い方

- 下の一覧から選ぶか、名前を入力してEnterを押します。「高校化学」と入力すると、高校化学のまとまりだけが一覧に出ます。PubChemのCIDでも探せます（`2519`、`CID 2519`、`cid:2519`）。対応ブラウザではマイクのボタンから声でも入力できます。
- ドラッグ（指1本）で回転、ホイール（指2本）で拡大します。原子を押すと元素名が出ます。ダブルクリックで向きと大きさが戻ります。
- 「手で動かす」を押してカメラを許可すると、片手でつまんで回転、両手でつまんで拡大できます。カメラの映像はこの端末の中だけで処理し、送信も保存もしません。手の検出に使うファイルも、このサイトから読み込みます。
- QRのボタンで、同じ分子をスマホで開くためのコードを表示します。

| キー | 動作 |
|---|---|
| `←` `→` | 前後の分子 |
| `/` | 名前の入力 |
| `H` | 手の操作の開始・終了 |

`?m=water` のようにURLで最初の分子を指定できます。`?m=2519` や `?m=cid-2519` のようにPubChemのCIDも指定できます（読み込みには通信が要ります）。

`?embed=1` を付けると、分子・分子の一覧・カメラのボタンだけを表示します。ほかのページに枠（iframe）で入れるための表示です。分子の上でのなぞりはすべて回転に使うので、親のページは枠の外でスクロールさせてください。カメラをオンにすると、手の映し方・つまんで回す・両手で広げるを1行ずつ案内し、カメラの状態と案内の終わりを `postMessage` で親のページへ知らせます（`{ source: 'molecule-viewer', hands | guide }`）。この表示では、手の検出のファイル（約10MB）を開いた数秒後に先読みします（データ節約の設定では先読みしません）。

## 開発

Node.js 22以上で動かします。

```sh
npm install
npm run dev      # 開発用サーバー
npm test         # 単体試験
npm run build    # dist/ に出力
npm run e2e      # ブラウザでの通し試験（ビルド後に実行）
```

`dist/` をそのまま静的ホスティングに置けば動きます。カメラとオフライン保存にはHTTPS（手元ではlocalhost）が必要です。

内蔵する分子は `scripts/fetch_molecules.py`（取得済みの分子は取り直さず、`--all` でもフマル酸の座標は保持します。再生成には `uv run scripts/make_fumaric.py` を使います）と `scripts/make_fullerene.py` で取得・生成します。案内文と手の認識のしきい値は `src/config.js` にあります。

## プライバシー

- カメラの映像は、この端末の中だけで処理します。送信も保存もしません。手の検出に使うファイルは、このサイトから読み込みます。
- 内蔵にない分子を名前やCIDで探すと、入力した文字がWikidataとPubChemへの検索に送られます。内蔵の分子を選ぶだけなら送られません。
- 声での入力は、ブラウザの音声認識機能を使います。このアプリは音声を保存しません。
- 訪問数の計測は、`src/config.js` の `analyticsToken` にCloudflare Web Analyticsのトークンを入れたときだけ有効になります。このrepoでは空で、計測しません。有効にすると、画面のプライバシー欄にもその旨が出ます。Cloudflareは、計測にCookieやlocalStorageなどの端末側の保存を使わず、IPアドレスやUser Agentで個人を識別（フィンガープリント）しないと説明しています（[Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/)）。送るのはPerformance APIによる表示時間などの計測値で、クエリ文字列は記録されません（[FAQ](https://developers.cloudflare.com/web-analytics/faq/)）。ビーコンは `https://static.cloudflareinsights.com/beacon.min.js` から読み込みます。

## 制約

- 一度開いたあとは、通信がなくても内蔵の62種を表示できます。手の認識に使うファイル（約23MB）は、初めて「手で動かす」を押したときに読み込みます。
- 内蔵にない名前はWikidataとPubChemで探します。この検索では、入力した文字（CIDで探すときは番号）が両サービスへ送られます。立体構造のデータがない物質（塩、金属を含む化合物、大きな分子など）は表示できません。
- 球の大きさと色は見やすさを優先した模型です。

## データとライセンス

内蔵する分子の構造・分子式・分子量は [PubChem](https://pubchem.ncbi.nlm.nih.gov/) から取得しました。フラーレンC60の座標は計算で生成しています。フマル酸は[CID 444972](https://pubchem.ncbi.nlm.nih.gov/compound/444972)の立体配置を指定したSMILESからRDKitで座標を計算しました。2026年12月12日に取得した3Dデータでは、2つのカルボキシ基がマレイン酸と同じ側にあったためです。

内蔵にない名前を探すときは、実行時にWikidataとPubChemへ問い合わせます。

| 出典 | 使うもの | 利用条件 |
|---|---|---|
| [Wikidata](https://www.wikidata.org/) | 名前から PubChem CID（P662）を引く | 構造化データ（主要名前空間・Property・Lexeme・EntitySchema）はCC0（パブリックドメイン）。出典：[Wikidata:Licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) |
| [PubChem](https://pubchem.ncbi.nlm.nih.gov/) | 3D構造・分子式・分子量・IUPAC名 | NCBIは「データの利用と配布に制限を設けない」としています。ただし個々のデータは提供者が権利を主張している場合があり、利用者は権利者の条件に従う必要があります。NLMの出典表示の依頼もあります。出典：[NCBI Policies and Disclaimers](https://www.ncbi.nlm.nih.gov/home/about/policies/) |

PubChemのデータ利用・引用の案内ページ（pubchem.ncbi.nlm.nih.gov/docs/citation-guidelines）は、取得時に本文を読めませんでした。上の表はNCBIの方針ページの記述によるものです。

コードはISCライセンスです。同梱しているthree.js、MediaPipe Tasks Vision、qrcode-generatorのライセンスは `public/licenses.txt` にあります。
