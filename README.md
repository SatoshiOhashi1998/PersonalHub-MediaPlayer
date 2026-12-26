# PersonalHub-MediaPlayer

PersonalHub と連携して、ローカルメディアおよび YouTube 動画をブラウザ上で閲覧・再生する React アプリケーションです。

## 主な機能

- ローカル動画・音声ライブラリの閲覧、検索
- プレイリストの閲覧・操作
- 動画・音声の再生画面
- YouTube 動画の再生と関連コメントの表示・操作
- ミニプレイヤーなどの再生 UI
- PC・スマートフォンに対応したレイアウトとサイドバー

## 画面構成

| URL | 内容 |
|---|---|
| `/` | メディアライブラリ |
| `/watch` | 動画・音声の再生画面 |
| `/playlists` | プレイリスト一覧 |
| `/playlists/:playlistId` | プレイリスト詳細 |

## 技術構成

- React 19 / Vite
- React Router
- Zustand
- Axios
- React Player
- React Markdown / remark-gfm

## PersonalHub との連携

本アプリケーションはフロントエンド単体でデータを永続化せず、PersonalHub の Flask API と通信します。PersonalHub の開発環境では Flask サーバーをポート 5000 で起動し、通常は次のパスで配信します。

```text
http://localhost:5000/react/MediaPlayer/
```

API の接続先は PersonalHub 側のルーティングや Vite の開発用 proxy 設定と合わせてください。API サーバーが起動していない場合、一部の画面・操作は利用できません。

## 開発環境

Node.js と npm を用意し、リポジトリのルートで実行します。

```bash
npm install
npm run dev
```

本番用ビルドと lint:

```bash
npm run build
npm run lint
```

ビルド成果物は Vite の設定に従って出力されます。PersonalHub で利用する場合は、PersonalHub 側の React 配信先に配置してください。

## ディレクトリ構成

```text
src/
├── app/          # アプリケーション本体・ルーティング
├── components/   # 共通 UI
├── domain/       # ドメイン関連の型・ロジック
├── features/     # library / watch / playlists などの機能
├── services/     # API 通信など
├── stores/       # Zustand による状態管理
└── utils/        # 共通ユーティリティ
```

## 開発方針

- 画面・機能ごとの責務を `features/` 以下に分離する
- API 通信は `services/` に集約する
- 共有状態は `stores/` で管理する
- PersonalHub 側の API 仕様との整合性を保つ
- UI 変更時は PC・スマートフォン双方で表示を確認する

## 関連プロジェクト

- [PersonalHub](https://github.com/SatoshiOhashi1998/PersonalHub) — Flask API・メディア管理バックエンド
- [PersonalHub-DataManager](https://github.com/SatoshiOhashi1998/PersonalHub-DataManager) — データ管理 UI
