# PACIFIC FLIGHT 180 — Unity移植メモ（iOS前提）

HTML版 v2.0（2026-12-09）からUnityへ移すためのメモ。
**HTMLは「仕様の正本」として使う。見た目（Canvas描画）は移植しない。Unityで作り直す。**

---

## 1. Unityへそのまま持っていくもの

| 持っていくもの | HTML側の場所 | Unity側の受け皿 |
|---|---|---|
| 数値（速度・可動範囲・反応・判定・得点・ランク） | `CFG` | `FlightConfig`（ScriptableObject） |
| 出現データ（102件・固定シード） | `buildTimeline()` → `pf180_data.json` | `SpawnTimeline`（JSONを読み込む） |
| 飛行状態と判定ロジック | `update()` / `resolve()` / `ellDist()` | `FlightSim.cs`（MonoBehaviourにしない純C#クラス） |
| 操作仕様（長押し・同時押し・スライド・解除条件） | 「3. 入力」 | `FlightInput.cs`（Input System） |
| 画面配置の考え方（左手＝上下、右手＝左右） | `layout()` | uGUI / UI Toolkit の配置 |

`pf180_data.json` は、ブラウザのコンソールで `PF180.exportJSON()` を実行しても取り出せる。

## 2. Unityで作り直すもの

- 操縦席（Blender）：窓枠・柱・計器盤・操縦桿。**画角はHTML版の縦画面に合わせる**（窓が上62%、計器盤が下）
- 旅客機（Blender）：胴体・主翼・エンジン・尾翼。塗装は紺＋金ラインのオリジナル
- 雲：HTMLは事前生成スプライト。Unityは**板ポリ＋雲テクスチャ数種の使い回し**から始める（ボリュームクラウドは重いので後回し）
- 海：URPのシンプルな水シェーダー（色の変化＋波の筋＋太陽の照り返し）
- 空の色：時間で朝→昼→夕方（`COL` のキー色をGradientに移す）

## 2b. v2.0で追加したもの（Unityで再現する対象）

| 要素 | HTML版の実装 | Unityでの置き換え |
|---|---|---|
| 旅の流れ | 離陸15秒 → 巡航150秒 → 着陸24秒（計189秒） | 3シーン or 1シーン内のステート |
| 離陸（ホノルル・朝） | Three.js：海上の滑走路、山並み、火口丘、ホテル群、ヤシ。VR後に▲長押しで機首上げ（+100） | Blenderの機体＋Terrain。カメラはCinemachine 3台（滑走路わき→追従→横の引き） |
| 着陸（羽田・夜） | 3°の進入角、突風、PAPI（白2赤2）で評価（最大+500）、接地の煙と逆噴射音 | 同じ数式を移植。滑走路灯・進入灯（流れる閃光）・PAPIはEmissive＋Bloom |
| 空・海 | 空＝ドーム型シェーダー（太陽・星・月）、海＝波の法線＋フレネル反射＋太陽のきらめき＋街明かりの映り込み | URPのSkybox＋水シェーダー（Shader Graph） |
| 仕上げ | 露光→ACESトーンマップ→彩度・コントラスト→グロー→周辺減光→粒子感 | URP Volume（Tonemapping ACES／Color Adjustments／Bloom／Vignette／Film Grain） |
| 時間の流れ | 旅全体の経過0〜1で朝→昼→夕焼け→夜（空・海・雲の色、星、月、機体の灯火） | DirectionalLightの角度＋Gradient |
| 操縦席 | 天井パネル、スタンバイコンパス、HUD（緑の記号）、MCP（SPD/HDG/ALT/V/S）、夜は計器の明かり | Blenderの操縦席モデル＋World Space Canvas |
| 効果音 | ターボファン（低音・轟音・ファン音・風）、雷（距離で遅れ）、雨、鳥の声と羽音、ヘリのローター（定位・ドップラー）、セスナのプロペラ | AudioSource（3D Sound）＋Doppler Level。音素材はHTML版から録音して使い回せる |
| BGM | 朝（ウクレレ風・F）、昼（巡航・D）、夜（エレピ・Am）をその場で合成し、時間帯でクロスフェード | mml-bgm-forgeでループWAV/OGGに書き出し、AudioMixerでクロスフェード |

## 3. 1つのシミュレーション、2つのカメラ

```
FlightSim（共通）  t / score / combo / px, py, pz / vx, vy, vz / bank / obstacles[id]
   ├─ CockpitView（縦）  前方カメラ。左右入力＝横移動＋バンク、上下＝高度
   └─ SideView（横）     横カメラの2.5D。左右入力＝前後移動、上下＝高度
```

- 画面を回しても `FlightSim` は同じものを使い続ける（時間・得点・障害物IDを引き継ぐ）
- 横画面の当たり判定は「左右のずれ < `SIDE_LANE`（1.1）」の物だけ。それ以外は奥／手前を通る物として薄く小さく表示
- 自分に向かってくる障害物（`aimed: true`）は、出現した瞬間の自機位置＋`dx`/`dy` に出す

## 4. 判定

- 物体は `z = 自機z + 120` に出て、秒速40で近づく（3秒で通過）
- 巡航は150秒、出現データは0〜144秒（輪20個）
- `z` が自機を通り過ぎた瞬間に1回だけ判定：楕円距離 `d = hypot(dx/rx, dy/ry)`
  - 輪：`d < 1` で通過（+100、連続ごとに+20、最大×10）
  - 障害物：`d < 1` 衝突（−150、積乱雲−200＋乱気流）／`d < 2.0` ニアミス（+50）
- ゲームオーバーなし。羽田に着陸→ランク（S 3600 / A 2600 / B 1600、着陸ボーナス込み）

## 5. iOS対応チェック（Unity側でやること）

| 項目 | 対応 |
|---|---|
| 画面の向き | `Screen.orientation = ScreenOrientation.AutoRotation`、縦・横（左右）を許可。向きが変わったらUIを組み替え、**入力をすべて解除** |
| セーフエリア | `Screen.safeArea` でHUD・操作パネルを内側に収める（ノッチ・ホームバー） |
| タッチ | Input System の EnhancedTouch。ボタンごとに指IDを持ち、長押し・2本指同時・同じ手の中のスライドに対応 |
| 指が外れた時 | ボタン外に出たら解除。`OnApplicationPause` / `OnApplicationFocus(false)` で全解除＋一時停止 |
| フレームレート | `Application.targetFrameRate = 60` |
| 描画 | URP（Mobile設定）。半透明の重なり・ポストエフェクトは最小、Profilerで実機計測してから雲を増やす |
| 音 | AudioSource（エンジン音ループ・輪のチャイム・風切り・衝撃）。iOSのサイレントスイッチでの挙動を確認 |
| 振動 | 衝突時のみ軽く（iOSはネイティブプラグインが必要。後回し可） |
| 文字 | 日本語フォント（Noto Sans JP等）をTMPで用意。最小14pt相当、ボタン記号は大きく |

## 6. HTML版で確認済み・未確認

確認済み
- ヘッドレスChrome（390×844／844×390）：2D巡航の朝→昼→夕焼け→夜、縦横切替、完走、エラー0（3Dなしの予備動作）
- Macの内蔵ブラウザ（実際のThree.js読み込み）：タイトル・離陸・着陸を縦（操縦席）と横（外から）で表示、コンソールエラー0

未確認
- **iPhone実機**での手触り・音・60fps・発熱
- 音とBGMの聞こえ方（耳での確認はしていない）
- 難しさの調整

## 7. 移植の順番（おすすめ）

1. `FlightConfig` と `pf180_data.json` を読み込み、`FlightSim` を純C#で移す（見た目は箱でOK）
2. 横画面（SideView）を先に作る：判定と難しさをHTMLと見比べやすい
3. 縦画面（CockpitView）：Blenderの操縦席を置き、カメラの画角を決める
4. 操作パネル（uGUI）とiOSの向き・セーフエリア
5. 雲・海・空の色・音を仕上げて、実機で計測
