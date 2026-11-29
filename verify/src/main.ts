import { createApp } from 'vue';
// 接入 MeiUI 只需要两样：一份样式表 + 一个 `.mei-ui` 岛（MeiUIRoot）
import '@mei/ui/styles.css';
import './host.css';
import App from './App.vue';

createApp(App).mount('#app');
