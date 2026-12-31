---
title: PostgreSQL 初体验
description: 简单的记录下PostgreSQL初次体验
pubDate: 2026-12-29T12:42
image: https://img.131714.xyz/file/blog/Article/postgresql-first/3IP0qfPx.webp
draft: false
tags:
  - PostgreSQL
  - DataBase
---
最近了解到 `PostgreSQL`，听说它是数据库界的「六边形战士」，于是想上手试一下。`苹果、Instagram、Spotify、Reddit` 这些大厂都在用，社区生态和扩展也很丰富——`JSON、全文搜索、PostGIS、pgvector`，想要的功能基本都有现成扩展，一个库能顶好几个。缺点是版本更新比较勤，大版本升级要做数据迁移，不过每个大版本维护五年，不用追新。

说干就干，用 `Docker` 跑一个玩玩，记录一下过程。

![PostgreSQL.webp](https://img.131714.xyz/file/blog/Article/postgresql-first/FxEFnNtU.webp)

## 用 Docker 装，图个干净

我不想往系统里装一堆东西，直接用 `Docker`，删的时候也方便。

1. 先拉镜像：

```bash
docker pull postgres:latest
```

2. 启动容器：

```bash
docker run -d \
  --name postgres \
  -e POSTGRES_PASSWORD=mysecretpassword \
  -p 5432:5432 \
  -v pgdata:/var/lib/postgresql \
  postgres
```

3. 查看容器运行状态：

```bash
docker ps
docker logs postgres
```

日志里出现 `ready to accept connections` 就说明好了。

> 小插曲：我一开始在电脑终端里敲 `psql`，提示找不到命令。后来才搞明白，`psql` 是装在容器里面的，宿主机上没有。想用命令行得进容器里用，或者自己装个客户端。

## 用连接工具连上看看

![vscode.webp](https://img.131714.xyz/file/blog/Article/postgresql-first/i7VWQ7Pk.webp)

连接工具方面，我比较喜欢 `TUI` 那种在终端里干活的风格，所以没装 `DBeaver` 这类独立的图形化工具，而是选了更接近这种风格的 `VS Code` 扩展——编辑器、终端、数据库都在一个窗口里，不用来回切。新建连接，填上：

- 主机：`localhost`
- 端口：`5432`
- 数据库：`postgres`
- 用户名：`postgres`
- 密码：刚才设的 `mysecretpassword`

连上之后左边就能看到数据库和表，点开就能看数据，写 SQL 也能直接在 VS Code 里执行，挺顺手的。

## 随手试几条命令

1. 进容器里的 `psql`：

```bash
docker exec -it postgres psql -U postgres
```

几个常用的小命令：`\l` 看有哪些数据库，`\dt` 看有哪些表，`\d 表名` 看表结构，`\q` 退出。

2. 尝试最基本的增删改查：

```sql
-- 建一张表
CREATE TABLE users (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL,
  email text
);

-- 插一条数据
INSERT INTO users (name, email) VALUES ('张三', 'zhangsan@example.com');

-- 查出来看看
SELECT * FROM users;

-- 改一下，再删掉
UPDATE users SET email = 'new@example.com' WHERE id = 1;
DELETE FROM users WHERE id = 1;
```

> 注意 `SQL` 后面要加分号，不然它会一直等你输入。

用下来感觉语法和 `MySQL` 很接近，建表、增删改查这些基本不用重新学。区别主要在一些细节上：字符串只能用单引号（双引号是给字段名用的），自增主键不写 `AUTO_INCREMENT`，布尔值是正经的 `true/false`。从 `MySQL` 转过来适应起来没什么压力。   当然还需要注意的是`PG`的扩展。

容器本身的管理也就几条：

```bash
docker stop postgres
docker start postgres
docker restart postgres
docker rm -f postgres
```

备份数据的话一条命令搞定。默认导出的是纯 SQL 文本，后缀用 .sql，恢复时直接喂给 psql：

```bash
docker exec postgres pg_dump -U postgres postgres > backup.sql
```

```bash
docker exec -i postgres psql -U postgres -d postgres < backup.sql
```

还有一种是加 `-Fc` 导出的自定义格式，后缀习惯写 `.dump`，体积更小，还能只恢复其中一张表，不过恢复要用 `pg_restore`，不能直接喂给 `psql`：

```bash
docker exec postgres pg_dump -U postgres -Fc postgres > backup.dump
```

```bash
docker exec -i postgres pg_restore -U postgres -d postgres < backup.dump
```

## 写在最后

整个过程比想象中简单，拉镜像、起容器、连接工具填几个框，几分钟就跑起来了。

目前还只是装好试了试皮毛，它那些被夸上天的功能——`JSONB`、各种索引、扩展——都还没碰。后面慢慢玩，玩到有意思的再继续记。