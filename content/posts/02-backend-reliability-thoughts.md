---
slug: backend-reliability-thoughts
date: 2026-12-20
title: 后端开发里的三个“看起来小、线上很致命”的边界
titleEn: Three Small Backend Edge Cases That Matter in Production
summary: 关于接口幂等、超时传递与并发竞态的一些后端工程随笔。
summaryEn: Practical backend engineering notes on idempotency, timeout propagation, and race conditions.
tags: 后端, 系统设计
draft: false
---

## 1. 永远假设请求会重试

客户端弱网重发、网关自动重试、消息队列至少一次投递，都会让同一个写请求到达后端两次以上。与其祈祷上游只发一次，不如在写边界把**幂等键 + 唯一约束 / 状态机条件更新**做成默认动作。

## 2. 没有超时的下游调用等于隐形雪崩

调用外部 API（尤其是耗时波动很大的 LLM 接口）或下游 RPC 时，不设超时和熔断就会把整个工作线程池拖死。合理做法是把**全链路剩余时间（Deadline）**向下传递，而不是每层拍脑袋写一个固定超时。

```go
ctx, cancel := context.WithTimeout(parentCtx, 5*time.Second)
defer cancel()
```

## 3. 先查再写（Check-Then-Write）的并发陷阱

高并发下最容易写出下面这种看似没问题、压测必炸的逻辑：先 `SELECT` 检查余额或库存，再 `UPDATE` 扣减。涉及并发一致性的写操作，应当放进**同一事务边界**或使用带条件的原子更新语句。

---

这篇是个人网站的示例随笔模板：以后写新文章只需要在 `content/posts/` 目录下新建一个 `.md` 文件，重新预览或构建就会自动出现在 `/writing/` 页面中。
