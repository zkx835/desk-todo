# Desk Todo · 留白

**[▶ 体验留白 · Try task board ↗](https://zkx835.github.io/desk-todo/)**

点击「试试这段示例」再选「整理待办」。网页版使用本地规则和浏览器存储，支持展示窗，不调用模型。请勿输入私密内容。

Try the sample and open a second display. The web edition uses browser storage and local rules, with no AI service or SQLite server.

A local task board that flags ambiguous deadlines and mirrors the list on a second display.

“周五晚上之前交报告”没有精确截止点。留白先把它放进待确认区，避免猜一个时间。主窗口整理任务，第二个窗口可拖到桌面小屏。

![Desk Todo · 留白 · local preview](docs/preview.png)

## 本地运行 / Run locally

Python 3.10+ · standard library · SQLite · HTML / JavaScript

```sh
python -m unittest -v
python server.py --open
```

在 http://127.0.0.1:8765 试试示例，检查「待确认」，再打开展示窗。可选模型需把 config.example.json 复制成 config.json，填写 base_url、api_key、model。启用后消息、时间和当前任务会发往该服务。

Try the built-in example at http://127.0.0.1:8765 and open the display window. Optionally copy config.example.json to config.json and supply an HTTPS Chat Completions endpoint, key and model. This sends messages, time and current tasks to the provider.

## How it works

The Python HTTP server parses common Chinese dates or calls an optional compatible model. SQLite stores revisions and a single undo snapshot. Two browser views poll the same state. The default mode uses offline rules.

## 验证范围 / Verification

已修复 Windows 下数据库连接释放问题。6 项测试通过，含模拟模型接口，已验证离线示例。

All six tests passed after fixing SQLite connection cleanup. The model adapter uses a mock in tests. The offline example ran locally.

## 已知限制与下一步 / Limits and next steps

时间按北京时间处理。没有系统级闹钟，未验证真实付费接口。下一步增加可选通知和备份恢复。

Times use UTC+8. Reminders are visual only. Live API calls were not tested. Next steps include opt-in notifications and backup import.

## 开发与来源 / Development and credits

本项目采用 AI 辅助开发。截图或视频帧来自本地运行，展示数据仅用于演示。

AI coding tools assisted development. The preview comes from a local run with demo content.

No third-party Python packages required. 保持仅本机访问。 Keep the server on loopback.
