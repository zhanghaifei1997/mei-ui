// 体积下限入口：只引 MeiUIRoot 和 MeiButton。摇树之后，这里不该出现聊天模板、图表、表格……任何别的东西。
import { createApp, h, ref } from 'vue';
import '@mei/ui/styles.css';
import { MeiButton, MeiUIRoot } from '@mei/ui';

const count = ref(0);
createApp({
  render: () => h(MeiUIRoot, { id: 'size-root' }, () => [h(MeiButton, { onClick: () => (count.value += 1) }, () => `点击了 ${count.value} 次`)]),
}).mount('#app');
