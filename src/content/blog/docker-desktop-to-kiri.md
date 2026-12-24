---
title: 从 Docker Desktop 迁移到 Kiri：Linux 上的轻量替代
description: >-
  在 Ubuntu 上把四个长期运行的容器从 Docker Desktop 迁移到 Rust 写的 Kiri：无虚拟机、原生内核运行，记录 save/load
  迁移、容器重建、补丁镜像固化和彻底删除 Docker Desktop 的全过程，顺带安利好友推荐的 oxker 终端容器管理。
pubDate: 2026-12-24T12:13
image: https://img.131714.xyz/file/blog/Article/kiri/el1FFjHL.webp
draft: false
tags:
  - Kiri
  - oxker
  - Docker
categories:
  - Course
---
## 为什么换

Docker Desktop 在 Linux 上其实有点尴尬：它跑一个虚拟机来托管容器，占用不小，启动也慢。我这台 Ubuntu 机器上日常跑着 OpenList、Meting API、ddns-go、cloudflared 四个容器，都是长期运行的服务，为这点负载养一个 VM 不划算。

Kiri 是最近出现的一个 Rust 写的 Docker Desktop 替代品，兼容 Docker Engine API。关键区别是：在 Linux 上它不跑虚拟机，直接用宿主机内核，通过 systemd 服务运行，socket 在 `/run/kiri/docker.sock`，并提供一个名为 `kiri` 的 docker context。也就是说，现有的 `docker`、`docker compose` 命令基本无感切换。

![kiri01](https://img.131714.xyz/file/blog/Article/kiri/LBK2Sq7v.webp)

## 安装

Linux 版有两个包：`kiri` 是引擎本体（自带 docker CLI、Compose、buildx），`kiri-ui` 是可选的桌面窗口。我两个都装了：

```bash
sudo apt install ./kiri_0.3.4_amd64.deb ./kiri-ui_0.3.4_amd64.deb
sudo kiri host-access $USER
```

第二条把当前用户加入 `kiri` 组，这样不用 sudo 就能用 docker 命令。注意这个组等同 root 权限，和原来的 `docker` 组一样，自己的机器没问题，别乱加人。

装完 `kiri doctor` 检查一遍，全绿就可以迁移了。

![kiri02](https://img.131714.xyz/file/blog/Article/kiri/youHBYMD.webp)

## 迁移：save/load + 重建容器

先说一个坑：`kiri import` 一键导入只支持 macOS 和 Windows，Linux 上要手动迁。思路不复杂：

1. **镜像**：在 Docker Desktop 的 context 下 `docker save` 全部镜像，切换到 kiri context 后 `docker load`。我这边 6 个镜像约 3.7GB，一次过。
2. **数据卷**：两个孤儿卷用 tar 打包恢复。实际上我的容器数据都在 bind mount 目录里（`~/openlist/data` 等），这部分天然不用动，容器重建后挂回去就行。
3. **容器**：按原来的参数逐个重建——镜像、端口、挂载、环境变量、重启策略。有 compose 文件的（OpenList）直接 `docker compose up -d`，其余用 `docker run` 还原。ddns-go 和 cloudflared 用 host 网络，照原样。
4. **切换**：停掉 Docker Desktop 里的旧容器（重启策略改成 `no` 防自启），启动 Kiri 里的新容器，逐个验证服务：OpenList 和 Meting 返回 200、歌单 API 能拉到歌、ddns-go 跳转正常、cloudflared 隧道重新注册。

有个细节值得提：我的 meting 容器里有一个手动改过的补丁（歌单上限从 200 改到 1000），改在容器可写层里，删容器就没了。迁移前先 `docker commit` 把它固化成 `meting-api:patched` 镜像，再迁移，新容器直接用这个镜像，补丁就保住了。**凡是容器里手改过东西的，迁移前先 commit，这是最容易翻车的地方。**

![kiri03](https://img.131714.xyz/file/blog/Article/kiri/ZpBCRmRC.webp)

## 删除 Docker Desktop

迁移验证通过后，我把 Docker Desktop 彻底删了：purge 掉 `docker-desktop` 及 docker-ce 的 CLI/compose/buildx 插件，删 apt 源和 keyring，删 `docker` 组，再清掉 `~/.docker/desktop` 目录——光这个就 18GB。最后用 alternatives 把 `docker` 命令指向 Kiri 自带的 CLI，`~/.docker/config.json` 里默认 context 设为 `kiri`。

删完磁盘可用空间从 36G 变成 57G，四个容器无感运行，原来的脚本（包括一个用 docker 跑的自动化工具）直接可用。

## 顺带安利：oxker 终端容器管理

迁移完有个好友推荐了 [oxker](https://github.com/mrjackwills/oxker)，一个终端里的 Docker 容器管理 TUI。它默认连 `/var/run/docker.sock`，而 Kiri 正好把这个路径软链到了自己的 socket，所以装上直接运行 `oxker` 就能看到全部容器，状态、CPU、内存、日志一目了然，也能启动、停止、重启、进容器 exec，不用任何配置。

我装的是免 sudo 的 tar.gz 版，放到 `~/.local/bin/oxker`。进去按 `h` 看快捷键，方向键选容器；只想看不想误操作可以用 `oxker --read-only`。对长期跑几个服务、又不想开网页版面板的人来说，这个正合适。

![kiri04](https://img.131714.xyz/file/blog/Article/kiri/AX6vNmim.webp)

## 总结

- Linux 上 Kiri 是真·原生运行，没有 VM，资源占用明显更低
- 迁移成本主要在手动重建容器，bind mount 的数据不用动
- 容器内手改过的文件，迁移前务必 `docker commit`
- 镜像加速源要手动迁移
- 迁完建议把 Docker Desktop 删干净，避免两套 context 并存混乱
- 容器管理可以试试好友推荐的 oxker，终端 TUI，零配置连 Kiri

目前四个容器在 Kiri 上稳定运行，日常 `docker ps`、`docker compose` 和以前没有任何区别。如果你也在 Linux 上用 Docker Desktop 跑几个长期服务，值得试试。

---
