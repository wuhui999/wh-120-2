# 地方志资料征集平台

Local Chronicles Collection System - 服务于地方志编纂工作全流程的资料征集与管理平台。

## 项目简介

本平台是为地方志编纂机构设计的专业资料征集与管理系统，支持群众投稿、资料分类、编纂摘录、专家审稿、版本修订和引用来源管理等全流程功能。采用"新中式"设计风格，体现地方志的历史厚重感与专业性。

## 技术栈

### 前端
- **框架**: React 18 + TypeScript
- **构建工具**: Vite 6
- **状态管理**: Zustand
- **路由**: React Router v7
- **样式**: TailwindCSS 3
- **图标**: Lucide React
- **HTTP客户端**: Axios

### 后端
- **框架**: Express.js 4 + TypeScript
- **数据库**: SQLite3 + Knex.js ORM
- **认证**: JWT Token
- **密码加密**: bcryptjs
- **文件上传**: Multer

### 数据库设计
8个核心数据表：
- `users` - 用户表
- `materials` - 资料表
- `attachments` - 附件表
- `chapters` - 章节表
- `citations` - 引用表
- `review_records` - 审稿记录表
- `version_snapshots` - 版本快照表
- `authorizations` - 授权表

## 核心功能

### 1. 用户体系
- **投稿人**: 提交资料、管理自己的投稿
- **编纂员**: 资料审核、章节编纂、资料摘录、版本管理
- **专家**: 审稿、批注、版本查看
- **管理员**: 全功能权限、用户管理、授权管理

### 2. 资料模块
- **状态流转**: 草稿 → 待初审 → 待编纂 → 已采用 / 已退回 / 受限使用
- **资料类型**: 老照片、口述文本、族谱摘录、地名变迁、文献资料、其他
- **多维度检索**: 按乡镇、年代、主题、审核状态筛选

### 3. 编纂工作台
- 章节树结构管理
- 富文本内容编辑
- 资料摘录与自动引用关联
- 引用来源完整保留

### 4. 审稿模块
- 专家在线批注
- 审稿操作：通过、退回、要求补证
- 退回必须填写意见
- 审稿历史完整保留

### 5. 版本模块
- 章节发布自动生成版本快照
- 版本差异可视化对比
- 版本历史完整记录
- 支持版本回滚参考

### 6. 授权模块
- 授权范围管理（公开、内部、受限）
- 使用限制配置
- 到期提醒（30天内到期）
- 授权状态与资料关联

### 7. 引用追踪
- 章节内容引用资料必须保留来源
- 自动关联授权信息
- 引用位置记录
- 支持反向查询（资料被哪些章节引用）

## 快速开始

### 环境要求
- Node.js >= 18.0.0
- npm >= 9.0.0

### 安装依赖

```bash
npm install
```

### 数据库初始化

```bash
npm run init-db
```

该命令会：
1. 创建数据库表结构
2. 初始化测试数据

### 启动开发服务

#### 方式一：同时启动前后端（推荐）
```bash
npm run dev
```

#### 方式二：分别启动
```bash
# 启动后端服务 (端口 3001)
npm run server:dev

# 启动前端服务 (端口 5173)
npm run client:dev
```

### 访问应用
- 前端地址: http://localhost:5173
- 后端API: http://localhost:3001

## 测试账号

系统预置4个测试账号，密码均为 `{username}123`：

| 用户名 | 密码 | 角色 | 权限 |
|--------|------|------|------|
| admin | admin123 | 系统管理员 | 全部功能 |
| compiler | compiler123 | 编纂员 | 投稿、审核、编纂、版本 |
| expert | expert123 | 专家 | 审稿、查看版本 |
| contributor | contributor123 | 投稿人 | 投稿、查看资料库 |

## 项目结构

```
.
├── api/                      # 后端代码
│   ├── middleware/           # 中间件
│   │   └── auth.ts          # 认证授权中间件
│   ├── routes/               # 路由
│   │   ├── auth.ts          # 认证接口
│   │   ├── materials.ts     # 资料接口
│   │   ├── chapters.ts      # 章节接口
│   │   ├── citations.ts     # 引用接口
│   │   ├── reviews.ts       # 审稿接口
│   │   ├── versions.ts      # 版本接口
│   │   ├── authorizations.ts # 授权接口
│   │   └── users.ts         # 用户接口
│   ├── app.ts               # 应用入口
│   ├── server.ts            # 服务器启动
│   └── db.ts                # 数据库连接
├── src/                      # 前端代码
│   ├── api/                 # API封装
│   ├── components/          # 通用组件
│   ├── pages/               # 页面组件
│   ├── store/               # 状态管理
│   ├── utils/               # 工具函数
│   ├── App.tsx              # 应用入口
│   └── main.tsx             # 渲染入口
├── shared/                   # 共享类型定义
│   └── types.ts             # TypeScript类型
├── migrations/               # 数据库迁移
├── seeds/                    # 种子数据
├── scripts/                  # 工具脚本
├── uploads/                  # 上传文件目录
└── knexfile.ts              # Knex配置
```

## 核心业务流程

### 资料投稿流程
1. 投稿人填写资料表单（标题、类型、年代、地点、来源、内容）
2. 上传附件（老照片、文档等）
3. 签署授权声明
4. 提交审核（状态变为"待初审"）或保存草稿

### 资料审核流程
1. 编纂员/管理员审核资料
2. 审核通过 → 状态变为"待编纂"
3. 审核不通过 → 状态变为"已退回"，填写退回意见
4. 特殊资料 → 设置为"受限使用"

### 编纂流程
1. 编纂员在章节树中选择或创建章节
2. 浏览待编纂资料
3. 选中资料中的文字进行摘录
4. 系统自动创建引用记录，关联资料来源和授权信息
5. 保存草稿或提交审稿

### 审稿流程
1. 专家查看待审稿章节列表
2. 阅读章节内容和引用来源
3. 填写审稿意见和批注
4. 选择审稿结果：
   - **通过**: 章节状态变为"已发布"，自动创建版本快照
   - **退回**: 章节状态变为"已退回"，必须填写退回意见
   - **需要补证**: 章节状态保持"待审稿"，要求补充资料

### 版本管理
1. 每次章节审稿通过后自动生成版本快照
2. 版本号自动递增（1.0 → 1.1 → 1.2...）
3. 支持选择两个版本进行差异对比
4. 差异高亮显示（新增绿色、删除红色）

## API接口文档

### 认证接口
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册
- `GET /api/auth/me` - 获取当前用户

### 资料接口
- `GET /api/materials` - 获取资料列表（支持筛选）
- `GET /api/materials/:id` - 获取资料详情
- `POST /api/materials` - 创建资料（支持文件上传）
- `PUT /api/materials/:id` - 更新资料
- `PATCH /api/materials/:id/status` - 更新资料状态
- `DELETE /api/materials/:id` - 删除资料

### 章节接口
- `GET /api/chapters` - 获取章节列表（支持树形结构）
- `GET /api/chapters/:id` - 获取章节详情
- `POST /api/chapters` - 创建章节
- `PUT /api/chapters/:id` - 更新章节
- `POST /api/chapters/:id/submit` - 提交审稿
- `DELETE /api/chapters/:id` - 删除章节

### 引用接口
- `GET /api/citations` - 获取引用列表
- `POST /api/citations` - 创建引用
- `DELETE /api/citations/:id` - 删除引用

### 审稿接口
- `GET /api/reviews` - 获取审稿记录
- `POST /api/reviews` - 提交审稿意见
- `GET /api/reviews/:id` - 获取审稿详情

### 版本接口
- `GET /api/versions` - 获取版本列表
- `GET /api/versions/:id` - 获取版本详情
- `GET /api/versions/compare/:oldId/:newId` - 版本对比
- `POST /api/versions/publish/:chapterId` - 手动发布版本

### 授权接口
- `GET /api/authorizations` - 获取授权列表
- `GET /api/authorizations/:id` - 获取授权详情
- `POST /api/authorizations` - 创建授权
- `PUT /api/authorizations/:id` - 更新授权
- `DELETE /api/authorizations/:id` - 删除授权

### 用户接口
- `GET /api/users` - 获取用户列表（管理员）
- `POST /api/users` - 创建用户（管理员）
- `PUT /api/users/:id` - 更新用户（管理员）
- `DELETE /api/users/:id` - 删除用户（管理员）

## 设计规范

### 视觉设计（新中式风格）
- **主色调**: 朱砂红 `#B23A48`、赭石 `#8B2500`
- **背景色**: 宣纸米 `#F5F0E6`、浅米色 `#FBF5E6`
- **边框色**: 浅棕 `#D4C5A9`
- **文字色**: 墨色 `#2C1810`
- **字体**: 系统默认字体，标题加粗

### 交互规范
- 所有表单必填项标注红色星号
- 操作前确认（删除、退回等重要操作）
- 加载状态显示
- 操作成功/失败提示
- 表单实时验证

## 部署说明

### 生产环境构建
```bash
npm run build
```

### 启动生产服务
```bash
# 编译TypeScript
tsc -b

# 启动后端
node dist/api/server.js

# 或使用PM2
pm2 start dist/api/server.js --name local-chronicles
```

### Nginx配置示例
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/dist/client;
        try_files $uri $uri/ /index.html;
    }

    # 后端API代理
    location /api {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # 上传文件
    location /uploads {
        alias /path/to/uploads;
    }
}
```

## 常见问题

### Q: 数据库文件在哪里？
A: SQLite数据库文件位于 `./data/local_chronicles.db`

### Q: 上传的文件存在哪里？
A: 上传的附件存储在 `./uploads/` 目录下，按日期分子目录

### Q: 如何重置数据库？
A: 删除 `./data/local_chronicles.db` 文件，然后重新运行 `npm run init-db`

### Q: JWT Token有效期是多久？
A: 默认7天，可以在 `api/middleware/auth.ts` 中修改 `expiresIn` 参数

### Q: 如何修改端口？
A: 在 `.env` 文件中设置 `PORT` 参数修改后端端口，前端端口在 `vite.config.ts` 中修改

## 许可证

© 2024 地方志编纂委员会 版权所有

---

**以史为鉴 · 存史资政 · 教化育人**
