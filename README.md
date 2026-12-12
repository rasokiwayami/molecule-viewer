# てのひら分子

[カフェインを開く](https://rasokiwayami.github.io/molecule-viewer/?m=caffeine)と、五角形と六角形の輪が一辺を共有する様子を、向きを変えながら見られます。高校化学から大学初年次の化学向けの立体模型です。無料で、登録は要りません。

## 分子を選んで回す

1. 一覧から選ぶか、名前を入力してEnterを押します。内蔵の62種のうち、高校化学に関係する22種は「高校化学」で絞れます。PubChemの番号（`2519`、`CID 2519`、`cid:2519`）でも選べます。
2. ドラッグか指1本で回転し、ホイールか指2本で拡大します。原子を押すと元素名が出ます。ダブルクリックで向きと大きさが戻ります。球の大きさと色は見やすさを優先しています。
3. 「手で動かす」でカメラを許可すると、片手でつまんで回転、両手でつまんで拡大できます。QRボタンで同じ分子をスマホで開けます。

キー操作は `←` と `→` で前後の分子、`/` で名前の入力、`H` で手の操作の開始・終了です。

## 通信とプライバシー

- **内蔵の分子**を選ぶとき、外部検索は行いません。最初の読み込みとオフライン保存が済むと、通信がなくても62種を表示できます。`?m=water` で水、`?m=2519` と `?m=cid-2519` でカフェインを開けます。
- **内蔵にない分子**を探すときは通信します。番号ならPubChemに番号を送ります。英数字などの名前はまずPubChemで検索します。日本語の名前やPubChemで見つからない名前はWikidataで番号を探し、PubChemから構造を取得します。立体構造のデータがない物質は表示できません。[検索処理](src/catalog.js)
- **カメラ**の映像は端末内だけで処理し、送信も保存もしません。通常は初めてカメラを許可した後に、このサイトから手の検出用ファイルを読み込みます。**音声入力**は対応ブラウザの音声認識を使います。このアプリは音声を保存しません。
- **訪問計測**は[設定](src/config.js)の `analyticsToken` が空のため無効です。トークンを設定して本番用にビルドすると、[Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/)のスクリプトを読み込み、プライバシー欄にも表示します。[計測の実装](src/analytics.js)と[提供元のFAQ](https://developers.cloudflare.com/web-analytics/faq/)を確認できます。

## 別のページに埋め込む

`?embed=1` で分子・一覧・カメラボタンに絞った表示になります。枠内のドラッグは回転に使うので、親ページは枠の外でスクロールできるようにします。

- 手の検出が使える環境では、データ節約がオフのときに限り、表示の約2.5秒後に3ファイルを先読みします。同梱の3ファイルは合計約22.8MBです。実際の通信量は圧縮やキャッシュで変わります。[読み込み処理](src/main.js)
- カメラをオンにすると、手を映す、つまんで回す、両手で広げる、の順に案内します。親ページには `postMessage` で `source: 'molecule-viewer'` と、カメラの状態（`hands`）か案内の終了（`guide: 'done'`）を送ります。[案内の実装](src/guide.js)

## 手元で確かめる

[ソースコード](https://github.com/rasokiwayami/molecule-viewer)を用意し、Node.js 22以上で実行します。

```sh
npm ci
npm test
npm run build
npm run e2e
```

通し試験はビルド後の `dist/` とPlaywright用のChromiumを使います。開発中は `./node_modules/.bin/vite --host 127.0.0.1` で起動できます。静的配信には `dist/` を使います。カメラとオフライン保存にはHTTPSか手元のlocalhostが必要です。

- 分子の取得は [fetch_molecules.py](scripts/fetch_molecules.py) を使います。取得済みの分子を取り直す場合は `--all` を指定します。フマル酸の座標はその際も保持します。再生成には `uv run scripts/make_fumaric.py` を使います。フラーレンの生成には [make_fullerene.py](scripts/make_fullerene.py) を使います。
- [分子の説明](src/blurbs.js)、[形の見どころ](src/notes.js)、[対象者の案内と手の認識のしきい値](src/config.js)はそれぞれ別の場所で編集します。

## データとライセンス

内蔵する分子の構造・分子式・分子量は [PubChem](https://pubchem.ncbi.nlm.nih.gov/) から取得しました。フラーレンC60の座標は計算で生成しています。フマル酸は[CID 444972](https://pubchem.ncbi.nlm.nih.gov/compound/444972)の立体配置を指定したSMILESからRDKitで座標を計算しました。2026年12月12日に取得した3Dデータでは、2つのカルボキシ基がマレイン酸と同じ側にあったためです。

| 出典 | 使うもの | 利用条件 |
|---|---|---|
| [Wikidata](https://www.wikidata.org/) | 名前から PubChem CID（P662）を引く | 構造化データ（主要名前空間・Property・Lexeme・EntitySchema）はCC0（パブリックドメイン）。出典：[Wikidata:Licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) |
| [PubChem](https://pubchem.ncbi.nlm.nih.gov/) | 3D構造・分子式・分子量・IUPAC名 | NCBIは「データの利用と配布に制限を設けない」としています。ただし個々のデータは提供者が権利を主張している場合があり、利用者は権利者の条件に従う必要があります。NLMの出典表示の依頼もあります。出典：[NCBI Policies and Disclaimers](https://www.ncbi.nlm.nih.gov/home/about/policies/) |

PubChemのデータ利用・引用の案内ページ（pubchem.ncbi.nlm.nih.gov/docs/citation-guidelines）は、取得時に本文を読めませんでした。上の表はNCBIの方針ページの記述によるものです。

コードはISCライセンスです。同梱しているthree.js、MediaPipe Tasks Vision、qrcode-generatorのライセンスは [public/licenses.txt](public/licenses.txt) にあります。
