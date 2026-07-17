# El Pase Más Largo · Argentina 2026

[English](#english) · [中文](#中文)

A story-driven 3D globe for Argentina's 2026 World Cup squad. Pick a player and send a football along the globe from their birthplace to their club city.

围绕阿根廷国家队 2026 世界杯 26 人名单制作的 3D 地球叙事网站。选择球员后，足球会沿球面弧线从出生城市“长传”到俱乐部城市。

## Demo · 演示视频

![A short replay of Lionel Messi's Rosario-to-Miami route](docs/media/long-pass-demo.gif)

## Screenshots · 截图

| Desktop route view · 桌面端路线视图 | Mobile route view · 移动端路线视图 |
| --- | --- |
| ![Desktop: Messi's route from Rosario to Miami](docs/media/desktop-route.png) | ![Mobile: Messi's interactive route](docs/media/mobile-route.png) |

<a id="english"></a>

## English

### Highlights

- Explore a rotatable, zoomable WebGL globe with birthplace and club markers.
- Start with Lionel Messi's Rosario → Miami route, then choose any of the 26 players from the bench, map, or accessible roster.
- Scrub the **Long Pass** timeline with a pointer or keyboard to control the ball's journey.
- Filter map markers by all locations, birthplaces, or clubs; use the camera controls to zoom or return to Argentina.
- Works responsively on desktop and mobile, with reduced-motion support and a non-WebGL fallback.

### Stack

- React 19 + TypeScript + Vite
- `react-globe.gl` / Three.js for the globe
- Vitest + Testing Library for UI and data checks

### Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

### Quality checks

```bash
npm run lint
npm test
npm run build
```

### Data and image attribution

- Squad, shirt numbers, and status are based on FIFA squad information; club presentation was checked against the AFA World Cup match squad.
- Data is frozen at `2026-07-15`. Birthplace and club coordinates use city centres, and the app makes no runtime map or football-data API calls.
- Borders are bundled from Natural Earth / World Atlas.
- The 26 official 2026 World Cup player portraits are stored locally in `public/portraits`, sourced from the FIFA Argentina squad API / FIFA Digital Hub, and credited to FIFA.
- Portraits are shown for non-commercial fan-site presentation under [FIFA Terms of Service §6.4](https://www.fifa.com/terms-of-service), with attribution and no implied endorsement. Commercial use requires separate permission.

This is an unofficial fan-made data visualisation and is not affiliated with FIFA or the Argentine Football Association.

<a id="中文"></a>

## 中文

### 功能亮点

- 可拖动旋转、滚轮或双指缩放的 WebGL 3D 地球，并标出球员出生地与俱乐部城市。
- 默认从 Lionel Messi 的 **Rosario → Miami** 路线开球；也可从替补席、地图地点或无障碍的 26 人名单选择任意球员。
- 通过鼠标或键盘操控“**长传回放**”进度条，让足球沿球面路线前进、暂停或重新播放。
- 可按“全部 / 出生地 / 俱乐部”筛选地点，并使用镜头控件放大、缩小或回到阿根廷。
- 同时适配桌面端和移动端，并支持减少动态效果与非 WebGL 降级展示。

### 技术栈

- React 19 + TypeScript + Vite
- `react-globe.gl` / Three.js 负责 3D 地球渲染
- Vitest + Testing Library 覆盖数据与界面交互检查

### 本地运行

```bash
npm install
npm run dev
```

打开 Vite 输出的本地地址（通常为 `http://localhost:5173`）。

### 生产检查

```bash
npm run lint
npm test
npm run build
```

### 数据与素材说明

- 名单、号码与参赛状态以 FIFA 阵容信息为基础；俱乐部展示按 AFA 世界杯比赛名单核对。
- 数据冻结于 `2026-07-15`。出生地与俱乐部坐标使用城市中心点；运行时不调用地图或足球数据 API。
- 国界来自 Natural Earth / World Atlas，并随构建产物本地打包。
- 26 张 2026 世界杯官方定妆照保存在 `public/portraits`，来源为 FIFA Argentina squad API / FIFA Digital Hub，版权归 FIFA。
- 定妆照按 [FIFA Terms of Service §6.4](https://www.fifa.com/terms-of-service) 的非商业网页展示条件使用，保留署名与回链，且不暗示 FIFA 背书；商业使用需另行取得许可。

这是一个非官方球迷数据可视化项目，与 FIFA 或阿根廷足球协会没有隶属关系。
