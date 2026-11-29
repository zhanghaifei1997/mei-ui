// 聊天入口：只引 MeiAgentChat（演示模式）。它和"只引按钮"的差值，就是聊天模板在消费方产物里的增量。
import { createApp, h } from 'vue';
import '@mei/ui/styles.css';
import { MeiAgentChat, MeiUIRoot } from '@mei/ui';

createApp({
  render: () => h(MeiUIRoot, { style: 'height: 720px' }, () => [h(MeiAgentChat, { mode: 'demo', contained: true })]),
}).mount('#app');
