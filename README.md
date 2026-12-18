# S-Quat Project

**S-Quat: Smart Quantification Tool for LA-ICP-MS**

LA-ICP-MS（laser ablation inductively coupled plasma mass spectrometry）の定量解析・データ処理に取り組む開発者のための、独立実装と共通検証のプロジェクトです。解析条件、共通の基準結果（Golden File）、途中データの交換仕様を公開します。

[プロジェクトサイト](https://yoshiakikon.github.io/S-Quat/) · [プログラム一覧](https://yoshiakikon.github.io/S-Quat/programs.html) · [Golden TRA](https://yoshiakikon.github.io/S-Quat/programs.html#golden) · [計算結果の照合](https://yoshiakikon.github.io/S-Quat/#demo) · [参加・提案・照合結果の報告](https://github.com/YoshiakiKON/S-Quat/issues)

![S-Quat Project — Smart Quantification Tool](title.webp)

## 開発は、自由に。検証は、みんなで。

S-Quat（スクワット）は、各自が独立して LA-ICP-MS 定量解析ソフトを開発する、ゆるやかな共同プロジェクトです。実装言語、画面、配布方法はそれぞれの開発者が選べます。ここで共有するのは、計算結果を比較するための**入力・条件・基準値・許容差**と、解析の途中で別のソフトに引き継ぐための**ファイル仕様**です。

## Golden TRA v1：合成スペクトル 50 件

[ZIP をダウンロード](https://yoshiakikon.github.io/S-Quat/golden-tra-v1.zip) · [読み方・チェックサム](https://yoshiakikon.github.io/S-Quat/programs.html#golden)

共通入力として使う合成データ（`synth_realistic`）です。NIST610・NIST612・BCR2G を検量線用、BIR1G・BHVO2G を未知試料として各 10 回、Si を内標準とする設定例です。各 CSV は冒頭 3 行が測定情報、4 行目が列名、続く 86 行が時間（秒）と 59 チャンネルのカウント数（スイープごと、cps ではありません）です。ノイズを含むため、定量結果は平均と不確かさを考慮して比較します。ZIP に正解濃度表は含みません。下の TRA-001 とは形式も用途も異なります。

## ブラウザで試す：TRA-001（仕様案 1）

1. サイトの「入力 CSV」を保存します。実測値ではなく、0〜60 秒の合成信号です。`run_id,time_s,29Si_cps,43Ca_cps,88Sr_cps` の順で、時刻は秒、信号強度は cps です。グラフのみ kcps 表示です。
2. 各同位体で `15 ≤ time_s < 45` の算術平均（150 点）から `0 ≤ time_s < 10` の算術平均（50 点）を引きます。外れ値棄却や途中の丸めは行いません。
3. 中間結果を下記の形式で保存し、サイトの「自分の CSV を照合」で選びます。同位体ごとに基準値との絶対差が 0.001 cps 以下であれば一致です。比較するのは表示用に丸める前の値です。
4. 読み込みだけを実装する場合は「Golden File」を入力例として使えます。次の処理に渡すときは、行番号ではなく測定 ID と同位体の組で識別してください。

```csv
run_id,isotope,net_cps
TRA-001,29Si,61893.96
TRA-001,43Ca,34673.82666666667
TRA-001,88Sr,16861.306666666667
```

UTF-8、カンマ区切り、引用符なし、改行は LF または CRLF。ヘッダーは上記の順で固定し、データ行は各同位体 1 行、順不同です。欠測・重複はこの例では受け付けません。照合はブラウザ内で完結します。これは実装間の比較であり、実測データの正確さや手法の妥当性を保証するものではありません。

## 参加方法

[プログラム提出フォーム](https://yoshiakikon.github.io/S-Quat/programs.html#submit) · [README のひな形](program-readme.txt) · [招待を申請する（公開）](https://github.com/YoshiakiKON/S-Quat/issues/new?template=submission-access.yml)

1. 初めての方は GitHub にログインし、招待申請の確認欄にチェックして送信します。投稿したアカウントに届いた招待を承諾してください。**招待申請とユーザー名は一般公開**です。連絡先、プログラムの詳細、ファイルを載せないでください。
2. サイトのフォームに **プログラム名・作者・連絡先**（メールアドレスまたは GitHub の `@ユーザー名`）を入力します。本体（Excel、EXE、ZIP）か GitHub リポジトリの URL の少なくとも一方を指定してください。両方の指定や、README・説明書の添付もできます。
3. ブラウザ内で提出用 ZIP（25 MB まで）を作り、保存します。この段階では送信されません。URL だけでの申請でも、入力内容を ZIP にまとめます。
4. 表示される非公開の窓口で ZIP を添付し、Issue を作成して提出します。再入力は不要です。運営と招待済みメンバー全員が添付内容を閲覧できます。**連絡先を含む提出用 ZIP は公開・再配布しないでください。**

招待の承認とプログラムの公開承認は別です。配布権限やブックの非表示シート・外部リンクなどを確認し、申請者の同意と運営の承認がそろった紹介文・配布物だけを手動で掲載します。連絡先は一覧には載せません。公開掲載は動作や計算結果の保証ではありません。

[Issues](https://github.com/YoshiakiKON/S-Quat/issues) で、関心のある処理や試したいことを教えてください。報告にはケース ID、アプリ名とバージョン、照合した段階、差があった項目と数値を添えると再現しやすくなります。未公開の測定データや個人情報は投稿しないでください。

別の補正や計算法も歓迎します。処理条件が異なる場合は既存の基準値を上書きせず、別のケースとして提案してください。

サイトはビルド不要です。`index.html` をブラウザで開くとローカルでも動作します。
